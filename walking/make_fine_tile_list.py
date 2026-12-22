"""ON TRIAL: the tile list for the finer tiles: the seven resolution-9 children of every tile of today, sorted by H3 id.

  python3 -I walking/make_fine_tile_list.py <plain folder of today's tables> <tiles.bin>

Written in the format of make_tiles.py (per tile u64 H3 id, f64 latitude, f64 longitude of the centre), for build_walking_tables.
"""
import glob
import os
import sys

import h3
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from read_tables import read_tiles_part

RECORD = np.dtype([("h3", "<u8"), ("latitude", "<f8"), ("longitude", "<f8")])
parents = np.concatenate([read_tiles_part(path)["h3"] for path in sorted(glob.glob(sys.argv[1] + "/tiles-*.bin"))])
cells = sorted(child for parent in parents.tolist() for child in h3.cell_to_children(h3.int_to_str(parent), 9))
records = np.zeros(len(cells), dtype=RECORD)
for index, cell in enumerate(cells):
    records["h3"][index] = int(cell, 16)
    records["latitude"][index], records["longitude"][index] = h3.cell_to_latlng(cell)
records.tofile(sys.argv[2])
print(f"{len(cells):,} tiles written to {sys.argv[2]}")
