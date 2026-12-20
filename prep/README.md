# Preparation: from the timetable feed to the files the engine reads

These scripts turn the national timetable feed into four service-day tables (Monday–Thursday, Friday, Saturday, Sunday), one stations file and one footpaths file. Station numbers are the same in every file.

`SPEC.md` ranks above this file. Words such as hop, trip, station and service day are used as in `TECHNICAL-NOTES.md`, section 1.

## Commands

Run in the repository folder. Needs Python 3 with `duckdb` and `numpy`, about 3 GB of disk for the feed and its database, and 2 GB for the built files. DuckDB is held to 5 GB of memory and 2 threads. The whole sequence takes a few minutes after the download.

```
mkdir -p data/raw/feed data/work/tmp data/built/native data/built/site
curl -L -o data/raw/latest.zip https://download.gtfs.de/germany/free/latest.zip
unzip -o -q data/raw/latest.zip -d data/raw/feed

python3 -I prep/load_feed.py data/raw/feed data/work/feed.duckdb data/work/tmp
python3 -I prep/inspect_dates.py data/work/feed.duckdb 20270113 20261222
python3 -I prep/select_service_days.py data/work/feed.duckdb data/work/tmp \
    weekday=20270113+20261222 friday=20270115+20261222 saturday=20261219+20270116 sunday=20261220+20270117
python3 -I prep/build_stations.py data/work/feed.duckdb data/work/tmp data/built/native
python3 -I prep/build_footpaths.py data/work/feed.duckdb data/work/tmp data/built/native
for kind in weekday friday saturday sunday; do
    python3 -I prep/build_service_day.py data/work/feed.duckdb data/work/tmp $kind data/built/native
done
python3 -I prep/verify_outputs.py data/work/feed.duckdb data/built/native
python3 -I prep/write_manifest.py data/work/feed.duckdb data/raw/latest.zip data/built/native data/built/site data/manifest.json
```

After changing the dates in `select_service_days.py`, run every later command again: the station numbers depend on the chosen days.

| Script | What it does |
|---|---|
| `load_feed.py` | Loads the feed into a DuckDB file and works out which service runs on which date. |
| `inspect_dates.py` | Trips, hops and operators per date, and the operators that differ strongly between two dates. Used to choose the dates. |
| `select_service_days.py` | Chooses the trips of the four kinds of day and cuts them into hops. |
| `build_stations.py` | Numbers the stations and writes the stations file. |
| `build_footpaths.py` | Writes stand-in footpaths from straight-line distances. |
| `build_service_day.py` | Packs one kind of day, for the website and for native programs. |
| `verify_outputs.py` | Unpacks every file again and compares it with the full tables and the database. |
| `write_manifest.py` | Copies the website files under names with a content hash and writes the manifest. |
| `container.py` | Reads and writes the container format below. |
| `examples/read_service_day.c`, `examples/read_service_day.mjs` | Read a service day from C and from JavaScript and print the same checksum as `verify_outputs.py`. |

## What is built

In `data/built/site/`, for the website (none above 25 MB):

| File | Contents |
|---|---|
| `service-day-<kind>.<hash>.bin` | One kind of day, deflated streams. `<kind>` is `weekday`, `friday`, `saturday` or `sunday`. |
| `stations.<hash>.bin` | Coordinates, names, train-station flag, days served. |
| `footpaths.<hash>.bin` | Stand-in footpaths between stations on straight lines. Not served: the site ships the real-path footpaths file of `walking/` (`package_site.py`). |
| `manifest.json` | Feed version, dates, counts, and the current file names and sizes. |

In `data/built/native/`, under fixed names:

| File | Contents |
|---|---|
| `service-day-<kind>.bin`, `stations.bin`, `footpaths.bin` | The website files before they get their hash. |
| `service-day-<kind>.raw.bin`, `stations.raw.bin`, `footpaths.raw.bin` | The same streams without compression, so a C program needs no inflate. |
| `hops-<kind>.bin` | Every hop written out in full as six 32-bit numbers. |
| `trip-ids-<kind>.txt` | Per trip, in trip order: the feed's trip id, its route type, and 1 if it came from the fill date. For debugging. |
| `station-ids.txt` | Per station, in station order: the feed's stop id. For debugging; stop ids change between feed versions. |

`data/manifest.json` is the site manifest plus the native files.

## Rules applied to the feed

- **Station:** a stop's parent station, or the stop itself if it has none. Platforms are merged into their station.
- **Numbered stations:** every station that at least one hop of any of the four days leaves from or arrives at. Numbers run from 0 along a space-filling curve (Morton order of longitude and latitude), so stations near each other on the map have numbers near each other.
- **Hop:** two consecutive stops of a trip, by `stop_sequence`. Dropped: hops between two platforms of one station, hops that arrive before they leave, hops leaving at 72:00:00 or later.
- **Boarding and alighting:** `pickup_type` 1 at the departure forbids boarding. `drop_off_type` 1 at the arrival forbids alighting.
- **Train station:** a station touched by at least one hop of a route with `route_type` 2 on any of the four days. The feed uses only the basic route types 0, 1, 2, 3, 4, 6 and 7, no extended types.
- **Fill date:** a kind of day written `<date>+<fill_date>` takes all trips of `<date>`, plus the trips of `<fill_date>` on every route that has no trip at all on `<date>`. A filled trip that repeats a trip of `<date>` hop for hop is left out.
- **Footpaths (stand-in):** two stations are joined when straight-line distance × 1.25 is at most 500 m. Walking seconds = straight-line metres × 1.25 ÷ (4.8 km/h), rounded up. Every footpath is stored in both directions.

## Byte layouts

All numbers are little-endian. `u8`, `u16`, `u32` are unsigned integers of 1, 2 and 4 bytes; `i32` is a signed 4-byte integer.

### The container (`GTTDATA1`)

Used by all `.bin` files except `hops-<kind>.bin`. A container is a header, a directory of streams, and the streams. A stream is a one-dimensional array of numbers of one type.

Header, 64 bytes:

| Offset | Type | Field |
|---|---|---|
| 0 | 8 bytes | The ASCII text `GTTDATA1` |
| 8 | u32 | `directory_end` = 64 + 40 × `stream_count` |
| 12 | u32 | `stream_count` |
| 16 | u32 | `compression`: 0 = streams stored as they are, 1 = each stream is one zlib stream (RFC 1950, "deflate" in `DecompressionStream`, `inflate()` in zlib) |
| 20 | 16 bytes | `content`: ASCII text padded with zero bytes: `service-day`, `stations` or `footpaths` |
| 36 | u32 | `service_date` as the number YYYYMMDD; 0 if not a service day |
| 40 | u32 | `station_count` |
| 44 | u32 | `trip_count`; 0 if not a service day |
| 48 | u32 | `hop_count`; 0 if not a service day |
| 52 | u32 | `fill_date` as the number YYYYMMDD; 0 if none |
| 56 | 8 bytes | zero |

Directory: `stream_count` entries of 40 bytes each, starting at offset 64:

| Offset in entry | Type | Field |
|---|---|---|
| 0 | 24 bytes | `name`: ASCII text padded with zero bytes (at least one) |
| 24 | u8 | `element_bytes`: 1, 2 or 4 |
| 25 | u8 | `number_kind`: 0 = unsigned integer, 1 = signed integer, 2 = floating point (not used so far) |
| 26 | u16 | zero |
| 28 | u32 | `element_count` |
| 32 | u32 | `offset` of the stream's bytes from the start of the file; always a multiple of 8 |
| 36 | u32 | `stored_bytes`: with compression 0 this is `element_count` × `element_bytes`; with compression 1 it is the length of the zlib stream, which inflates to `element_count` × `element_bytes` bytes |

Find streams by name; do not rely on their order. Because offsets are multiples of 8, a raw container can be read or mapped into memory and its streams used in place.

### Streams of a service day (`content` = `service-day`)

Trips are numbered 0 … `trip_count` − 1 in the order of the file. Hops are numbered 0 … `hop_count` − 1: all hops of trip 0 in travel order, then all hops of trip 1, and so on. The first hop of trip *t* is the sum of `trip_hops` of all earlier trips.

| Stream | Type | Count | Meaning |
|---|---|---|---|
| `trip_first_station` | i32 | trips | Station the trip's first hop leaves from. |
| `trip_start_time` | i32 | trips | Departure of the trip's first hop, in seconds after 0:00 of the service date. |
| `trip_hops` | u16 | trips | Number of hops of the trip (at least 1). |
| `hop_arrival_station` | i32 | hops | Station the hop arrives at. |
| `hop_ride` | u16 | hops | Seconds from the hop's departure to its arrival. 65535 means: look in `long_ride_hop`. |
| `hop_dwell` | u16 | hops | Seconds from the arrival of the trip's previous hop to this hop's departure. 0 for the first hop of a trip. 65535 means: look in `long_dwell_hop`. |
| `hop_flags` | u8 | hops | Bit 0 (value 1): boarding allowed at the departure. Bit 1 (value 2): alighting allowed at the arrival. |
| `mismatch_hop`, `mismatch_station` | i32, i32 | few | Hops (ascending hop numbers) that do not leave from the station where the trip's previous hop arrived, and the station they leave from instead. Empty in the current files. |
| `long_ride_hop`, `long_ride_seconds` | i32, i32 | few | Hops (ascending) whose ride is 65,535 s or longer, and the true ride in seconds. One hop in the current Sunday file. |
| `long_dwell_hop`, `long_dwell_seconds` | i32, i32 | few | The same for dwells. Empty in the current files. |

Unpacking, trip by trip:

```
hop = 0
for trip in 0 .. trip_count-1:
    station = trip_first_station[trip]
    clock   = trip_start_time[trip]
    repeat trip_hops[trip] times:
        ride  = hop_ride[hop],  or long_ride_seconds[k]  if long_ride_hop[k]  == hop
        dwell = hop_dwell[hop], or long_dwell_seconds[k] if long_dwell_hop[k] == hop
        if mismatch_hop[k] == hop: station = mismatch_station[k]
        clock = clock + dwell
        the hop: leaves `station` at `clock`, arrives at hop_arrival_station[hop] at clock + ride,
                 belongs to `trip`, has hop_flags[hop]
        clock   = clock + ride
        station = hop_arrival_station[hop]
        hop     = hop + 1
```

Clock times are seconds after 0:00 of the service date and can exceed 86,400. Departures are below 259,200 (72:00). Arrivals can be later. `examples/read_service_day.c` and `examples/read_service_day.mjs` do exactly this.

Order of the trips: by first station, then number of hops, then sequence of stations, then start time. Trips with the same sequence of stations therefore sit next to each other. Nothing else should be assumed about the order.

### Streams of the stations file (`content` = `stations`)

| Stream | Type | Count | Meaning |
|---|---|---|---|
| `latitude_e7` | i32 | stations | Latitude in degrees × 10,000,000 (WGS 84). |
| `longitude_e7` | i32 | stations | Longitude in degrees × 10,000,000. |
| `train_station` | u8 | stations | 1 if the station is a train station, else 0. |
| `served_days` | u8 | stations | Bit 0 (value 1): a hop touches the station on the weekday table; bit 1 (2): Friday; bit 2 (4): Saturday; bit 3 (8): Sunday. |
| `name_offsets` | u32 | stations + 1 | The name of station *s* is the bytes `name_offsets[s]` … `name_offsets[s+1]` − 1 of `names_utf8`. |
| `names_utf8` | u8 | bytes | All names one after another, UTF-8, no separators. |

Stations include foreign ones (latitude 39.1 to 60.2, longitude 0.1 to 31.3 in the current feed).

### Streams of the footpaths file (`content` = `footpaths`)

| Stream | Type | Count | Meaning |
|---|---|---|---|
| `footpath_offsets` | u32 | stations + 1 | The footpaths of station *s* are the entries `footpath_offsets[s]` … `footpath_offsets[s+1]` − 1 of the two streams below. |
| `footpath_targets` | i32 | footpaths | The station at the other end. |
| `footpath_seconds` | u16 | footpaths | Walking time in seconds. |

Every footpath appears twice, once from each end, with the same seconds. A station has no footpath to itself. Within one station the entries are sorted by distance. A replacement built from real paths keeps these three streams and the same station numbers.

### The full hop table (`hops-<kind>.bin`)

For native programs that want every hop spelled out. Not a container.

Header, 32 bytes:

| Offset | Type | Field |
|---|---|---|
| 0 | 8 bytes | The ASCII text `GTTHOPS1` |
| 8 | u32 | `service_date` as the number YYYYMMDD |
| 12 | u32 | `station_count` |
| 16 | u32 | `trip_count` |
| 20 | u32 | `hop_count` |
| 24 | u32 | `record_bytes` = 24 |
| 28 | u32 | `fill_date` as the number YYYYMMDD; 0 if none |

Then `hop_count` records of 24 bytes, in the same hop order and with the same trip numbers as the service-day streams:

| Offset in record | Type | Field |
|---|---|---|
| 0 | i32 | `departure_station` |
| 4 | i32 | `arrival_station` |
| 8 | i32 | `departure_seconds` after 0:00 of the service date |
| 12 | i32 | `arrival_seconds` |
| 16 | i32 | `trip_index` |
| 20 | i32 | `flags`, as `hop_flags` |

In C:

```c
typedef struct { int32_t departure_station, arrival_station, departure_seconds, arrival_seconds, trip_index, flags; } Hop;
```

## The dates in use (feed `latest-free-20261219`)

The feed's calendar runs from Saturday 19 December 2026 to Monday 18 January 2027. `feed_info.txt` carries the version but no validity dates. No full Monday-to-Sunday week in it is free of public holidays, school holidays and thinning:

- 21–27 December, 28 December–3 January, 4–10 January: Christmas, New Year, Epiphany, and school holidays in most states.
- 11–17 January: no public holiday, but Hesse has school holidays until Tuesday 12 January, and the feed has thinned out: 18 operators with more than 50 trips on 22 December have none (among them the buses of Siegen, Hildesheim, Neuss and Flensburg), and others have lost most of their routes.
- School holidays checked on 20 December 2026 against `openholidaysapi.org`.

So each kind of day takes the cleanest date it has, and routes missing on that date are filled from a second date:

| Kind | Date | Why | Fill date | Why |
|---|---|---|---|---|
| Monday–Thursday | Wed 13 Jan 2027 | First Monday-to-Thursday date with no public or school holiday in any state. | Tue 22 Dec 2026 | Last weekday before the feed thins out. School holidays have started in five states (MV, HH, SL, ST, SH), so filled routes there run their holiday timetable. |
| Friday | Fri 15 Jan 2027 | The only Friday without a public or school holiday. | Tue 22 Dec 2026 | No clean Friday exists before the thinning, so a Tuesday stands in for the missing routes. |
| Saturday | Sat 19 Dec 2026 | First day of the feed, before any thinning. | Sat 16 Jan 2027 | Brings back routes missing at the start of the feed (city buses of Oldenburg). |
| Sunday | Sun 20 Dec 2026 | As Saturday. | Sun 17 Jan 2027 | As Saturday. |

What is compromised:

- The four days come from two different weeks.
- About 4.6% of the weekday and Friday trips come from 22 December. For Friday these are Tuesday trips. In the five states named above they follow the school-holiday timetable.
- Routes that thinned out without vanishing completely are not repaired.
- A route that changed its id between the two dates could appear twice. Trips that repeat hop for hop are removed (660 on the weekday). About 250 further filled weekday trips have a near twin (same ends, same number of hops, start within 2 minutes), which is 0.03% of the day.

To build from plain dates instead, leave out the `+<fill_date>` parts.
