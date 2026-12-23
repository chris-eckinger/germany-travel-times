"""Joins stops on the mainland that lie far from the path network to it. Run before build_walking_tables.

  python3 -I walking/connect_stops.py <walk graph folder> <stations input> <land.geojson>[,<land.geojson>...] <output graph folder> [<openstreetmap.osm.pbf> <finished folder>]

build_walking_tables ties a stop to a path only within 500 m, and only to a piece of the network with at least 1,000 nodes. Some stops
are farther away, because the road beside them is not open to walkers in the map (Limerick Junction and Edgeworthstown among them), and
could then never be reached on foot. Each gets a node of its own and a link to the nearest large piece, 1.25 times the straight line long,
if that is at most 2 km away and the straight line stays on land. Stops on islands fail that and stay as they are:
the option --island-component-nodes of build_walking_tables takes care of them.

An outline counts lakes and rivers as land. With the map file, a link may lead over at most WET_METRES of water (natural=water): the nearest place on the
network that allows it is taken. Without one, a stop where only ships call stays as it is: Kungshättan had a link of 1.2 km across Mälaren. A stop of a bus or
train keeps its link, because its road gets there somehow (E12 in the north of Sweden, a main road without a footpath in the map).
<finished folder>: stations.bin, service-day-*.bin and trip-facts-*.tsv.gz of the same stations; they say where only ships call (route_type_basic 4).
"""
import json
import os
import shutil
import sys

import numpy as np
import shapely
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import connected_components

LARGE, SNAP_METRES, FARTHEST_METRES, DETOUR, WET_METRES = 1000, 500, 2000, 1.25, 25
graph, stations_path, land_path, output = sys.argv[1:5]
map_file, built = sys.argv[5:7] if len(sys.argv) > 6 else (None, None)
nodes = np.fromfile(f"{graph}/node_latitude_longitude.bin", "<i4").reshape(-1, 2)
offsets, targets, lengths = (np.fromfile(f"{graph}/{name}.bin", "<u4") for name in ("edge_offsets", "edge_targets", "edge_centimetres"))
stations = np.fromfile(stations_path, dtype=[("latitude", "<f8"), ("longitude", "<f8"), ("flag", "<u8")])
_, piece = connected_components(csr_matrix((np.ones(len(targets), np.int8), targets.astype(np.int64), offsets.astype(np.int64)), shape=(len(nodes),) * 2), directed=False)
large = np.flatnonzero((np.bincount(piece)[piece] >= LARGE) & (np.abs(nodes[:, 0].astype(np.int64)) <= 900_000_000))
# sorted by rows of the farthest distance and by longitude within a row, so that a stop looks at a few nodes only
ROW = int(np.ceil(FARTHEST_METRES * 1.01 / 111195 * 1e7))
place = (nodes[large, 0].astype(np.int64) // ROW << 33) + nodes[large, 1] + (1 << 32)
order = np.argsort(place, kind="stable")
large, place = large[order], place[order]
lands = [shapely.from_geojson(json.dumps(json.load(open(path))["geometry"])) for path in land_path.split(",")]
for land in lands:
    shapely.prepare(land)
found, others = [], {}
for number, (latitude, longitude, _) in enumerate(stations.tolist()):
    row, margin = int(latitude * 1e7 // ROW), FARTHEST_METRES * 1.02 / 111195 / np.cos(np.radians(latitude)) * 1e7
    ranges = np.searchsorted(place, [(each << 33) + (1 << 32) + int(longitude * 1e7 + side * margin) for each in (row - 1, row, row + 1) for side in (-1, 1)])
    near = np.concatenate([large[low:high] for low, high in ranges.reshape(3, 2)])
    if not len(near):
        continue
    metres = np.hypot(nodes[near, 0] / 1e7 - latitude, (nodes[near, 1] / 1e7 - longitude) * np.cos(np.radians(latitude))) * 111195
    best = int(np.argmin(metres))
    if not SNAP_METRES * 0.99 < metres[best] <= FARTHEST_METRES:
        continue
    line = shapely.LineString([(longitude, latitude), (nodes[near[best], 1] / 1e7, nodes[near[best], 0] / 1e7)])
    if any(land.contains(line) for land in lands):
        found.append((number, int(near[best]), metres[best]))
        within = np.flatnonzero(metres <= FARTHEST_METRES)
        others[number] = near[within[np.argsort(metres[within])]]
if map_file and found:
    import gzip

    import osmium
    sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "prep"))
    from container import read_container
    ship, by_land = np.zeros(len(stations), dtype=bool), np.zeros(len(stations), dtype=bool)
    assert len(read_container(f"{built}/stations.bin")[1]["latitude_e7"]) == len(stations), f"{built} has other stations"
    for kind in ("weekday", "friday", "saturday", "sunday"):
        day = read_container(f"{built}/service-day-{kind}.bin")[1]
        with gzip.open(f"{built}/trip-facts-{kind}.tsv.gz", "rt", encoding="utf-8") as handle:
            column = handle.readline().rstrip("\n").split("\t").index("route_type_basic")
            sails = np.array([row.rstrip("\n").split("\t")[column] == "4" for row in handle])
        hops = np.repeat(sails, day["trip_hops"].astype(np.int64))
        for mark, trips, rides in ((ship, sails, hops), (by_land, ~sails, ~hops)):
            mark[day["trip_first_station"][trips]] = mark[day["hop_arrival_station"][rides]] = True
    boxes = shapely.STRtree([shapely.box(longitude - reach / np.cos(np.radians(latitude)), latitude - reach, longitude + reach / np.cos(np.radians(latitude)), latitude + reach)
                             for reach in [FARTHEST_METRES / 111195] for latitude, longitude in ((stations["latitude"][number], stations["longitude"][number]) for number, _, _ in found)])
    water, factory = [[] for _ in found], osmium.geom.WKBFactory()
    for area in osmium.FileProcessor(map_file).with_areas(osmium.filter.TagFilter(("natural", "water"))).with_filter(osmium.filter.EntityFilter(osmium.osm.AREA)).with_filter(osmium.filter.TagFilter(("natural", "water"))):
        try:
            shape = shapely.make_valid(shapely.from_wkb(factory.create_multipolygon(area)))
        except RuntimeError:                         # a broken outline in the map
            continue
        for at in boxes.query(shape).tolist():          # only the piece around the stop: a lake like Saimaa has a very long shore
            water[at].append(shapely.clip_by_rect(shape, *boxes.geometries[at].bounds))
    kept, over_water = [], 0
    for at_stop, (number, node, metres) in enumerate(found):
        latitude, longitude = stations["latitude"][number], stations["longitude"][number]
        ends = np.c_[nodes[others[number], 1], nodes[others[number], 0]] / 1e7
        lines = shapely.linestrings(np.stack([np.broadcast_to([longitude, latitude], ends.shape), ends], axis=1))
        straight = np.hypot((ends[:, 0] - longitude) * np.cos(np.radians(latitude)), ends[:, 1] - latitude) * 111195
        nearby = shapely.union_all(shapely.make_valid(water[at_stop]))
        shapely.prepare(nearby)
        dry = shapely.length(shapely.intersection(lines, nearby)) <= shapely.length(lines) * WET_METRES / np.maximum(straight, 1)
        place_of = next((at for at in np.flatnonzero(dry).tolist() if any(land.contains(lines[at]) for land in lands)), None)
        if place_of is not None:
            kept.append((number, int(others[number][place_of]), straight[place_of]))
        elif by_land[number] or not ship[number]:
            kept.append((number, node, metres))
            over_water += 1
    before = {number: node for number, node, _ in found}
    print(f"water: {len(found) - len(kept)} ship stops without a link over dry land stay as they are, {over_water} other stops keep theirs over water, {sum(before[number] != node for number, node, _ in kept)} get one to another place")
    found = kept
elif found:
    print("no map file and finished folder: lakes and rivers under the links are not looked for")
# the new nodes go to the end; every link is stored from both ends
new = np.array([[round(stations["latitude"][number] * 1e7), round(stations["longitude"][number] * 1e7)] for number, _, _ in found], dtype="<i4").reshape(-1, 2)
ends, centimetres = np.array([node for _, node, _ in found], dtype=np.int64), np.array([round(metres * 100 * DETOUR) for _, _, metres in found], dtype="<u4")
order = np.argsort(ends, kind="stable")
own = len(nodes) + np.arange(len(found))
places = offsets[ends[order] + 1].astype(np.int64)
degree = np.diff(offsets.astype(np.int64)) + np.bincount(ends, minlength=len(nodes))
os.makedirs(output, exist_ok=True)
np.concatenate([nodes, new]).astype("<i4").tofile(f"{output}/node_latitude_longitude.bin")
np.concatenate([np.insert(targets, places, own[order].astype("<u4")), ends.astype("<u4")]).astype("<u4").tofile(f"{output}/edge_targets.bin")
np.concatenate([np.insert(lengths, places, centimetres[order]), centimetres]).astype("<u4").tofile(f"{output}/edge_centimetres.bin")
np.concatenate([[0], np.cumsum(np.concatenate([degree, np.ones(len(found), dtype=np.int64)]))]).astype("<u4").tofile(f"{output}/edge_offsets.bin")
for name in ("graph.json", "coastline.json"):
    if os.path.exists(f"{graph}/{name}"):
        shutil.copyfile(f"{graph}/{name}", f"{output}/{name}")
print(f"{len(found)} stops joined to the network by a link of their own, {sum(stations['flag'][number] & np.uint64(1) for number, _, _ in found)} of them with trains; longest {max([metres for _, _, metres in found], default=0):.0f} m in a straight line")
