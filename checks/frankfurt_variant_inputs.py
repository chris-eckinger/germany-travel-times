"""Inputs for the explanation runs of the Frankfurt comparison (TECHNICAL-NOTES 8, step 1, check 4): the deliberate differences
from the old map, switched back one at a time. Writes uncompressed containers and one table into checks/build/frankfurt/inputs/:

  tiles-old-rule.raw.bin, footpaths-old-rule.raw.bin
      the old access rule: only stations within 800 m, the 800 m counted inside the path network only, tiles more than 500 m
      from a path get no station, any piece of the network; no "3 nearest beyond", no nearest train station.
      Taken from the walking builder's run data/walking/work/frankfurt_old_rule_stations (walking/README.md).
  tiles-straight-line.raw.bin
      the new access rule on straight lines x 1.33 instead of real paths (within 800 m, the 3 nearest beyond, the nearest
      train station within 10 km). Its footpaths are the stand-in of prep: data/built/native/footpaths.raw.bin.
  direct-walk-real-paths.bin
      tiles x tiles 32-bit seconds: the walk between two tiles on real paths (measured by the walking builder for pairs up to
      5 km apart in a straight line); straight line x 1.33 for pairs further apart; none where the paths do not connect.

Usage: python3 -I checks/frankfurt_variant_inputs.py
"""
import os
import sys

import numpy as np

project = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(project, "prep"))
sys.path.insert(0, os.path.join(project, "walking"))
from container import read_container, write_container   # noqa: E402
from read_tables import read_footpaths, read_tiles_part  # noqa: E402

NEVER = 0x3FFFFFFF
METRES_PER_SECOND = 4.8 / 3.6
DETOUR_FACTOR = 1.33
output = os.path.join(project, "checks/build/frankfurt/inputs")
os.makedirs(output, exist_ok=True)


def straight_metres(latitude_a, longitude_a, latitude_b, longitude_b):
    radians = np.pi / 180
    inside = (np.sin((latitude_b - latitude_a) * radians / 2) ** 2
              + np.cos(latitude_a * radians) * np.cos(latitude_b * radians) * np.sin((longitude_b - longitude_a) * radians / 2) ** 2)
    return 2 * 6371008.8 * np.arcsin(np.sqrt(inside))


def write_tiles(path, base, lists, station_count):
    """lists: per tile a list of (station, seconds, kind), sorted by seconds."""
    offsets = np.zeros(len(lists) + 1, dtype="<u4")
    offsets[1:] = np.cumsum([len(entries) for entries in lists])
    flat = [entry for entries in lists for entry in entries]
    streams = {"h3_low": base["h3_low"], "h3_high": base["h3_high"], "latitude_e7": base["latitude_e7"], "longitude_e7": base["longitude_e7"],
               "access_offsets": offsets,
               "access_stations": np.array([entry[0] for entry in flat], dtype="<i4"),
               "access_seconds": np.array([entry[1] for entry in flat], dtype="<u2"),
               "access_kinds": np.array([entry[2] for entry in flat], dtype="<u1")}
    write_container(path, "tiles", streams, compressed=False, station_count=station_count)


_, base = read_container(os.path.join(project, "data/walking/frankfurt/containers/tiles-000.raw.bin"))
tile_count = len(base["latitude_e7"])
tile_latitude, tile_longitude = base["latitude_e7"] / 1e7, base["longitude_e7"] / 1e7
_, stations = read_container(os.path.join(project, "data/built/native/stations.raw.bin"))
station_count = len(stations["latitude_e7"])

# 1. the old access rule
old_folder = os.path.join(project, "data/walking/work/frankfurt_old_rule_stations")
old = read_tiles_part(os.path.join(old_folder, "tiles-000.bin"))
assert np.array_equal(old["latitude_e7"], base["latitude_e7"]) and np.array_equal(old["longitude_e7"], base["longitude_e7"])
lists = []
for tile in range(tile_count):
    entries = range(old["access_offsets"][tile], old["access_offsets"][tile + 1])
    lists.append([(int(old["access_station"][entry]), int(old["access_seconds"][entry]), 1) for entry in entries
                  if old["access_kind"][entry] & 1 and not old["access_kind"][entry] & 8])
write_tiles(os.path.join(output, "tiles-old-rule.raw.bin"), base, lists, station_count)
print(f"old rule: {sum(1 for entries in lists if entries)} of {tile_count} tiles have a station within 800 m, {sum(len(entries) for entries in lists)} entries")
old_footpaths = read_footpaths(os.path.join(old_folder, "station_footpaths.bin"))
write_container(os.path.join(output, "footpaths-old-rule.raw.bin"), "footpaths",
                {"footpath_offsets": old_footpaths["footpath_offsets"], "footpath_targets": old_footpaths["footpath_station"].astype("<i4"),
                 "footpath_seconds": old_footpaths["footpath_seconds"]}, compressed=False, station_count=station_count)
print(f"old rule: {len(old_footpaths['footpath_seconds'])} footpaths (counted from both ends)")

# 2. the new access rule on straight lines
station_latitude, station_longitude = stations["latitude_e7"] / 1e7, stations["longitude_e7"] / 1e7
near = np.flatnonzero((np.abs(station_latitude - tile_latitude.mean()) < 0.5) & (np.abs(station_longitude - tile_longitude.mean()) < 0.8))
lists = []
for tile in range(tile_count):
    metres = straight_metres(tile_latitude[tile], tile_longitude[tile], station_latitude[near], station_longitude[near]) * DETOUR_FACTOR
    order = np.argsort(metres, kind="stable")
    within = int(np.searchsorted(metres[order], 800, side="right"))
    chosen = {int(near[index]): 1 for index in order[:within]}
    for index in order[within:within + 3]:
        chosen[int(near[index])] = 2
    trains = [index for index in order if stations["train_station"][near[index]]]
    if trains and metres[trains[0]] <= 10000:
        chosen[int(near[trains[0]])] = chosen.get(int(near[trains[0]]), 0) | 4
    position = {int(near[index]): metres[index] for index in order[:within + 3]}
    if trains:
        position[int(near[trains[0]])] = metres[trains[0]]
    entries = sorted((int(np.ceil(position[station] / METRES_PER_SECOND)), station, kind) for station, kind in chosen.items())
    lists.append([(station, seconds, kind) for seconds, station, kind in entries])
write_tiles(os.path.join(output, "tiles-straight-line.raw.bin"), base, lists, station_count)
print(f"straight line: {sum(1 for entries in lists if any(entry[2] & 1 for entry in entries))} of {tile_count} tiles have a station within 800 m, {sum(len(entries) for entries in lists)} entries")

# 3. the walk between tiles on real paths
pairs = np.fromfile(os.path.join(project, "data/walking/frankfurt/plain/measure_tile_tile.bin"), dtype="<f4").reshape(-1, 2)
straight = straight_metres(tile_latitude[:, None], tile_longitude[:, None], tile_latitude[None, :], tile_longitude[None, :])
walk = np.ceil(straight * DETOUR_FACTOR / METRES_PER_SECOND)
first, second = np.nonzero(np.triu(straight <= 5000, 1))            # the order in which the walking builder wrote its pairs
assert len(first) == len(pairs), (len(first), len(pairs))
assert np.abs(straight[first, second] - pairs[:, 0]).max() < 2.0, "the pairs are not in the expected order"
measured = np.where(pairs[:, 1] >= 0, np.ceil(pairs[:, 1] / METRES_PER_SECOND), NEVER)
walk[first, second] = measured
walk[second, first] = measured
np.fill_diagonal(walk, 0)
walk.astype("<i4").tofile(os.path.join(output, "direct-walk-real-paths.bin"))
connected = pairs[:, 1] >= 0
print(f"walk between tiles: {len(pairs)} pairs up to 5 km on real paths ({int((~connected).sum())} not connected), "
      f"sum of paths / sum of straight lines {pairs[connected, 1].sum() / pairs[connected, 0].sum():.3f}")
