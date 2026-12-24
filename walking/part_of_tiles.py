"""Walks for a part of a country, after a few stops have been added or have got service: only the tiles near them are computed anew.

  python3 -I walking/part_of_tiles.py choose <built before> <built now> <tiles folder of the country (tiles.bin, population.bin)> <output folder> [<kilometres, 15>]
  python3 -I walking/part_of_tiles.py merge <packed tiles before> <plain tables of the chosen tiles> <built before> <built now> <output tiles folder>

"choose" writes tiles.bin and population.bin of the tiles within the distance of a station that is new or called at by a trip behind the last one of before.
Between the two run walks_by_line.sh and missing_stops.sh on them, on the same path graph as before. "merge" adds to every tile the walks it lacks; none goes and none gets longer.
Straight lines (no path found) are not added, and a tile joined to a path more than 500 metres away gets new walks only if an old one has the same time as now: the walks over
the sea that packing left out stay out. Footpaths between stops are added where a new or touched station stands at one end.
"""
import glob
import json
import os
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, "..", "prep")]
from container import read_container, write_container
from read_tables import read_footpaths, read_tiles_part
from sea_walks import OWN_TILE_METRES, STRAIGHT_LINE

KINDS = ("weekday", "friday", "saturday", "sunday")


def touched(before, now):
    stations = read_container(f"{now}/stations.bin")[1]
    found = set(range(read_container(f"{before}/stations.bin")[0]["station_count"], len(stations["latitude_e7"])))
    for kind in KINDS:
        trips = read_container(f"{before}/service-day-{kind}.bin")[0]["trip_count"]
        day = read_container(f"{now}/service-day-{kind}.bin")[1]
        found.update(day["trip_first_station"][trips:].tolist())
        found.update(day["hop_arrival_station"][int(day["trip_hops"][:trips].astype(np.int64).sum()):].tolist())
    found = np.array(sorted(found))
    return found, stations["latitude_e7"][found] / 1e7, stations["longitude_e7"][found] / 1e7


if sys.argv[1] == "choose":
    before, now, tiles_folder, output = sys.argv[2:6]
    kilometres = float(sys.argv[6]) if len(sys.argv) > 6 else 15
    numbers, latitude, longitude = touched(before, now)
    tiles = np.fromfile(f"{tiles_folder}/tiles.bin", dtype=[("h3", "<u8"), ("latitude", "<f8"), ("longitude", "<f8")])
    near = np.zeros(len(tiles), dtype=bool)
    for a, b in zip(latitude, longitude):
        near |= np.hypot(tiles["latitude"] - a, (tiles["longitude"] - b) * np.cos(np.radians(a))) * 111.195 <= kilometres
    os.makedirs(output, exist_ok=True)
    tiles[near].tofile(f"{output}/tiles.bin")
    np.fromfile(f"{tiles_folder}/population.bin", "<u4")[near].tofile(f"{output}/population.bin")
    print(f"{near.sum():,} of {len(tiles):,} tiles near {len(numbers):,} stations")
    sys.exit()

earlier, plain, before, now, output = sys.argv[2:7]

numbers = touched(before, now)[0]
count = read_container(f"{now}/stations.bin")[0]["station_count"]
os.makedirs(output, exist_ok=True)
parts = [read_tiles_part(path) for path in sorted(glob.glob(f"{plain}/tiles-*.bin"))]
cells = np.concatenate([part["h3"] for part in parts])
far = np.concatenate([part["snap_metres"] for part in parts]) > OWN_TILE_METRES
of = np.repeat(np.arange(len(cells)), np.concatenate([np.diff(part["access_offsets"].astype(np.int64)) for part in parts]))
station, seconds, kind = (np.concatenate([part[name] for part in parts]).astype(np.int64) for name in ("access_station", "access_seconds", "access_kind"))
usable = (kind & STRAIGHT_LINE == 0) & (seconds < 65535)
order = np.argsort(cells)
summary, seen, added_all, differing = json.load(open(f"{earlier}/tiles.json")), 0, 0, 0
for group in summary["groups"].values():
    group["access_entries"] = 0
    for part in group["parts"]:
        header, old = read_container(f"{earlier}/{part['file']}")
        old = dict(old)
        ids = old["h3_low"].astype(np.uint64) | old["h3_high"].astype(np.uint64) << np.uint64(32)
        by_id = np.argsort(ids)
        place = np.searchsorted(ids[by_id], cells).clip(max=len(ids) - 1)
        tile_here = np.where(ids[by_id][place] == cells, by_id[place], -1)                    # number in this part of each chosen tile
        seen += int((tile_here >= 0).sum())
        tile = np.repeat(np.arange(len(ids), dtype=np.int64), np.diff(old["access_offsets"].astype(np.int64)))
        have = dict(zip((tile * count + old["access_stations"]).tolist(), old["access_seconds"].tolist())) if (tile_here >= 0).any() else {}
        mine = np.flatnonzero(usable & (tile_here[of] >= 0))
        keys = tile_here[of[mine]] * count + station[mine]
        known = np.array([have.get(key, -1) for key in keys.tolist()], dtype=np.int64)
        same = np.zeros(len(cells), dtype=bool)
        same[of[mine][known == seconds[mine]]] = True
        differing += int(((known >= 0) & (known != seconds[mine])).sum())
        new = (known < 0) & (~far[of[mine]] | same[of[mine]])
        tiles = np.r_[tile, tile_here[of[mine]][new]]
        stops, times = np.r_[old["access_stations"], station[mine][new]], np.r_[old["access_seconds"], seconds[mine][new]]
        if new.any():
            sort = np.lexsort((stops, times, tiles))
            old["access_offsets"] = np.r_[0, np.cumsum(np.bincount(tiles, minlength=len(ids)))].astype("<u4")
            old["access_stations"], old["access_seconds"] = stops[sort].astype("<i4"), times[sort].astype("<u2")
        part["bytes"] = write_container(f"{output}/{part['file']}", "tiles", old, True, station_count=header["station_count"])
        part["access_entries"] = len(stops)
        group["access_entries"] += len(stops)
        added_all += int(new.sum())
assert seen == len(cells), "the chosen tiles are not all in the packed ones"
json.dump(summary, open(f"{output}/tiles.json", "w"), indent=1)
print(f"{seen:,} tiles, {added_all:,} walks added, {differing} walks have another time than before (kept as before)")

header, old = read_container(f"{earlier}/footpaths.bin")
paths = read_footpaths(f"{plain}/station_footpaths.bin")
assert len(paths["footpath_offsets"]) == count + 1
start_of = lambda offsets: np.repeat(np.arange(len(offsets) - 1, dtype=np.int64), np.diff(offsets.astype(np.int64)))
a, b, t = start_of(paths["footpath_offsets"]), paths["footpath_station"].astype(np.int64), paths["footpath_seconds"]
have_a, have_b = start_of(old["footpath_offsets"]), old["footpath_targets"].astype(np.int64)
new = (np.isin(a, numbers) | np.isin(b, numbers)) & ~np.isin(a * count + b, have_a * count + have_b)
a, b, t = np.r_[have_a, a[new]], np.r_[have_b, b[new]], np.r_[old["footpath_seconds"], t[new]]
sort = np.lexsort((b, t, a))
write_container(f"{output}/footpaths.bin", "footpaths", {"footpath_offsets": np.r_[0, np.cumsum(np.bincount(a, minlength=count))].astype("<u4"),
                "footpath_targets": b[sort].astype("<i4"), "footpath_seconds": t[sort].astype("<u2")}, True, station_count=count)
print(f"{new.sum():,} footpaths added")
