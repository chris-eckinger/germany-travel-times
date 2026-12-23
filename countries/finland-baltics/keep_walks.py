"""Puts the walks of two runs of build_walking_tables together, so that a new stop pushes no walk out.

  python3 -I countries/finland-baltics/keep_walks.py <plain folder, all stations> <plain folder, only the stations from before year_end/> [<own_stations.bin>]

A tile keeps the walks within 800 m and, for each kind of day, those to the three nearest stops beyond and to the nearest train station.
A stop with two buses a day would take the place of a better one behind it, and the tile would get slower through more trips. So each tile
gets the walks of both runs. Stations have the same numbers in both (keep_numbers.py). With the station list
of make_station_input.py, walks to stops where nobody may get on or off are not brought back. Changes the first folder.
"""
import glob
import json
import os
import struct
import sys

import numpy as np

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "walking"))
from read_tables import read_tiles_part

folder, before = sys.argv[1:3]
in_use = np.fromfile(sys.argv[3], dtype=[("latitude", "<f8"), ("longitude", "<f8"), ("flag", "<u8")])["flag"] >> 1 & 15 > 0 if len(sys.argv) > 3 else None
summary, added = json.load(open(f"{folder}/summary.json")), 0
for part, path in zip(summary["tile_parts"], sorted(glob.glob(f"{folder}/tiles-*.bin")), strict=True):
    assert path.endswith(part["file"])
    now, then = read_tiles_part(path), read_tiles_part(f"{before}/{part['file']}")
    assert np.array_equal(now["h3"], then["h3"])
    count = len(now["h3"])
    tile = np.concatenate([np.repeat(np.arange(count), np.diff(table["access_offsets"].astype(np.int64))) for table in (now, then)])
    station, seconds, kind = (np.concatenate([now[name], then[name]]) for name in ("access_station", "access_seconds", "access_kind"))
    order = np.lexsort((seconds, station, tile))                     # the shorter walk where both have one
    if in_use is not None:
        order = order[(order < len(now["access_station"])) | in_use[station[order]]]
    first = np.r_[True, (np.diff(tile[order]) != 0) | (np.diff(station[order].astype(np.int64)) != 0)]
    order = order[first]
    order = order[np.lexsort((station[order], seconds[order], tile[order]))]
    added += len(order) - len(now["access_station"])
    offsets = np.r_[0, np.cumsum(np.bincount(tile[order], minlength=count))].astype("<u4")
    with open(path, "wb") as handle:
        handle.write(struct.pack("<4sIII", b"WTIL", 1, count, len(order)))
        for column in (now["h3"], now["latitude_e7"], now["longitude_e7"], offsets, station[order], seconds[order], now["snap_metres"], kind[order], now["flags"]):
            handle.write(column.tobytes())
    part["entries"] = len(order)
    summary["access_entries"] += len(order) - len(now["access_station"])
json.dump(summary, open(f"{folder}/summary.json", "w"), indent=2)
print(f"walks kept although a new stop is nearer: {added:,}; now {summary['access_entries']:,}")
