//! Which lines call at which station, for the lists that build_walking_tables chooses by line (walking/README.md, "Chosen by line").
//!
//! Usage: station_lines <folder with stations and service days of prep/> <stations_input.bin>
//!
//! Reads stations(.raw).bin and service-day-<weekday|friday|saturday|sunday>(.raw).bin (prep/README.md) and writes
//!   stations_input.bin        per station f64 latitude, f64 longitude, u64 flags: bit 0 = train station; bits 1 to 4 = somebody may get on or off
//!                             there on Monday–Thursday, Friday, Saturday, Sunday (a point along the track where nobody may is not a stop);
//!   stations_input.bin.lines  "WLIN", u32 version 1, u32 stations, u32 entries, u32 first entry per station (stations + 1), u32 line per entry, u8 days per
//!                             entry: bits 0 to 3 = one can get on on that kind of day, bits 4 to 7 = get off.
//!
//! A line is a sequence of stations that at least one trip follows. A sequence belongs to a busier one when that one shares at least half
//! of its calls in the same order. Trips with and without the Deutschlandticket are never the same line, so that a list also holds for the ticket alone.

use std::collections::HashMap;
use std::io::Read;
use std::path::{Path, PathBuf};
use walking::StationLines;

const KINDS: [&str; 4] = ["weekday", "friday", "saturday", "sunday"];
const SHARED_PERCENT: usize = 50;

fn read_streams(path: &Path) -> HashMap<String, (usize, Vec<u8>)> {
    let data = std::fs::read(path).unwrap_or_else(|error| panic!("cannot open {}: {}", path.display(), error));
    assert!(&data[..8] == b"GTTDATA1", "{} is not a container file", path.display());
    let number = |at: usize| u32::from_le_bytes(data[at..at + 4].try_into().unwrap()) as usize;
    let (count, compressed) = (number(12), number(16) == 1);
    (0..count)
        .map(|index| {
            let entry = 64 + 40 * index;
            let name = String::from_utf8(data[entry..entry + 24].iter().copied().take_while(|&byte| byte != 0).collect()).unwrap();
            let stored = &data[number(entry + 32)..number(entry + 32) + number(entry + 36)];
            let mut bytes = Vec::new();
            if compressed {
                flate2::read::ZlibDecoder::new(stored).read_to_end(&mut bytes).unwrap();
            } else {
                bytes = stored.to_vec();
            }
            assert!(bytes.len() == number(entry + 28) * data[entry + 24] as usize, "{}: stream {}", path.display(), name);
            (name, (data[entry + 24] as usize, bytes))
        })
        .collect()
}

fn numbers(streams: &HashMap<String, (usize, Vec<u8>)>, name: &str) -> Vec<i64> {
    let (size, bytes) = streams.get(name).unwrap_or_else(|| panic!("no stream {}", name));
    match size {
        1 => bytes.iter().map(|&value| value as i64).collect(),
        2 => bytes.chunks_exact(2).map(|value| u16::from_le_bytes(value.try_into().unwrap()) as i64).collect(),
        _ => bytes.chunks_exact(4).map(|value| i32::from_le_bytes(value.try_into().unwrap()) as i64).collect(),
    }
}

struct Sequence {
    first_call: usize, // in `calls` and `days`
    length: usize,
    trips: u32,
    covered: bool,
}

fn main() {
    let arguments: Vec<String> = std::env::args().collect();
    let (folder, output) = (Path::new(&arguments[1]), PathBuf::from(&arguments[2]));
    let find = |name: &str| -> PathBuf {
        let raw = folder.join(format!("{}.raw.bin", name));
        if raw.exists() { raw } else { folder.join(format!("{}.bin", name)) }
    };
    let stations = read_streams(&find("stations"));
    let (latitude, longitude, train) = (numbers(&stations, "latitude_e7"), numbers(&stations, "longitude_e7"), numbers(&stations, "train_station"));
    let named_days = numbers(&stations, "served_days");
    let station_count = latitude.len();

    // Every different sequence of stations once, with the days on which one can get on and off at each of its calls.
    let mut sequences: Vec<Sequence> = Vec::new();
    let (mut calls, mut days): (Vec<u32>, Vec<u8>) = (Vec::new(), Vec::new());
    let mut known: HashMap<(Vec<u32>, bool), usize> = HashMap::new();
    for (day, kind) in KINDS.iter().enumerate() {
        let streams = read_streams(&find(&format!("service-day-{}", kind)));
        let (first, lengths) = (numbers(&streams, "trip_first_station"), numbers(&streams, "trip_hops"));
        let (arrival, flags) = (numbers(&streams, "hop_arrival_station"), &streams["hop_flags"].1);
        let trip_covered = &streams["trip_deutschlandticket"].1;
        let hop_covered = streams.get("hop_deutschlandticket").map(|stream| &stream.1);
        // A hop that leaves from another station than the one before it reached.
        let leaves: HashMap<i64, i64> = numbers(&streams, "mismatch_hop").into_iter().zip(numbers(&streams, "mismatch_station")).collect();
        let mut hop = 0usize;
        for trip in 0..first.len() {
            let length = lengths[trip] as usize;
            let covered = hop_covered.map_or(trip_covered[trip] != 0, |marks| marks[hop..hop + length].iter().any(|&mark| mark != 0));
            let mut sequence: Vec<u32> = Vec::with_capacity(length + 1);
            let mut on_off: Vec<u8> = Vec::with_capacity(length + 1);
            sequence.push(first[trip] as u32);
            on_off.push(0);
            for at in hop..hop + length {
                if let Some(&station) = leaves.get(&(at as i64)) {
                    if *sequence.last().unwrap() != station as u32 {
                        sequence.push(station as u32);
                        on_off.push(0);
                    }
                }
                if flags[at] & 1 != 0 {
                    *on_off.last_mut().unwrap() |= 1 << day;
                }
                sequence.push(arrival[at] as u32);
                on_off.push(if flags[at] & 2 != 0 { 16 << day } else { 0 });
            }
            hop += length;
            let key = (sequence, covered);
            let number = match known.get(&key) {
                Some(&number) => number,
                None => {
                    sequences.push(Sequence { first_call: calls.len(), length: key.0.len(), trips: 0, covered });
                    calls.extend(&key.0);
                    days.resize(calls.len(), 0);
                    known.insert(key, sequences.len() - 1);
                    sequences.len() - 1
                }
            };
            sequences[number].trips += 1;
            for (at, marks) in on_off.iter().enumerate() {
                days[sequences[number].first_call + at] |= marks;
            }
        }
    }
    drop(known);

    // The busiest first; each joins the line that shares most calls with it, if these are enough.
    let mut order: Vec<usize> = (0..sequences.len()).collect();
    order.sort_by_key(|&number| (std::cmp::Reverse(sequences[number].trips), number));
    let mut line_of = vec![0u32; sequences.len()];
    let mut line_calls: Vec<Vec<(u32, u32)>> = vec![Vec::new(); station_count]; // per station: line, place in its sequence
    let mut line_covered: Vec<bool> = Vec::new();
    let (mut seen_by, mut last_place, mut shared): (Vec<usize>, Vec<i64>, Vec<usize>) = (Vec::new(), Vec::new(), Vec::new());
    for &number in &order {
        let sequence = &sequences[number];
        let own = &calls[sequence.first_call..sequence.first_call + sequence.length];
        let (mut best, mut most) = (usize::MAX, 0);
        for &station in own {
            for &(line, place) in &line_calls[station as usize] {
                let line = line as usize;
                if line_covered[line] != sequence.covered {
                    continue;
                }
                if seen_by[line] != number {
                    (seen_by[line], last_place[line], shared[line]) = (number, -1, 0);
                }
                if place as i64 > last_place[line] {
                    last_place[line] = place as i64;
                    shared[line] += 1;
                    if shared[line] > most {
                        (best, most) = (line, shared[line]);
                    }
                }
            }
        }
        if best != usize::MAX && most * 100 >= SHARED_PERCENT * sequence.length {
            line_of[number] = best as u32;
            continue;
        }
        let line = line_covered.len() as u32;
        line_of[number] = line;
        line_covered.push(sequence.covered);
        seen_by.push(usize::MAX);
        last_place.push(-1);
        shared.push(0);
        for (place, &station) in own.iter().enumerate() {
            line_calls[station as usize].push((line, place as u32));
        }
    }
    drop(line_calls);

    let mut entries: Vec<(u32, u32, u8)> = Vec::new();
    for (number, sequence) in sequences.iter().enumerate() {
        entries.extend((sequence.first_call..sequence.first_call + sequence.length).filter(|&at| days[at] != 0).map(|at| (calls[at], line_of[number], days[at])));
    }
    entries.sort_unstable();
    entries.dedup_by(|next, kept| next.0 == kept.0 && next.1 == kept.1 && { kept.2 |= next.2; true });
    let lines = StationLines::from_entries(station_count, &entries);
    let usable: Vec<u8> = (0..station_count).map(|station| lines.of(station).fold(0u8, |found, (_, days)| found | (days | days >> 4) & 15)).collect();
    let records: Vec<[u64; 3]> = (0..station_count)
        .map(|station| [(latitude[station] as f64 / 1e7).to_bits(), (longitude[station] as f64 / 1e7).to_bits(), train[station] as u64 | (usable[station] as u64) << 1])
        .collect();
    walking::write_array(&output, &records);
    lines.write(&StationLines::path_beside(&output));
    let never = (0..station_count).filter(|&station| usable[station] == 0);
    println!(
        "{} stations, {} of them train stations; nobody can get on or off at {} ({} of them train stations), on some kind of day at {}; {} sequences of stations are {} lines, {} calls",
        station_count, train.iter().filter(|&&mark| mark != 0).count(), never.clone().count(), never.filter(|&station| train[station] != 0).count(),
        (0..station_count).filter(|&station| usable[station] as i64 != named_days[station]).count(), sequences.len(), line_covered.len(), entries.len()
    );
}
