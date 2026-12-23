"""Keeps in a link's link-tiles.bin the walks of the link it replaces, as keep_walks.py does within a country.

  python3 -I countries/finland-baltics/keep_link_walks.py <link folder before> <new link folder>

Only for a link whose countries kept their tiles and station numbers (keep_numbers.py), and whose walks before were right. Where both
name a walk, the new one counts. Changes the second folder; run after build_country.sh <country> joining walking.
"""
import os
import sys

import numpy as np

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "prep"))
from container import read_container, write_container

before, now = (read_container(f"{folder}/link-tiles.bin")[1] for folder in sys.argv[1:3])
cells = lambda link: np.repeat(link["h3_low"].astype(np.uint64) | link["h3_high"].astype(np.uint64) << np.uint64(32), np.diff(link["access_offsets"].astype(np.int64)))
tile = np.concatenate([cells(now), cells(before)])
station, seconds = (np.concatenate([now[name], before[name]]) for name in ("access_stations", "access_seconds"))
order = np.lexsort((np.arange(len(tile)), station, tile))
order = order[np.r_[True, (tile[order][1:] != tile[order][:-1]) | (station[order][1:] != station[order][:-1])]]
order = order[np.lexsort((order, seconds[order], tile[order]))]
tiles, starts = np.unique(tile[order], return_index=True)
write_container(f"{sys.argv[2]}/link-tiles.bin", "link-tiles", {
    "h3_low": (tiles & np.uint64(0xFFFFFFFF)).astype("<u4"), "h3_high": (tiles >> np.uint64(32)).astype("<u4"),
    "access_offsets": np.r_[starts, len(order)].astype("<u4"), "access_stations": station[order], "access_seconds": seconds[order]}, True)
print(f"walks of the link kept: {len(order) - len(now['access_stations']):,}; now {len(order):,} in {len(tiles):,} tiles")
