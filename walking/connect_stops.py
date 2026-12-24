"""Joins stops on the mainland that lie far from the path network to it. Run before build_walking_tables.

  python3 -I walking/connect_stops.py <walk graph folder> <stations input> <land.geojson>[,<land.geojson>...] <output graph folder>

build_walking_tables ties a stop to a path only within 500 m, and only to a piece of the network with at least 1,000 nodes. Some stops
are farther away, because the road beside them is not open to walkers in the map (Limerick Junction and Edgeworthstown among them), and
could then never be reached on foot. Each gets a node of its own and a link to the nearest large piece, 1.25 times the straight line long,
if that is at most 2 km away and the straight line stays on land. Stops on islands fail that and stay as they are:
the option --island-component-nodes of build_walking_tables takes care of them.
"""
import json
import os
import shutil
import sys

import numpy as np
import shapely
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import connected_components

LARGE, SNAP_METRES, FARTHEST_METRES, DETOUR = 1000, 500, 2000, 1.25
graph, stations_path, land_path, output = sys.argv[1:5]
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
found = []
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
for name in ("graph.json", "coastline.json", "no_tile_starts.bin", "houses.bin", "tile_starts.bin"):
    if os.path.exists(f"{graph}/{name}"):
        shutil.copyfile(f"{graph}/{name}", f"{output}/{name}")
print(f"{len(found)} stops joined to the network by a link of their own, {sum(stations['flag'][number] & np.uint64(1) for number, _, _ in found)} of them with trains; longest {max([metres for _, _, metres in found], default=0):.0f} m in a straight line")
