"""Leaves out of a link the walks of tiles that are only tied to a path across wide water. Run after pack_own_tables.py for both countries.

  python3 -I walking/link_without_water.py <link folder> <first country's walk folder "own"> <second country's walk folder "own"> <folder of the joint run>

pack_own_tables.py notes such tiles in tied_over_the_sea.npy and takes the walks out of the country's own lists. The link was calculated
with the same ties, so its walks to stations of the other country are wrong for the same tiles (the banks of the Danube). Straight lines go as well: where no path leads to a station abroad, there is a river in between
(the islands in the Danube).
"""
import glob
import os
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.join(HERE, "..", "prep"))
from container import read_container, write_container
from read_tables import read_tiles_part

link, *folders, joint = sys.argv[1:5]
STRAIGHT_LINE = 8
wrong = np.concatenate([np.concatenate([read_tiles_part(path)["h3"] for path in sorted(glob.glob(f"{folder}/tiles-*.bin"))])[np.load(f"{folder}/tied_over_the_sea.npy")] for folder in folders])
streams = read_container(f"{link}/link-tiles.bin")[1]
cells = streams["h3_low"].astype(np.uint64) | streams["h3_high"].astype(np.uint64) << np.uint64(32)
counts, stays = np.diff(streams["access_offsets"].astype(np.int64)), ~np.isin(cells, wrong)
parts = [read_tiles_part(path) for path in sorted(glob.glob(f"{joint}/tiles-*.bin"))]
lines = set()                                                 # (tile, seconds) of the straight lines in the joint run
for part in parts:
    at = np.flatnonzero(part["access_kind"] & STRAIGHT_LINE)
    lines |= set(zip(np.repeat(part["h3"], np.diff(part["access_offsets"].astype(np.int64)))[at].tolist(), part["access_seconds"][at].tolist()))
row = np.repeat(np.arange(len(cells)), counts)
straight = np.array([pair in lines for pair in zip(cells[row].tolist(), streams["access_seconds"].tolist())], dtype=bool)
entries = stays[row] & ~straight
stays = np.bincount(row[entries], minlength=len(cells)) > 0
counts = np.bincount(row[entries], minlength=len(cells))
write_container(f"{link}/link-tiles.bin", "link-tiles", {
    "h3_low": streams["h3_low"][stays], "h3_high": streams["h3_high"][stays], "access_offsets": np.r_[0, np.cumsum(counts[stays])].astype("<u4"),
    "access_stations": streams["access_stations"][entries], "access_seconds": streams["access_seconds"][entries]}, True)
print(f"link: {int((~stays).sum()):,} tiles with {int((~entries).sum()):,} walks across wide water or without a path left out, {int(stays.sum()):,} tiles stay")
