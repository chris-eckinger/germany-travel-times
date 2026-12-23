"""Puts walks of an earlier build of the same country back into its new tiles where the new lists no longer hold them.

  python3 -I walking/keep_earlier_walks.py <earlier tiles folder> <earlier stations.bin> <new tiles folder> <new stations.bin>

A tile's list holds the three nearest stops beyond 800 metres. When a stop with two trips a day starts to be served, it takes the place of a farther
stop with many, and the tile becomes slower to reach though nothing on the way has changed. The time of a walk depends only on the tile, the stop
and the paths, so both builds must use the same walk graph and the same tiles. Stations are matched by their exact position, in the order of the
file where several share one. A stop that is gone from the new file is not put back. Run twice it changes nothing.
"""
import collections
import json
import os
import sys

import numpy as np

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "prep"))
from container import read_container, write_container

earlier, earlier_stations, new, new_stations = sys.argv[1:5]


def positions(path):
    streams = read_container(path)[1]
    return list(zip(streams["latitude_e7"].tolist(), streams["longitude_e7"].tolist()))


waiting = collections.defaultdict(collections.deque)
after = positions(new_stations)
for number, place in enumerate(after):
    waiting[place].append(number)
number_now = np.array([waiting[place].popleft() if waiting[place] else -1 for place in positions(earlier_stations)])
summary, before = (json.load(open(f"{folder}/tiles.json")) for folder in (new, earlier))
for name, group in summary["groups"].items():
    parts = before["groups"][name]["parts"]
    assert [part["tiles"] for part in parts] == [part["tiles"] for part in group["parts"]], "the two builds have other tiles"
    group["access_entries"] = 0
    for part, old_part in zip(group["parts"], parts):
        old, now = read_container(f"{earlier}/{old_part['file']}")[1], dict(read_container(f"{new}/{part['file']}")[1])
        assert np.array_equal(old["h3_low"], now["h3_low"]) and np.array_equal(old["h3_high"], now["h3_high"]), "the two builds have other tiles"
        tile_of = lambda streams: np.repeat(np.arange(len(streams["h3_low"]), dtype=np.int64), np.diff(streams["access_offsets"].astype(np.int64)))
        old_tile, tile = tile_of(old), tile_of(now)
        station = number_now[old["access_stations"]]
        lost = (station >= 0) & ~np.isin(old_tile * len(after) + station, tile * len(after) + now["access_stations"])
        tile, stations, seconds = (np.concatenate(pair) for pair in ((tile, old_tile[lost]), (now["access_stations"], station[lost]), (now["access_seconds"], old["access_seconds"][lost])))
        order = np.lexsort((stations, seconds, tile))
        now["access_offsets"] = np.concatenate([[0], np.cumsum(np.bincount(tile, minlength=len(now["h3_low"])))]).astype("<u4")
        now["access_stations"], now["access_seconds"] = stations[order].astype("<i4"), seconds[order].astype("<u2")
        part["bytes"] = write_container(f"{new}/{part['file']}", "tiles", now, True)
        part["access_entries"] = len(order)
        group["access_entries"] += len(order)
        print(f"{part['file']}: {int(lost.sum()):,} earlier walks put back at {len(set(old_tile[lost].tolist())):,} tiles")
json.dump(summary, open(f"{new}/tiles.json", "w"), indent=1)
