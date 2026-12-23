"""Packs a network that is cut into parts (regions and the shared tables) as running patterns: one file per part, each alone enough
for a search in that part. The format: engine/PATTERN-FILE.md, "Parts of a network".

Usage: python3 prep/package_regions.py CUT_FOLDER OUTPUT_FOLDER

CUT_FOLDER holds one file NAME.trips per part, 32-bit numbers: stations, pairs, trips, rides, footpaths; per trip its rides, start,
kind of vehicle, kinds of day (one bit each); the points of all trips one after another (one more than rides per trip; stations, then
pairs); per ride its seconds, the dwell before it, its marks (1 board, 2 alight, 4 and 8 the same with the ticket only); per station
its change row; per pair its number in the whole network; footpaths: per station how many, then all targets, then all seconds."""
import glob
import os
import sys
import zlib
from concurrent.futures import ProcessPoolExecutor

import numpy as np

from container import write_container
from patterns import START_LIMIT, group, nothing, pack, with_trips


def number_bytes(values):
    """Numbers below 2^21 with 7 bits in each byte, the lowest first; the high bit says that more follow."""
    values = np.asarray(values, np.int64)
    columns = np.stack([values & 127 | (values > 127) << 7, values >> 7 & 127 | (values > 16383) << 7, values >> 14], axis=1).astype("<u1")
    if len(values) and (values.min() < 0 or values.max() >= 1 << 21):
        raise ValueError("a number is too large")
    return columns[np.stack([np.ones(len(values), bool), values > 127, values > 16383], axis=1)]


def footpath_streams(counts, targets, seconds):
    """A walk that is the same in both directions once, from the station with the lower number; the few others in a list."""
    source = np.repeat(np.arange(len(counts)), counts)
    order = np.lexsort((seconds, targets, source))
    source, targets, seconds = source[order], targets[order], seconds[order]
    shortest = np.r_[True, (source[1:] != source[:-1]) | (targets[1:] != targets[:-1])] & (source != targets) if len(source) else np.empty(0, bool)
    walks = np.stack([source[shortest], targets[shortest], seconds[shortest]])
    key, back = walks[0] << 40 | walks[1] << 20 | walks[2], walks[1] << 40 | walks[0] << 20 | walks[2]
    both = np.isin(key, back)
    source, targets, seconds = walks[:, both & (walks[0] < walks[1])]
    before = np.where(np.r_[True, source[1:] != source[:-1]], source, np.r_[0, targets[:-1]]) if len(source) else source
    return {"walk_count": number_bytes(np.bincount(source, minlength=len(counts))), "walk_step": number_bytes(targets - before - 1), "walk_low": (seconds & 255).astype("<u1"), "walk_high": number_bytes(seconds >> 8),
            "one_way": walks[:, ~both].T.reshape(-1).astype("<i4")}


def package(source, output):
    data = np.fromfile(source, "<i4").astype(np.int64)
    stations, pairs, trips, rides, footpaths = data[:5]
    parts = np.split(data[5:], np.cumsum([trips] * 4 + [rides + trips] + [rides] * 3 + [stations, pairs, stations, footpaths, footpaths]))
    hops, start, mode, kinds, points, seconds, dwell, marks, rows, pair_numbers, walk_counts, walk_targets, walk_seconds, rest = parts
    if len(rest):
        raise ValueError("the file does not fit its counts")
    patterns = nothing()
    if trips:
        first = np.r_[0, np.cumsum(hops)]
        of_ride = np.arange(rides) + np.repeat(np.arange(trips), hops)      # the point where the ride begins
        dwell = dwell.copy()
        start = start + dwell[first[:-1]]
        dwell[first[:-1]] = 0
        patterns, pattern_of_trip = group(np.stack([points[of_ride], points[of_ride + 1], seconds, dwell | marks << 28]), first[:-1], hops, mode)
        order = np.lexsort((kinds, start, pattern_of_trip))
        patterns = with_trips(patterns, pattern_of_trip[order], start[order], kinds[order])
    streams = pack(patterns, stations + pairs)
    name = os.path.basename(source)[:-len(".trips")]
    path = os.path.join(output, name + ".bin")
    write_container(path, "patterns", {**streams, "pair_numbers": pair_numbers.astype("<i4"), "change_row": rows.astype("<u1"), **footpath_streams(walk_counts, walk_targets, walk_seconds)},
                    compressed=False, station_count=stations + pairs, trip_count=len(patterns["trips"]), hop_count=len(patterns["ride_from"]))
    with open(path, "rb") as handle:
        packed = zlib.compress(handle.read(), 9)        # as one piece: a browser needs one call per file
    with open(path, "wb") as handle:
        handle.write(packed)
    return name, len(packed)


def main():
    source, output = sys.argv[1:3]
    os.makedirs(output, exist_ok=True)
    files = sorted(glob.glob(os.path.join(source, "*.trips")), key=os.path.getsize, reverse=True)
    with ProcessPoolExecutor() as pool:
        sizes = dict(pool.map(package, files, [output] * len(files)))
    print(f"{len(sizes)} files, {sum(sizes.values()):,} bytes; largest {max(sizes.values()):,}")


if __name__ == "__main__":
    main()
