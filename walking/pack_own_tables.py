"""Packs a country's own walking tables for the website, without any neighbour. For countries built standing alone.

  python3 -I walking/pack_own_tables.py <country tiles folder> <plain folder of build_walking_tables> <output folder> [<walk graph folder> <land.geojson> [<whole outline.geojson>]]

Where <country tiles folder> holds wide-water.geojson (leave_out_water.py), rivers and lakes wider than 500 m count as sea.

Writes the same files as `link_walking.py finish` does for a country's own part (coarse-NNN.bin, split-NNN.bin, footpaths.bin, tiles.json),
so a later joining can replace them or leave them. <country tiles folder> holds tiles.bin, population.bin and counts.json.

With the graph and the land, walks over the sea are left out. They come from two rules of build_walking_tables:
  - snapping: a tile is joined to the nearest node of the path network in a straight line, up to 20 km, also across the water;
  - the stand-in: a tile whose piece of the network has no served station gets straight lines to stations, also across the water.
Such a straight piece counts as a walk over the sea when more than 100 m of it lie outside the land (land.geojson). For a tile whose
centre lies in the sea the first 500 m do not count: its homes are on the shore. A path within 500 m of the centre always counts as
the tile's own, so an island that close to the shore keeps its walk. A tile that loses walks this way
gets straight lines (a quarter longer, 4.8 km/h) to the nearest stops within 5 km that it reaches over land, three for each kind of day.
A tile can keep an empty list.
land.geojson holds the own country only. With the whole outline (territorial waters included, land.geojson.outline) nothing beyond the
border counts as sea; without it, walks through a neighbouring country would be left out.
"""
import glob
import json
import os
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.join(HERE, "..", "prep"))
from container import write_container
from read_tables import read_footpaths, read_tiles_part
from sea_walks import OWN_TILE_METRES, STRAIGHT_LINE, over_the_sea, small_pieces

TILES_PER_PART = 400_000
tiles_folder, plain, output = sys.argv[1:4]
ON_LAND_METRES = 5000


os.makedirs(output, exist_ok=True)
counts = json.load(open(f"{tiles_folder}/counts.json"))
population = np.fromfile(f"{tiles_folder}/population.bin", dtype="<u4")
parts = [read_tiles_part(path) for path in sorted(glob.glob(f"{plain}/tiles-*.bin"))]
before = np.cumsum([0] + [len(part["access_station"]) for part in parts])
offsets = np.concatenate([part["access_offsets"][:-1].astype(np.int64) + start for part, start in zip(parts, before)] + [before[-1:]])
own = {name: np.concatenate([part[name] for part in parts]) for name in ("h3", "latitude_e7", "longitude_e7", "access_station", "access_seconds", "access_kind")}
# Seconds are stored in 16 bits, so 65535 means "18.2 hours or more". The engine counts up to 24 hours and would take such a walk as exactly
# 18.2 hours (a quarter of Iceland's tiles), so these entries are left out; their tile may keep an empty list.
real = own["access_seconds"] < 65535
print(f"{int((~real).sum()):,} walks of 18.2 hours or more left out")
if len(sys.argv) > 4:
    import shapely
    graph_folder, land_path = sys.argv[4:6]
    land = shapely.from_geojson(json.dumps(json.load(open(land_path))["geometry"]))
    if os.path.exists(f"{tiles_folder}/wide-water.geojson"):
        # piece by piece: the outlines of several countries can overlap along their borders, and one difference over all of them breaks off there
        water, pieces = shapely.make_valid(shapely.from_geojson(json.dumps(json.load(open(f"{tiles_folder}/wide-water.geojson"))["geometry"]))), shapely.get_parts(land)
        wet = shapely.intersects(pieces, water)
        pieces = np.concatenate([pieces[~wet], shapely.get_parts(shapely.difference(shapely.make_valid(pieces[wet]), water))])
        land = shapely.multipolygons(pieces[shapely.get_type_id(pieces) == 3])
    tree = shapely.STRtree(small_pieces(land))
    waters = shapely.STRtree(small_pieces(shapely.from_geojson(json.dumps(json.load(open(sys.argv[6]))["geometry"])))) if len(sys.argv) > 6 else None
    nodes = np.memmap(f"{graph_folder}/node_latitude_longitude.bin", dtype="<i4", mode="r").reshape(-1, 2)
    tile_node = np.fromfile(f"{plain}/tile_nodes.bin", dtype="<u4")
    stations = np.fromfile(os.path.join(plain, "..", "own_stations.bin"), dtype=[("latitude", "<f8"), ("longitude", "<f8"), ("flags", "<u8")])
    latitude, longitude = own["latitude_e7"] / 1e7, own["longitude_e7"] / 1e7
    snap_metres = np.concatenate([part["snap_metres"] for part in parts])
    tile_of = np.repeat(np.arange(len(latitude)), np.diff(offsets))
    snapped = np.flatnonzero((tile_node != 0xFFFFFFFF) & (snap_metres > OWN_TILE_METRES))
    at = np.array(nodes[tile_node[snapped]]) / 1e7
    tile_over_sea = np.zeros(len(latitude), dtype=bool)
    tile_over_sea[snapped] = over_the_sea(tree, waters, latitude[snapped], longitude[snapped], at[:, 0], at[:, 1])
    stand_in = (own["access_kind"] & STRAIGHT_LINE) > 0
    by_snapping = real & ~stand_in & tile_over_sea[tile_of]
    lines = np.flatnonzero(real & stand_in)
    by_stand_in = np.zeros(len(real), dtype=bool)
    to = stations[own["access_station"][lines]]
    by_stand_in[lines] = over_the_sea(tree, waters, latitude[tile_of[lines]], longitude[tile_of[lines]], to["latitude"], to["longitude"])
    kept = real & ~by_snapping & ~by_stand_in
    left = np.bincount(tile_of, weights=kept, minlength=len(latitude)) > 0
    coarse = np.arange(len(latitude)) < counts["coarse"]
    for text, gone in (("the tile was joined to a path across the sea", by_snapping), ("straight line across the sea", by_stand_in), ("both together", by_snapping | by_stand_in)):
        touched = np.bincount(tile_of, weights=gone, minlength=len(latitude)) > 0
        empty = touched & ~left
        print(f"walks over the sea, {text}: {int(gone.sum()):,} left out, {int(touched.sum()):,} tiles ({int(population[touched & coarse].sum()):,} residents), "
              f"{int(empty.sum()):,} of them now without any walk to a stop ({int(population[empty & coarse].sum()):,} residents)")
    np.save(f"{plain}/walks_over_the_sea.npy", np.unique(tile_of[by_snapping | by_stand_in]))
    np.save(f"{plain}/tied_over_the_sea.npy", np.flatnonzero(tile_over_sea))
    real = kept
    # An island may have a quay but no path that counts. Its tiles were joined to the next shore; now they get the stops they reach over land.
    from scipy.spatial import cKDTree
    losers = np.unique(tile_of[by_snapping | by_stand_in])
    flat = lambda north, east: np.c_[north * 111195, east * 111195 * np.cos(np.radians(latitude.mean()))]       # rough, for the search only
    stretch = max(1, np.cos(np.radians(latitude.mean())) / np.cos(np.radians(latitude.max())), np.cos(np.radians(latitude.min())) / np.cos(np.radians(latitude.mean())))
    near = cKDTree(flat(stations["latitude"], stations["longitude"])).query_ball_point(flat(latitude[losers], longitude[losers]), ON_LAND_METRES * stretch * 1.01)
    tile, station = np.repeat(losers, [len(found) for found in near]), np.array([number for found in near for number in found], dtype=np.int64)
    metres = np.hypot((stations["latitude"][station] - latitude[tile]) * 111195, (stations["longitude"][station] - longitude[tile]) * 111195 * np.cos(np.radians(latitude[tile])))
    known = np.isin(tile * 10**6 + station, tile_of[real] * 10**6 + own["access_station"][real])
    use = (metres <= ON_LAND_METRES) & ~known
    tile, station, metres = tile[use], station[use], metres[use]
    dry = ~over_the_sea(tree, waters, latitude[tile], longitude[tile], stations["latitude"][station], stations["longitude"][station])
    tile, station, metres = tile[dry], station[dry], metres[dry]
    order = np.lexsort((metres, tile))
    tile, station, metres = tile[order], station[order], metres[order]
    chosen = np.zeros(len(tile), dtype=bool)                   # the three nearest of the stops served, for each kind of day, as elsewhere
    for day in range(1, 5):
        served = np.flatnonzero(stations["flags"][station] >> np.uint64(day) & np.uint64(1))
        chosen[served[np.arange(len(served)) - np.searchsorted(tile[served], tile[served]) < 3]] = True
    tile, station, metres = tile[chosen], station[chosen], metres[chosen]
    again = np.unique(tile[~left[tile]])
    print(f"straight walks over land instead: {len(tile):,} to stops within {ON_LAND_METRES / 1000:.0f} km for {len(np.unique(tile)):,} tiles; {len(again):,} tiles "
          f"({int(population[again][coarse[again]].sum()):,} residents) have a walk again")
    every = np.concatenate([tile_of[real], tile])
    seconds = np.concatenate([own["access_seconds"][real], np.ceil(metres * 1.25 / (4.8 / 3.6)).astype("<u2")])
    order = np.lexsort((seconds, every))
    own["access_station"] = np.concatenate([own["access_station"][real], station.astype(own["access_station"].dtype)])[order]
    own["access_kind"] = np.concatenate([own["access_kind"][real], np.full(len(tile), STRAIGHT_LINE, dtype=own["access_kind"].dtype)])[order]
    own["access_seconds"], real = seconds[order], np.ones(len(every), dtype=bool)
    offsets = np.concatenate([[0], np.cumsum(np.bincount(every, minlength=len(latitude)))])
offsets = np.concatenate([[0], np.cumsum(real)])[offsets]
own["access_station"], own["access_seconds"], own["access_kind"] = own["access_station"][real], own["access_seconds"][real], own["access_kind"][real]
of_germany = "least_residents" not in counts          # its large tiles have fields of their own instead of the residents, as in pack_germany.py; package_germany.py asks for them
station_count = len(read_footpaths(f"{plain}/station_footpaths.bin")["footpath_offsets"]) - 1
extra = {name: np.concatenate([part[name] for part in parts]) for name in ("snap_metres", "flags")} if of_germany else {}
assert len(own["h3"]) == counts["coarse"] + counts["fine"] == len(population)
summary = {"counts": counts, **({"least_residents": counts["least_residents"]} if "least_residents" in counts else {}), "groups": {}}
cut = json.load(open(f"{tiles_folder}/parts.json")) if os.path.exists(f"{tiles_folder}/parts.json") else {}          # as in the version before (unpack_country.py)
for name, start, count in (("coarse", 0, counts["coarse"]), ("split", counts["coarse"], counts["fine"])):
    group = {"tiles": count, "access_entries": 0, "parts": []}
    cuts = cut[name] if name in cut else [min(TILES_PER_PART, count - low) for low in range(0, count, TILES_PER_PART)]
    assert sum(cuts) == count
    for low, high in zip(start + np.r_[0, np.cumsum(cuts)[:-1]].astype(int), start + np.cumsum(cuts).astype(int)) if count else ():
        low, high = int(low), int(high)
        entries = slice(offsets[low], offsets[high])
        cells = own["h3"][low:high]
        file = f"{name}-{len(group['parts']):03d}.bin"
        size = write_container(f"{output}/{file}", "tiles", {
            "h3_low": (cells & np.uint64(0xFFFFFFFF)).astype("<u4"), "h3_high": (cells >> np.uint64(32)).astype("<u4"),
            "latitude_e7": own["latitude_e7"][low:high], "longitude_e7": own["longitude_e7"][low:high],
            "access_offsets": (offsets[low:high + 1] - offsets[low]).astype("<u4"),
            "access_stations": own["access_station"][entries].astype("<i4"), "access_seconds": own["access_seconds"][entries],
            **({"access_kinds": own["access_kind"][entries], "snap_metres": extra["snap_metres"][low:high], "flags": extra["flags"][low:high]} if of_germany and name == "coarse" else {"population": population[low:high]})},
            True, station_count=station_count if of_germany and name == "coarse" else 0)
        group["parts"].append({"file": file, "tiles": high - low, "access_entries": int(entries.stop - entries.start), "bytes": size})
        group["access_entries"] += int(entries.stop - entries.start)
    summary["groups"][name] = group
paths = read_footpaths(f"{plain}/station_footpaths.bin")
write_container(f"{output}/footpaths.bin", "footpaths", {"footpath_offsets": paths["footpath_offsets"], "footpath_targets": paths["footpath_station"].astype("<i4"),
                "footpath_seconds": paths["footpath_seconds"], **({"station_snap_metres": paths["snap_metres"]} if of_germany else {})}, True, station_count=len(paths["footpath_offsets"]) - 1)
json.dump(summary, open(f"{output}/tiles.json", "w"), indent=1)
print(json.dumps(summary, indent=1))
