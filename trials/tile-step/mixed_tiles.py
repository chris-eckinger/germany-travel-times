"""Puts the page's own ("mixed") tile set of a country into one uncompressed container, for the trial programs of this folder.

  python3 -I trials/tile-step/mixed_tiles.py OUT.raw.bin --coarse FILE ... --split FILE ...

Large tiles without those that have small children, plus the children, in the order of the hexagon tree (web/tiles.js, mergeInTreeOrder).
"""
import os
import sys

import numpy as np

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "prep"))
from container import read_container, write_container

out, rest = sys.argv[1], sys.argv[2:]
cut = rest.index("--split")
groups = [rest[1:cut], rest[cut + 1:]]
names = ("h3_low", "h3_high", "latitude_e7", "longitude_e7")
parts = [[read_container(path)[1] for path in paths] for paths in groups]
flat = [part for group in parts for part in group]
column = {name: np.concatenate([part[name] for part in flat]) for name in names}
fine = np.r_[np.zeros(sum(len(p["h3_low"]) for p in parts[0]), bool), np.ones(sum(len(p["h3_low"]) for p in parts[1]), bool)]
counts = np.concatenate([np.diff(part["access_offsets"].astype(np.int64)) for part in flat])
stations, seconds = (np.concatenate([part[name] for part in flat]) for name in ("access_stations", "access_seconds"))
starts = np.r_[0, np.cumsum(counts)]
identifier = column["h3_high"].astype(np.uint64) << np.uint64(32) | column["h3_low"].astype(np.uint64)
without_resolution = ~(np.uint64(0xF) << np.uint64(52))
below_8 = np.uint64((1 << 21) - 1)
parent = (identifier & without_resolution) | below_8                        # everything after the digit of resolution 8 filled up
keep = fine | ~np.isin(parent, parent[fine])
position = (identifier & without_resolution) >> np.uint64(18)
chosen = np.flatnonzero(keep)
chosen = chosen[np.argsort(position[chosen], kind="stable")]
length = counts[chosen]
offsets = np.r_[0, np.cumsum(length)]
entry = np.repeat(starts[chosen] - offsets[:-1], length) + np.arange(offsets[-1])
streams = {name: column[name][chosen] for name in names}
streams.update(access_offsets=offsets.astype(np.uint32), access_stations=stations[entry], access_seconds=seconds[entry])
write_container(out, "tiles", streams, False)
print(out, len(chosen), "tiles", int(fine[chosen].sum()), "of them small,", offsets[-1], "walks")
