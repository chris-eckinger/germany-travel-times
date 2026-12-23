"""The paths of a large country near each of its neighbours, one small file per neighbour (Germany's whole path network is too large to pass on).

  python3 -I walking/border_strips_of_first.py <graph folder> <its land.geojson> <output folder> <neighbour>=<its land.geojson>=<its stations.bin> ...

Kept are the paths within 25 km of the neighbour's border on land and within STOP_KILOMETRES of every stop that the neighbour's own timetable has inside
this country (a ferry port, a coach stop far from the border). Format: border_strip.py; walking/unpack_country.py takes the file as its third argument.
"""
import gzip
import json
import math
import os
import sys

import numpy as np
import shapely

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, "..", "prep")]
from border_strip import CELL, COAST_METRES, KILOMETRES, points_of, points_of_ways
from container import read_container, write_container
from country_outlines import mark_countries

STOP_KILOMETRES, LIMIT_BYTES = 15, 99_000_000          # GitHub takes files up to 100 MB
folder, land, output = sys.argv[1:4]
os.makedirs(output, exist_ok=True)
nodes = np.memmap(f"{folder}/node_latitude_longitude.bin", "<i4", "r").reshape(-1, 2)
offsets, targets = np.memmap(f"{folder}/edge_offsets.bin", "<u4", "r"), np.memmap(f"{folder}/edge_targets.bin", "<u4", "r")
lengths = np.memmap(f"{folder}/edge_centimetres.bin", "<u4", "r")
key = np.empty(len(nodes), dtype="<u4")                  # the cell of every node, as row * 36,000 + column
for at in range(0, len(nodes), 5_000_000):
    piece = np.asarray(nodes[at:at + 5_000_000]).astype(np.int64)
    usable = np.abs(piece[:, 0]) <= 900_000_000
    cells = np.floor_divide(piece, round(CELL * 1e7))
    key[at:at + len(piece)] = np.where(usable, (cells[:, 0] + 4_500) * 36_000 + cells[:, 1] + 18_000, np.iinfo("<u4").max)
different = np.unique(key)
different = different[different != np.iinfo("<u4").max]
centre_latitude, centre_longitude = (different // 36_000 - 4_500.0 + 0.5) * CELL, (different.astype(np.int64) % 36_000 - 18_000 + 0.5) * CELL
coast = points_of_ways(json.load(open(f"{folder}/coastline.json")))
split = lambda values: {f"byte{index}": ((values >> (8 * index)) & 255).astype("u1") for index in range(4)}
zigzag = lambda values: ((values << 1) ^ (values >> 63)).astype(np.uint64)

for entry in sys.argv[4:]:
    name, outline, stations = entry.split("=")
    with (gzip.open(outline, "rt") if outline.endswith(".gz") else open(outline)) as handle:
        shape = json.load(handle)
    border = points_of(shape["geometry"]["coordinates"])
    box = (centre_latitude.min() - 0.3, centre_latitude.max() + 0.3, centre_longitude.min() - 0.5, centre_longitude.max() + 0.5)
    border = border[(border[:, 1] > box[0]) & (border[:, 1] < box[1]) & (border[:, 0] > box[2]) & (border[:, 0] < box[3])]
    middle = math.cos(math.radians(51))
    scaled = lambda points: shapely.points(points[:, 0] * middle, points[:, 1])
    if len(border):
        _, metres = shapely.STRtree(scaled(coast)).query_nearest(scaled(border), return_distance=True, all_matches=False)
        border = border[metres * 111195 > COAST_METRES]
    known = read_container(stations)[1]
    latitude, longitude = known["latitude_e7"] / 1e7, known["longitude_e7"] / 1e7
    inside = mark_countries(f"home={land}", latitude, longitude) == "home"
    stops = np.column_stack([longitude[inside], latitude[inside]])
    centres, half_cell = scaled(np.column_stack([centre_longitude, centre_latitude])), CELL * 111_195
    wanted = np.zeros(len(different), dtype=bool)
    for points, kilometres in ((border, KILOMETRES), (stops, STOP_KILOMETRES)):
        if len(points):
            _, metres = shapely.STRtree(scaled(points)).query_nearest(centres, return_distance=True, all_matches=False)
            wanted |= metres * 111_195 <= kilometres * 1000 + half_cell
    chosen = np.flatnonzero(np.isin(key, different[wanted]))
    if not len(chosen):
        print(f"{name}: no border and no stop inside, nothing to pack")
        continue
    places = np.asarray(nodes[chosen]).astype(np.int64)
    order = np.lexsort((places[:, 1], places[:, 0], key[chosen]))
    chosen, places = chosen[order], places[order]
    number = np.full(len(nodes), -1, dtype="<i4")
    number[chosen] = np.arange(len(chosen))
    first, count = offsets[chosen].astype(np.int64), (offsets[chosen + 1] - offsets[chosen]).astype(np.int64)
    slots = np.repeat(first - np.r_[0, np.cumsum(count)[:-1]], count) + np.arange(count.sum())
    source, target = np.repeat(np.arange(len(chosen)), count), number[targets[slots]].astype(np.int64)
    keep = target > source
    source, target, metres = source[keep], target[keep], lengths[slots[keep]]
    each = np.bincount(source, minlength=len(chosen))
    assert each.max() < 65536
    streams = {"edges_of_node": each.astype("<u2")}
    for what, values in (("latitude", zigzag(np.diff(places[:, 0], prepend=0))), ("longitude", zigzag(np.diff(places[:, 1], prepend=0))),
                         ("target", (target - source).astype(np.uint64)), ("length", np.asarray(metres).astype(np.uint64))):
        assert (values >> np.uint64(32) == 0).all()
        for part, data in split(values.astype(np.int64)).items():
            streams[f"{what}_{part}"] = data
    size = write_container(f"{output}/{name}.bin", "border-strip", streams, True)
    print(f"{name}: {len(stops):,} stops inside, {len(chosen):,} nodes, {len(source):,} edges, {size:,} bytes", flush=True)
    assert size <= LIMIT_BYTES, f"{name}: larger than 99 MB"
    del number, slots, source, target, metres, streams
