"""Walking tables of a neighbouring country, and the walks that cross the border.

  python3 -I walking/link_walking.py prepare <arguments below>     writes the inputs of two runs of build_walking_tables
  python3 -I walking/link_walking.py finish  <arguments below>     packs their results for the website

  <first stations.raw.bin> <second stations.raw.bin> <link folder> <country tiles folder> <first coarse tiles.bin>
  <first walking plain folder> <work folder> <first land.geojson> <output folder>

Between the two steps, with the joined graph of merge_walk_graphs.py:
  build_walking_tables <graph> <country tiles>/tiles.bin <work>/own_stations.bin <work>/own
  build_walking_tables <graph> <work>/joint_tiles.bin <work>/joint_stations.bin <work>/joint

Run "own": the neighbour's tiles with the neighbour's stations only. Its lists are the country's own files.
Run "joint": the stations of both countries around the border, those that are the same (link-stations.bin) once, with the
neighbour's tiles and the first country's tiles near a station of the neighbour. What the joint run finds beyond the lists
each country has by itself goes into the link: more stations for tiles, more footpaths between stations. Nothing is taken
away from a country's own lists. Station numbers in the link: as in prep/link_countries.py (below 0: the second country's).
"""
import glob
import json
import math
import os
import sys

import h3
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.join(HERE, "..", "prep"))
from container import read_container, write_container
from read_tables import read_footpaths, read_tiles_part

TILE = np.dtype([("h3", "<u8"), ("latitude", "<f8"), ("longitude", "<f8")])
STATION = np.dtype([("latitude", "<f8"), ("longitude", "<f8"), ("flag", "<u8")])
INSET_DEGREES = 0.17                # tiles of the first country take part near stations this far inside the edge of the graph (more than a longest walk)
TILE_NEAR_STATION_METRES = 10_500   # the longest walk in a list to a train station is 10 km
TILES_PER_PART = 400_000
mode, first_stations, second_stations, link_folder, tiles_folder, first_tiles, first_plain, work, first_land, output = sys.argv[1:11]
os.makedirs(work, exist_ok=True)


def stations_of(path):
    header, streams = read_container(path)
    records = np.zeros(header["station_count"], dtype=STATION)
    records["latitude"], records["longitude"] = streams["latitude_e7"] / 1e7, streams["longitude_e7"] / 1e7
    records["flag"] = streams["train_station"].astype(np.uint64) | (streams["served_days"].astype(np.uint64) << np.uint64(1))
    return records


first, second = stations_of(first_stations), stations_of(second_stations)
link = read_container(f"{link_folder}/link-stations.bin")[1]
same = np.full(len(second), -1, dtype=np.int64)
same[link["same_second"]] = link["same_first"]
# The joined graph reaches a little beyond the neighbour's own paths. A feed also names stops far away (trains to Berlin or
# Stockholm); outside the graph there are no paths, so walks there are left to the first country's own lists.
nodes = np.memmap(os.path.join(work, "..", "joint_graph", "node_latitude_longitude.bin"), dtype="<i4", mode="r").reshape(-1, 2)
SOUTH, WEST = nodes.min(axis=0) / 1e7
NORTH, EAST = nodes.max(axis=0) / 1e7


def on_graph(latitude, longitude, inset):
    return (latitude >= SOUTH + inset) & (latitude <= NORTH - inset) & (longitude >= WEST + inset) & (longitude <= EAST - inset)


around = np.flatnonzero(on_graph(first["latitude"], first["longitude"], 0))
only_second = np.flatnonzero(same < 0)
# the joint numbering: position -> code of the link files
joint_codes = np.r_[around, -only_second - 1]
matched_first = np.zeros(len(first), dtype=bool)
matched_first[link["same_first"]] = True

if mode == "prepare":
    second.tofile(f"{work}/own_stations.bin")
    joint_first = first[around].copy()
    place = np.full(len(first), -1, dtype=np.int64)
    place[around] = np.arange(len(around))
    inside = place[link["same_first"]] >= 0
    np.bitwise_or.at(joint_first["flag"], place[link["same_first"]][inside], second["flag"][link["same_second"]][inside])
    np.concatenate([joint_first, second[only_second]]).tofile(f"{work}/joint_stations.bin")
    # the first country's tiles near a station that it does not have, or that lies beyond its border
    from country_outlines import mark_countries

    abroad = around[mark_countries(f"home={first_land}", first["latitude"][around], first["longitude"][around]) != "home"]
    points = np.concatenate([np.column_stack([second["latitude"][only_second], second["longitude"][only_second]]), np.column_stack([first["latitude"][abroad], first["longitude"][abroad]])])
    points = points[on_graph(points[:, 0], points[:, 1], INSET_DEGREES)]
    tiles = np.fromfile(first_tiles, dtype=TILE)
    near = np.zeros(len(tiles), dtype=bool)
    north = TILE_NEAR_STATION_METRES / 111195
    order = np.argsort(tiles["latitude"], kind="stable")
    sorted_latitude = tiles["latitude"][order]
    for latitude, longitude in points:
        numbers = order[np.searchsorted(sorted_latitude, latitude - north):np.searchsorted(sorted_latitude, latitude + north)]
        x = (tiles["longitude"][numbers] - longitude) * math.cos(math.radians(latitude))
        near[numbers[(x * x + (tiles["latitude"][numbers] - latitude) ** 2) <= north * north]] = True
    chosen = tiles[near]
    children = sorted(int(child, 16) for cell in chosen["h3"].tolist() for child in h3.cell_to_children(h3.int_to_str(cell), 9))
    fine = np.zeros(len(children), dtype=TILE)
    for index, cell in enumerate(children):
        fine[index] = (cell, *h3.cell_to_latlng(h3.int_to_str(cell)))
    own = np.fromfile(f"{tiles_folder}/tiles.bin", dtype=TILE)
    np.concatenate([own, chosen, fine]).tofile(f"{work}/joint_tiles.bin")
    print(f"stations: {len(second):,} of the neighbour, joint {len(around) + len(only_second):,}; tiles: {len(own):,} of the neighbour, {len(chosen):,} coarse and {len(fine):,} fine ones of the first country near its stations")
    sys.exit()


def read_all(folder):
    parts = [read_tiles_part(path) for path in sorted(glob.glob(f"{folder}/tiles-*.bin"))]
    before = np.cumsum([0] + [len(part["access_station"]) for part in parts])
    offsets = np.concatenate([part["access_offsets"][:-1].astype(np.int64) + start for part, start in zip(parts, before)] + [before[-1:]])
    joined = {name: np.concatenate([part[name] for part in parts]) for name in ("h3", "latitude_e7", "longitude_e7", "access_station", "access_seconds")}
    joined["tile"] = np.repeat(np.arange(len(joined["h3"])), np.diff(offsets))
    return dict(joined, offsets=offsets)


os.makedirs(output, exist_ok=True)
os.makedirs(link_folder, exist_ok=True)
own, joint, counts = read_all(f"{work}/own"), read_all(f"{work}/joint"), json.load(open(f"{tiles_folder}/counts.json"))
population = np.fromfile(f"{tiles_folder}/population.bin", dtype="<u4")
summary = {"counts": counts, "least_residents": counts["least_residents"], "groups": {}}
for name, start, count in (("coarse", 0, counts["coarse"]), ("split", counts["coarse"], counts["fine"])):
    group = {"tiles": count, "access_entries": 0, "parts": []}
    for low in range(start, start + count, TILES_PER_PART):
        high = min(low + TILES_PER_PART, start + count)
        entries = slice(own["offsets"][low], own["offsets"][high])
        cells = own["h3"][low:high]
        file = f"{name}-{len(group['parts']):03d}.bin"
        size = write_container(f"{output}/{file}", "tiles", {
            "h3_low": (cells & np.uint64(0xFFFFFFFF)).astype("<u4"), "h3_high": (cells >> np.uint64(32)).astype("<u4"),
            "latitude_e7": own["latitude_e7"][low:high], "longitude_e7": own["longitude_e7"][low:high],
            "access_offsets": (own["offsets"][low:high + 1] - own["offsets"][low]).astype("<u4"),
            "access_stations": own["access_station"][entries].astype("<i4"), "access_seconds": own["access_seconds"][entries],
            "population": population[low:high]}, True)
        group["parts"].append({"file": file, "tiles": high - low, "access_entries": int(entries.stop - entries.start), "bytes": size})
        group["access_entries"] += int(entries.stop - entries.start)
    summary["groups"][name] = group
paths = read_footpaths(f"{work}/own/station_footpaths.bin")
write_container(f"{output}/footpaths.bin", "footpaths", {"footpath_offsets": paths["footpath_offsets"], "footpath_targets": paths["footpath_station"].astype("<i4"),
                "footpath_seconds": paths["footpath_seconds"]}, True, station_count=len(second))
json.dump(summary, open(f"{output}/tiles.json", "w"), indent=1)

canonical = np.where(same >= 0, same, -np.arange(len(second)) - 1)
pair = lambda a, b: (a.astype(np.int64) + 2**21) * 2**22 + b.astype(np.int64) + 2**21

# more stations for tiles
own_count = counts["coarse"] + counts["fine"]
codes = joint_codes[joint["access_station"]]
is_own_tile = joint["tile"] < own_count
known_own = pair(own["tile"], canonical[own["access_station"]])
more = is_own_tile & ~np.isin(pair(joint["tile"], codes), known_own)
# For the first country's tiles only stations it does not have, or beyond its border, are news: its own lists stand.
from country_outlines import mark_countries

at_home = mark_countries(f"home={first_land}", first["latitude"], first["longitude"]) == "home"
beyond = np.where(joint_codes >= 0, ~at_home[np.maximum(joint_codes, 0)], True)
known_first = read_all(first_plain)
first_tile_number = np.searchsorted(known_first["h3"], joint["h3"])
first_tile_number[first_tile_number == len(known_first["h3"])] = 0
is_coarse_first = known_first["h3"][first_tile_number] == joint["h3"]
listed = pair(known_first["tile"], known_first["access_station"])
# a fine tile's own list is not looked up: a station named twice does no harm, the shorter walk counts
news = ~is_own_tile & beyond[joint["access_station"]] & ~(is_coarse_first[joint["tile"]] & (codes >= 0) & np.isin(pair(first_tile_number[joint["tile"]], codes), listed))
chosen = np.flatnonzero(more | news)
cells = joint["h3"][joint["tile"][chosen]]
order = np.lexsort((np.arange(len(chosen)), cells))
chosen, cells = chosen[order], cells[order]
tiles, tile_starts = np.unique(cells, return_index=True)
write_container(f"{link_folder}/link-tiles.bin", "link-tiles", {
    "h3_low": (tiles & np.uint64(0xFFFFFFFF)).astype("<u4"), "h3_high": (tiles >> np.uint64(32)).astype("<u4"),
    "access_offsets": np.r_[tile_starts, len(chosen)].astype("<u4"), "access_stations": codes[chosen].astype("<i4"), "access_seconds": joint["access_seconds"][chosen]}, True)

# more footpaths
joint_paths, first_paths = read_footpaths(f"{work}/joint/station_footpaths.bin"), read_footpaths(f"{first_plain}/station_footpaths.bin")
ends = lambda table: (np.repeat(np.arange(len(table["footpath_offsets"]) - 1), np.diff(table["footpath_offsets"].astype(np.int64))), table["footpath_station"].astype(np.int64))
source, target = (joint_codes[side] for side in ends(joint_paths))
own_source, own_target = (canonical[side] for side in ends(paths))
first_source, first_target = ends(first_paths)
both_home = (source >= 0) & (target >= 0) & at_home[np.maximum(source, 0)] & at_home[np.maximum(target, 0)]
new = ~both_home & ~np.isin(pair(source, target), np.r_[pair(own_source, own_target), pair(first_source, first_target)])
write_container(f"{link_folder}/link-footpaths.bin", "link-footpaths", {
    "source": source[new].astype("<i4"), "target": target[new].astype("<i4"), "seconds": joint_paths["footpath_seconds"][new]}, True)
print(json.dumps(summary, indent=1))
print(f"link: {int(more.sum()):,} more stations for the neighbour's tiles, {int(news.sum()):,} for the first country's; {len(tiles):,} tiles in all; {int(new.sum()):,} more footpaths (directed)")
