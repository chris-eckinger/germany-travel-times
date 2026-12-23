"""Checks a folder of walking tables against the rules they were built by, and prints the detour measurements.

  python3 -I walking/check_tables.py <tables folder> <stations_input.bin>
"""
import glob
import json
import os
import sys

import h3
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from read_tables import read_footpaths, read_tiles_part

folder, stations_path = sys.argv[1:3]
summary = json.load(open(f"{folder}/summary.json"))
settings = summary["settings"]
speed = settings["walking_kilometres_per_hour"] / 3.6
access_seconds_limit = int(np.ceil(settings["access_metres"] / speed))
footpath_seconds_limit = int(np.ceil((max(settings["footpath_metres"], settings["line_footpath_metres"]) if settings.get("by_line") else settings["footpath_metres"]) / speed))
train_seconds_limit = int(np.ceil(settings["train_station_limit_metres"] / speed))
stations = np.fromfile(stations_path, dtype=[("latitude", "<f8"), ("longitude", "<f8"), ("flag", "<u8")])
station_count = len(stations)
# Bit d: served on kind of day d (Monday–Thursday, Friday, Saturday, Sunday). Tables built with one list for all days
# (the Frankfurt comparison tables) treat every station as served on every day.
one_list = settings.get("one_list_for_all_days", True)
served = np.full(station_count, 15, dtype=np.uint8) if one_list else ((stations["flag"] >> 1) & 15).astype(np.uint8)
day_count = 1 if one_list else 4
problems = []


def expect(condition, message):
    if not condition:
        problems.append(message)


# Tiles.
tile_total, entry_total, within_tiles, train_tiles, straight_tiles, largest_file = 0, 0, 0, 0, 0, 0
entries_per_tile, seen_cells = [], set()
for path in sorted(glob.glob(f"{folder}/tiles-*.bin")):
    part = read_tiles_part(path)
    largest_file = max(largest_file, os.path.getsize(path))
    offsets, station, seconds, kind = part["access_offsets"], part["access_station"], part["access_seconds"], part["access_kind"]
    tile_count = len(part["h3"])
    expect(offsets[0] == 0 and offsets[-1] == len(station) and np.all(np.diff(offsets.astype(np.int64)) >= 0), f"{path}: offsets")
    expect(len(station) == 0 or station.max() < station_count, f"{path}: station number out of range")
    tile_of_entry = np.repeat(np.arange(tile_count), np.diff(offsets))
    same_tile = tile_of_entry[1:] == tile_of_entry[:-1]
    expect(np.all(seconds[1:][same_tile] >= seconds[:-1][same_tile]), f"{path}: entries not sorted by seconds")
    pairs = tile_of_entry.astype(np.int64) * station_count + station
    expect(len(np.unique(pairs)) == len(pairs), f"{path}: a station twice in one list")
    within, beyond, train, straight = (kind & 1) > 0, (kind & 2) > 0, (kind & 4) > 0, (kind & 8) > 0
    expect(np.all(seconds[within] <= access_seconds_limit), f"{path}: 'within' entry beyond the access distance")
    chosen_by_line, missing = (kind & 16) > 0, (kind & 64) > 0          # missing: added by missing_stops.sh, may be nearer than what the first search chose
    expect(not chosen_by_line.any() or settings.get("by_line"), f"{path}: entries by line in tables without lines")
    expect(np.all(seconds[chosen_by_line] >= access_seconds_limit) and np.all(served[station[chosen_by_line]] > 0), f"{path}: an entry by line within the access distance or where nobody can get on or off")
    expect(np.all(seconds[chosen_by_line] <= np.ceil(max(settings.get("line_metres", 0), settings.get("line_train_metres", 0), settings.get("line_far_metres", 0) if settings.get("few_lines") else 0) / speed)), f"{path}: an entry by line beyond its limit")
    expect(np.all(seconds[beyond] >= access_seconds_limit), f"{path}: 'beyond' entry inside the access distance")
    expect(np.all(seconds[train & ~within & ~beyond & ~straight] <= train_seconds_limit), f"{path}: nearest train station beyond its search limit")
    expect(np.all(np.bincount(tile_of_entry[beyond], minlength=tile_count) <= settings["nearest_beyond_count"] * day_count), f"{path}: too many 'beyond'")
    expect(np.all(np.bincount(tile_of_entry[train], minlength=tile_count) <= day_count), f"{path}: too many nearest train stations")
    expect(np.all(stations["flag"][station[train]] & 1 == 1), f"{path}: nearest train station is not a train station")
    # Per kind of day: a 'beyond' entry must be one of the nearest few beyond among the stations served on some day,
    # a nearest train station the nearest among the train stations served on some day, and every tile needs a station
    # served on each day. Rank = entries of the same tile and day that are strictly nearer (in seconds).
    index = np.arange(len(station))
    new_run = np.ones(len(station), dtype=bool)
    new_run[1:] = ~same_tile | (seconds[1:] != seconds[:-1])
    run_start = np.maximum.accumulate(np.where(new_run, index, 0))

    def nearer_in_tile(chosen):
        before = np.concatenate([[0], np.cumsum(chosen)])          # chosen entries before each position
        return before[run_start] - before[offsets[:-1]][tile_of_entry]

    real_tile = (part["flags"] == 0)[tile_of_entry]
    beyond_explained, train_explained = np.zeros(len(station), dtype=bool), np.zeros(len(station), dtype=bool)
    for day in range(4):
        on_day = (served[station] >> day & 1) == 1
        beyond_explained |= on_day & (nearer_in_tile(on_day & ~within & ~missing) < settings["nearest_beyond_count"])
        train_explained |= on_day & (nearer_in_tile(on_day & train) == 0)
        expect(np.all(np.bincount(tile_of_entry[on_day], minlength=tile_count) > 0), f"{path}: a tile without a station served on kind of day {day}")
    expect(np.all(beyond_explained[beyond & real_tile]), f"{path}: a 'beyond' entry is not among the nearest few of any kind of day")
    expect(np.all(train_explained[train & real_tile]), f"{path}: a nearest train station is not the nearest of any kind of day")
    expect(np.all(np.diff(offsets) > 0), f"{path}: a tile without entries")
    sample = np.linspace(0, tile_count - 1, min(tile_count, 2000)).astype(int)
    for tile in sample:
        cell = h3.int_to_str(int(part["h3"][tile]))
        latitude, longitude = h3.cell_to_latlng(cell)
        expect(h3.get_resolution(cell) in (8, 9) and abs(latitude * 1e7 - part["latitude_e7"][tile]) <= 1 and abs(longitude * 1e7 - part["longitude_e7"][tile]) <= 1, f"{path}: centre of tile {tile}")
    seen_cells.update(part["h3"].tolist())
    tile_total += tile_count
    entry_total += len(station)
    within_tiles += int((np.bincount(tile_of_entry[within], minlength=tile_count) > 0).sum())
    train_tiles += int((np.bincount(tile_of_entry[train], minlength=tile_count) > 0).sum())
    straight_tiles += int((part["flags"] & 1).sum())
    entries_per_tile.append(np.diff(offsets))
entries_per_tile = np.concatenate(entries_per_tile)
expect(len(seen_cells) == tile_total, "a tile appears twice")
expect(tile_total == summary["tiles"] and entry_total == summary["access_entries"], "counts differ from summary.json")
print(f"tiles {tile_total:,} | access entries {entry_total:,} | per tile: mean {entries_per_tile.mean():.2f}, median {np.median(entries_per_tile):.0f}, largest {entries_per_tile.max()}")
print(f"tiles with a station within {settings['access_metres']} m: {within_tiles:,} | with a nearest train station: {train_tiles:,} | straight-line stand-in: {straight_tiles:,}")
print(f"largest tile file: {largest_file / 1e6:.2f} MB")

# Footpaths.
footpaths = read_footpaths(f"{folder}/station_footpaths.bin")
offsets, neighbour, seconds = footpaths["footpath_offsets"], footpaths["footpath_station"], footpaths["footpath_seconds"]
expect(len(offsets) == station_count + 1 and offsets[-1] == len(neighbour), "footpaths: offsets")
source = np.repeat(np.arange(station_count), np.diff(offsets))
expect(np.all(seconds <= footpath_seconds_limit), "footpaths: longer than the limit")
expect(np.all(source != neighbour), "footpaths: station is its own neighbour")
forward = np.sort(source.astype(np.int64) * station_count + neighbour)
backward = np.sort(neighbour.astype(np.int64) * station_count + source)
expect(np.array_equal(forward, backward), "footpaths: not symmetric")
order_forward = np.argsort(source.astype(np.int64) * station_count + neighbour)
order_backward = np.argsort(neighbour.astype(np.int64) * station_count + source)
expect(np.array_equal(seconds[order_forward], seconds[order_backward]), "footpaths: seconds differ between the two directions")
snapped = footpaths["snap_metres"] != 65535
print(f"stations {station_count:,} | snapped to the network {int(snapped.sum()):,} | footpath pairs (directed) {len(neighbour):,} | "
      f"stations with a footpath {int((np.diff(offsets) > 0).sum()):,} | file {os.path.getsize(f'{folder}/station_footpaths.bin') / 1e6:.2f} MB")


# Detour: real path distance divided by straight-line distance.
def describe(label, straight, path):
    if not len(path):                       # Cyprus has no train station
        print(f"  {label:<46} none")
        return
    ratio = path / straight
    print(f"  {label:<46} pairs {len(ratio):>9,} | sum of paths / sum of straight lines {path.sum() / straight.sum():.3f} | "
          f"median {np.median(ratio):.3f} | mean {ratio.mean():.3f} | 10th to 90th percentile {np.percentile(ratio, 10):.2f} to {np.percentile(ratio, 90):.2f}")


rows = np.fromfile(f"{folder}/measure_tile_station.bin", dtype="<f4").reshape(-1, 3)
rows = rows[rows[:, 0] >= 100]
print("detour, tile centre to station (pairs at least 100 m apart in a straight line):")
describe("all real-path entries", rows[:, 0], rows[:, 1])
for bit, label in ((1, "within the access distance"), (2, "the nearest beyond"), (4, "the nearest train station")):
    chosen = rows[(rows[:, 2].astype(int) & bit) > 0]
    describe(label, chosen[:, 0], chosen[:, 1])
if os.path.exists(f"{folder}/measure_tile_tile.bin"):
    rows = np.fromfile(f"{folder}/measure_tile_tile.bin", dtype="<f4").reshape(-1, 2)
    reached = rows[rows[:, 1] >= 0]
    print(f"detour, tile centre to tile centre: {len(rows):,} pairs, {len(rows) - len(reached):,} not connected within the search limit")
    describe("all pairs", reached[:, 0], reached[:, 1])
    for low, high in ((0, 1000), (1000, 2000), (2000, 3000), (3000, 5000)):
        chosen = reached[(reached[:, 0] >= low) & (reached[:, 0] < high)]
        if len(chosen):
            describe(f"{low} to {high} m straight line", chosen[:, 0], chosen[:, 1])

print("problems:", problems if problems else "none")
sys.exit(1 if problems else 0)
