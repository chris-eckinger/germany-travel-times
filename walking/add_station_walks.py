"""Gives a country's finished walks the stations that prep/add_ended_operators.py added or that are served on more days now.

  python3 -I walking/add_station_walks.py prepare <old stations.bin> <new stations.bin> <tiles folder> <work folder>
  walking/target/release/build_walking_tables <walk graph> <work folder>/tiles.bin <work folder>/stations.bin <work folder>/plain
  python3 -I walking/add_station_walks.py finish  <old stations.bin> <new stations.bin> <tiles folder> <work folder> <walk graph> <land.geojson>,<land.geojson>,... <output folder>

<tiles folder> holds tiles.json, coarse-*.bin, split-*.bin and footpaths.bin as link_walking.py finish wrote them; <output folder> gets the same files. Every
walk that is there stays as it is, so no tile can become slower and no other tile changes. What the new run has of the stations in question is added, except
walks over the sea and of 18.2 hours or more. The land files are the outlines of all land around (sea_walks.py). Footpaths: those from and to new stations.
Then run add_timetable_walks.py on the new footpaths.bin.
"""
import glob
import json
import os
import shutil
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.join(HERE, "..", "prep"))
from container import read_container, write_container
from read_tables import read_footpaths, read_tiles_part

TILE = np.dtype([("h3", "<u8"), ("latitude", "<f8"), ("longitude", "<f8")])
STATION = np.dtype([("latitude", "<f8"), ("longitude", "<f8"), ("flag", "<u8")])
mode, old_path, new_path, tiles_folder, work = sys.argv[1:6]
old, new = read_container(old_path)[1], read_container(new_path)[1]
old_count, new_count = len(old["latitude_e7"]), len(new["latitude_e7"])
assert np.array_equal(old["latitude_e7"], new["latitude_e7"][:old_count]) and np.array_equal(old["longitude_e7"], new["longitude_e7"][:old_count]), "the stations were renumbered"
wanted = np.r_[(new["served_days"][:old_count] & ~old["served_days"]) > 0, np.ones(new_count - old_count, dtype=bool)]
summary = json.load(open(f"{tiles_folder}/tiles.json"))
parts = [(group, part) for group in ("coarse", "split") for part in summary["groups"][group]["parts"]]
packed = [read_container(f"{tiles_folder}/{part['file']}") for _, part in parts]

if mode == "prepare":
    os.makedirs(work, exist_ok=True)
    pieces = []
    for _, streams in packed:
        piece = np.zeros(len(streams["h3_low"]), dtype=TILE)
        piece["h3"] = streams["h3_low"].astype(np.uint64) | streams["h3_high"].astype(np.uint64) << np.uint64(32)
        piece["latitude"], piece["longitude"] = streams["latitude_e7"] / 1e7, streams["longitude_e7"] / 1e7
        pieces.append(piece)
    np.concatenate(pieces).tofile(f"{work}/tiles.bin")
    stations = np.zeros(new_count, dtype=STATION)
    stations["latitude"], stations["longitude"] = new["latitude_e7"] / 1e7, new["longitude_e7"] / 1e7
    stations["flag"] = new["train_station"].astype(np.uint64) | new["served_days"].astype(np.uint64) << np.uint64(1)
    stations.tofile(f"{work}/stations.bin")
    print(f"{sum(map(len, pieces)):,} tiles, {new_count:,} stations, {int(wanted.sum()):,} of them in question")
    sys.exit()

import shapely
from sea_walks import OWN_TILE_METRES, STRAIGHT_LINE, over_the_sea, small_pieces

graph, lands, output = sys.argv[6:9]
plain = [read_tiles_part(path) for path in sorted(glob.glob(f"{work}/plain/tiles-*.bin"))]
joined = {name: np.concatenate([part[name] for part in plain]) for name in ("h3", "latitude_e7", "longitude_e7", "access_station", "access_seconds", "access_kind", "snap_metres")}
tile = np.repeat(np.arange(len(joined["h3"])), np.concatenate([np.diff(part["access_offsets"].astype(np.int64)) for part in plain]))
station, seconds = joined["access_station"].astype(np.int64), joined["access_seconds"]
latitude, longitude = joined["latitude_e7"] / 1e7, joined["longitude_e7"] / 1e7
take = np.flatnonzero(wanted[station] & (seconds < 65535))

tree = shapely.STRtree([piece for path in lands.split(",") for piece in small_pieces(shapely.from_geojson(json.dumps(json.load(open(path))["geometry"])))])
node = np.fromfile(f"{work}/plain/tile_nodes.bin", dtype="<u4")
places = np.memmap(f"{graph}/node_latitude_longitude.bin", dtype="<i4", mode="r").reshape(-1, 2)
asked = np.unique(tile[take])
far = asked[(node[asked] != 0xFFFFFFFF) & (joined["snap_metres"][asked] > OWN_TILE_METRES)]
at, over = np.array(places[node[far]]).reshape(-1, 2) / 1e7, np.zeros(len(latitude), dtype=bool)
over[far] = over_the_sea(tree, None, latitude[far], longitude[far], at[:, 0], at[:, 1])
straight = (joined["access_kind"][take] & STRAIGHT_LINE) > 0
wet, lines = ~straight & over[tile[take]], take[straight]
wet[straight] = over_the_sea(tree, None, latitude[tile[lines]], longitude[tile[lines]], new["latitude_e7"][station[lines]] / 1e7, new["longitude_e7"][station[lines]] / 1e7)
print(f"{len(take):,} walks to the stations in question, {int(wet.sum()):,} of them over the sea and left out")
take = take[~wet]

os.makedirs(output, exist_ok=True)
start = added = 0
for summary_group in summary["groups"].values():
    summary_group["access_entries"] = 0
for (group, part), (header, streams) in zip(parts, packed):
    count, offsets = part["tiles"], streams["access_offsets"].astype(np.int64)
    assert np.array_equal(streams["h3_low"], (joined["h3"][start:start + count] & np.uint64(0xFFFFFFFF)).astype("<u4"))
    here = take[(tile[take] >= start) & (tile[take] < start + count)]
    own_tile, own_station = np.repeat(np.arange(count), np.diff(offsets)), streams["access_stations"].astype(np.int64)
    here = here[~np.isin((tile[here] - start) * 2**24 + station[here], own_tile * 2**24 + own_station)]
    every_tile, every_station = np.r_[own_tile, tile[here] - start], np.r_[own_station, station[here]]
    every_seconds, late = np.r_[streams["access_seconds"], seconds[here]], np.r_[np.arange(len(own_tile)), len(own_tile) + np.arange(len(here))]
    changed = np.zeros(count, dtype=bool)
    changed[tile[here] - start] = True
    # lists that get nothing keep their order; the others are sorted by time, as everywhere
    order = np.lexsort((late, np.where(changed[every_tile], every_seconds, 0), every_tile))
    grown = {**streams, "access_offsets": np.r_[0, np.cumsum(np.bincount(every_tile, minlength=count))].astype("<u4"), "access_stations": every_station[order].astype("<i4"), "access_seconds": every_seconds[order].astype("<u2")}
    part["bytes"] = write_container(f"{output}/{part['file']}", header["content"], grown, True, station_count=header["station_count"])
    part["access_entries"] = len(order)
    summary["groups"][group]["access_entries"] += len(order)
    print(f"{part['file']}: {len(here):,} walks added to {int(changed.sum()):,} of {count:,} tiles")
    start += count
for name in os.listdir(tiles_folder):                                       # whatever else lies there
    if os.path.abspath(output) != os.path.abspath(tiles_folder) and name not in {part["file"] for _, part in parts} | {"tiles.json", "footpaths.bin"}:
        shutil.copyfile(f"{tiles_folder}/{name}", f"{output}/{name}")
json.dump(summary, open(f"{output}/tiles.json", "w"), indent=1)

paths, found = read_container(f"{tiles_folder}/footpaths.bin")[1], read_footpaths(f"{work}/plain/station_footpaths.bin")
ends = lambda offsets: np.repeat(np.arange(len(offsets) - 1), np.diff(offsets.astype(np.int64)))
source, target, walk = ends(paths["footpath_offsets"]), paths["footpath_targets"].astype(np.int64), paths["footpath_seconds"]
fresh_source, fresh_target = ends(found["footpath_offsets"]), found["footpath_station"].astype(np.int64)
extra = ((fresh_source >= old_count) | (fresh_target >= old_count)) & ~np.isin(fresh_source * 2**24 + fresh_target, source * 2**24 + target)
source, target, walk = np.r_[source, fresh_source[extra]], np.r_[target, fresh_target[extra]], np.r_[walk, found["footpath_seconds"][extra]]
order = np.lexsort((target, walk, source))
write_container(f"{output}/footpaths.bin", "footpaths", {"footpath_offsets": np.r_[0, np.cumsum(np.bincount(source, minlength=new_count))].astype("<u4"),
                "footpath_targets": target[order].astype("<i4"), "footpath_seconds": walk[order].astype("<u2")}, True, station_count=new_count)
print(f"footpaths: {int(extra.sum()):,} added (directed)")
