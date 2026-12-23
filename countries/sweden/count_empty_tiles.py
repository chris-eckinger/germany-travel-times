"""How many tiles have neither residents nor a stop nearby, and what larger tiles there would save. Changes nothing.

  python3 -I countries/sweden/count_empty_tiles.py <tiles folder> <stations.bin>

Nearby: within 800 m in a straight line of the tile's centre. A larger tile (one or two H3 sizes up) only replaces
its smaller ones where all of them are in the list, are empty and belong to the country.
"""
import collections
import json
import os
import sys

import h3
import numpy as np
from scipy.spatial import cKDTree

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "prep"))
from container import read_container

folder, stations = sys.argv[1:3]
tiles = np.fromfile(f"{folder}/tiles.bin", dtype=np.dtype([("h3", "<u8"), ("latitude", "<f8"), ("longitude", "<f8")]))
population = np.fromfile(f"{folder}/population.bin", dtype="<u4")
counts = json.load(open(f"{folder}/counts.json"))
coarse = counts["coarse"]
split = coarse and counts["fine"] // 7
streams = read_container(stations)[1]


def on_sphere(latitude, longitude):
    latitude, longitude = np.radians(latitude), np.radians(longitude)
    return 6371008.8 * np.column_stack([np.cos(latitude) * np.cos(longitude), np.cos(latitude) * np.sin(longitude), np.sin(latitude)])


near = np.isfinite(cKDTree(on_sphere(streams["latitude_e7"] / 1e7, streams["longitude_e7"] / 1e7)).query(
    on_sphere(tiles["latitude"][:coarse], tiles["longitude"][:coarse]), distance_upper_bound=800)[0])
nobody = population[:coarse] == 0
empty = nobody & ~near
shown = coarse - split + counts["fine"]
print(f"coarse tiles {coarse:,}; split into fine ones {split:,}; tiles on the map (mixed set) {shown:,}")
print(f"without residents {int(nobody.sum()):,}; without residents and without a stop within 800 m {int(empty.sum()):,} ({empty.mean():.0%} of the coarse ones, {empty.sum() / shown:.0%} of the mixed set)")
cells = {h3.int_to_str(cell) for cell in tiles["h3"][:coarse][empty].tolist()}
left = shown
for size in (7, 6):
    parents = collections.Counter(h3.cell_to_parent(cell, size) for cell in cells)
    full = {parent for parent, number in parents.items() if number == 7}
    saved = 6 * len(full)
    left -= saved
    print(f"size {size} where all seven are empty: {len(full):,} larger tiles, {saved:,} fewer; {left:,} tiles on the map")
    cells = full
