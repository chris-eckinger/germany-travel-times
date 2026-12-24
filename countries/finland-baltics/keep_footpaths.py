"""Puts changes on foot of the published build back that the new one no longer lists, because a new stop took their place among the nearest.

  python3 -I countries/finland-baltics/keep_footpaths.py <published footpaths.bin> <new footpaths.bin>

The published stations must have the same numbers in both (keep_numbers.py). Run twice it changes nothing.
"""
import os
import sys

import numpy as np

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "prep"))
from container import read_container, write_container

before, now = read_container(sys.argv[1])[1], dict(read_container(sys.argv[2])[1])
origin = lambda streams: np.repeat(np.arange(len(streams["footpath_offsets"]) - 1), np.diff(streams["footpath_offsets"].astype(np.int64)))
stations = len(now["footpath_offsets"]) - 1
assert len(before["footpath_offsets"]) - 1 <= stations
key = lambda streams: origin(streams) * stations + streams["footpath_targets"]
lost = ~np.isin(key(before), key(now))
start, target, seconds = (np.concatenate(pair) for pair in ((origin(now), origin(before)[lost]), (now["footpath_targets"], before["footpath_targets"][lost]), (now["footpath_seconds"], before["footpath_seconds"][lost])))
order = np.lexsort((target, seconds, start))
kinds = {name: now[name].dtype for name in now}
now["footpath_offsets"] = np.concatenate([[0], np.cumsum(np.bincount(start, minlength=stations))]).astype(kinds["footpath_offsets"])
now["footpath_targets"], now["footpath_seconds"] = target[order].astype(kinds["footpath_targets"]), seconds[order].astype(kinds["footpath_seconds"])
if lost.any():
    write_container(sys.argv[2], read_container(sys.argv[2])[0]["content"], now, True)
print(f"{int(lost.sum())} changes on foot put back; now {len(order):,}")
