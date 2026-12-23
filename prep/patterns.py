"""Turns the four service-day files of a country (weekday, Friday, Saturday, Sunday) into running patterns, and packs them into
one pattern file with engine/build/pack_patterns. The format is described in engine/PATTERN-FILE.md.

Usage: python3 prep/patterns.py OUTPUT STATION_COUNT WEEKDAY FRIDAY SATURDAY SUNDAY

A running pattern is a chain of rides that several trips share: same stations, same ride and dwell seconds, same rules for
boarding and alighting, same ticket, same kind of vehicle. A trip is then a pattern, a start second and the kinds of day it runs on."""
import os
import subprocess
import sys
import tempfile

import numpy as np

from container import read_container

KINDS = ("weekday", "friday", "saturday", "sunday")
BOARD, ALIGHT, TICKET, LAST_RIDE = 1 << 29, 1 << 30, 1 << 31, 1 << 31
START_LIMIT = 1 << 19
PACKER = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "engine", "build", "pack_patterns")


def mix(values):
    """Spreads 64-bit numbers evenly (the finishing step of splitmix64)."""
    values = values.astype(np.uint64) + np.uint64(0x9E3779B97F4A7C15)
    values = (values ^ (values >> np.uint64(30))) * np.uint64(0xBF58476D1CE4E5B9)
    values = (values ^ (values >> np.uint64(27))) * np.uint64(0x94D049BB133111EB)
    return values ^ (values >> np.uint64(31))


def rides_of(streams):
    """One row per ride: from, to, seconds, rules; and per trip: first row, rides, mode, start."""
    hops = streams["trip_hops"].astype(np.int64)
    first = np.r_[0, np.cumsum(hops)]
    arrival = streams["hop_arrival_station"].astype(np.int64)
    seconds, dwell = streams["hop_ride"].astype(np.int64), streams["hop_dwell"].astype(np.int64)
    for values, name in ((seconds, "long_ride"), (dwell, "long_dwell")):
        if len(streams.get(name + "_hop", ())):
            values[streams[name + "_hop"]] = streams[name + "_seconds"]
    departure = np.empty_like(arrival)
    departure[1:] = arrival[:-1]
    departure[first[:-1]] = streams["trip_first_station"]
    flags = streams["hop_flags"].astype(np.int64)
    covered = streams["hop_deutschlandticket"] if "hop_deutschlandticket" in streams else np.repeat(streams["trip_deutschlandticket"], hops)
    start = streams["trip_start_time"].astype(np.int64)
    # A trip's first dwell is part of its start.
    start = start + dwell[first[:-1]]
    dwell[first[:-1]] = 0
    rules = dwell + (flags & 1) * BOARD + (flags >> 1 & 1) * ALIGHT + covered.astype(np.int64) * TICKET
    changed = streams.get("mismatch_hop", np.empty(0, "<i4")).astype(np.int64)
    if len(changed):
        # The trip goes on from another station than it arrived at: a silent ride of 0 seconds without boarding or alighting joins them.
        before, after = departure[changed], streams["mismatch_station"].astype(np.int64)
        departure[changed] = after
        departure, arrival = np.insert(departure, changed, before), np.insert(arrival, changed, after)
        seconds, rules = np.insert(seconds, changed, 0), np.insert(rules, changed, covered[changed].astype(np.int64) * TICKET)
        hops = hops + np.bincount(np.searchsorted(first, changed, side="right") - 1, minlength=len(hops))
        first = np.r_[0, np.cumsum(hops)]
    return (departure, arrival, seconds, rules), first, hops, streams["trip_mode"].astype(np.int64), start


def patterns_of(days):
    """days: one dictionary of streams per kind of day. Returns the arrays of the pattern file, and for every kind of day the
    number of the new trip of each old trip."""
    tables, hashes, counts, modes, starts, firsts, kinds, offset = [], [], [], [], [], [], [], 0
    for kind, streams in enumerate(days):
        if len(streams["trip_hops"]) == 0:
            continue
        columns, first, hops, mode, start = rides_of(streams)
        kinds.append(kind)
        table = np.stack(columns)
        place = np.arange(table.shape[1]) - np.repeat(first[:-1], hops)
        # two independent 64-bit sums per trip: the chance of two different trips with equal sums is below 1 in 10^25
        pair = [np.add.reduceat(mix(mix(mix(table[0] | table[1] << 32) ^ (table[2] | table[3] << 32).astype(np.uint64)) + mix(place + seed)), first[:-1]) + mix(mode + seed)
                for seed in (1, 1 << 40)]
        tables.append(table); hashes.append(np.stack(pair, axis=1)); counts.append(hops); modes.append(mode); starts.append(start); firsts.append(first[:-1] + offset)
        offset += table.shape[1]
    if not kinds:
        empty = np.empty(0, np.int64)
        return ({name: empty for name in ("pattern_mode", "ride_from", "ride_to", "ride_seconds", "ride_rules", "trips")} | {name: np.zeros(1, np.int64) for name in ("pattern_first_trip", "pattern_first_ride")},
                [empty for _ in days])
    kind_of_trip = np.repeat(kinds, [len(start) for start in starts])
    table, hashes, counts, modes, starts, firsts = np.concatenate(tables, axis=1), np.concatenate(hashes), np.concatenate(counts), np.concatenate(modes), np.concatenate(starts), np.concatenate(firsts)
    order = np.lexsort((hashes[:, 1], hashes[:, 0]))
    fresh = np.r_[True, (hashes[order[1:]] != hashes[order[:-1]]).any(axis=1)]
    pattern_of_trip = np.empty(len(order), np.int64)
    pattern_of_trip[order] = np.cumsum(fresh) - 1
    example = np.full(fresh.sum(), len(order))
    np.minimum.at(example, pattern_of_trip, np.arange(len(order)))     # the first trip that has the pattern
    # Order of the patterns: by first station, then as they appear in the timetable, which keeps the variants of a line together.
    order = np.lexsort((example, table[0][firsts[example]]))
    rank = np.empty(len(order), np.int64)
    rank[order] = np.arange(len(order))
    example, pattern_of_trip = example[order], rank[pattern_of_trip]
    length = counts[example]
    first_ride = np.r_[0, np.cumsum(length)]
    rows = np.repeat(firsts[example] - first_ride[:-1], length) + np.arange(first_ride[-1])
    ride_from, ride_to, ride_seconds, ride_rules = table[:, rows]
    ride_from = ride_from.copy()
    ride_from[first_ride[1:] - 1] |= LAST_RIDE
    # Trips: equal pattern and start on several kinds of day become one; equal ones on the same day stay separate.
    if starts.min() < 0 or starts.max() >= START_LIMIT:
        raise ValueError("a trip starts outside the range of the format")
    key = (pattern_of_trip * START_LIMIT + starts) * 4 + kind_of_trip
    by_key = np.argsort(key, kind="stable")
    sorted_key = key[by_key]
    index = np.arange(len(key))
    copy = index - np.maximum.accumulate(np.where(np.r_[True, sorted_key[1:] != sorted_key[:-1]], index, 0))
    if copy.max(initial=0) >= 1024:
        raise ValueError("more than 1,024 equal trips")
    distinct, number = np.unique((sorted_key >> 2) * 1024 + copy, return_inverse=True)
    mask = np.zeros(len(distinct), np.int64)
    np.bitwise_or.at(mask, number, 1 << (sorted_key & 3))
    new_trip = np.empty(len(key), np.int64)
    new_trip[by_key] = number
    trip_pattern, trip_start = (distinct >> 10) // START_LIMIT, (distinct >> 10) % START_LIMIT
    result = {"pattern_mode": modes[example], "pattern_first_trip": np.r_[0, np.cumsum(np.bincount(trip_pattern, minlength=len(example)))], "pattern_first_ride": first_ride,
              "ride_from": ride_from, "ride_to": ride_to, "ride_seconds": ride_seconds, "ride_rules": ride_rules, "trips": trip_start | mask << 19}
    return result, [new_trip[kind_of_trip == kind] for kind in range(len(days))]


def pack(patterns, station_count, dates, output):
    """dates: service date and fill date per kind of day."""
    with tempfile.NamedTemporaryFile(suffix=".raw") as raw:
        np.array([station_count, len(patterns["pattern_mode"]), len(patterns["ride_from"]), len(patterns["trips"]), *dates], "<u4").tofile(raw)
        for name in ("pattern_mode", "pattern_first_trip", "pattern_first_ride", "ride_from", "ride_to", "ride_seconds", "ride_rules", "trips"):
            patterns[name].astype("<u4").tofile(raw)
        raw.flush()
        subprocess.run([PACKER, raw.name, output], check=True)
    return os.path.getsize(output)


def main():
    output, station_count, paths = sys.argv[1], int(sys.argv[2]), sys.argv[3:7]
    days = [read_container(path) for path in paths]
    patterns, _ = patterns_of([streams for _, streams in days])
    size = pack(patterns, station_count, [date for header, _ in days for date in (header["service_date"], header["fill_date"])], output)
    print(f"{os.path.basename(output)}: {len(patterns['pattern_mode']):,} patterns, {len(patterns['ride_from']):,} rides, {len(patterns['trips']):,} trips; "
          f"{size:,} bytes instead of {sum(map(os.path.getsize, paths)):,}")


if __name__ == "__main__":
    main()
