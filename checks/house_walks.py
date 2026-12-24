"""Do the new walks fit the houses of a tile better than the earlier ones? For walks that changed much and for a random sample.

  python3 -I checks/house_walks.py <earlier tiles> <new tiles> <graph with houses.bin> <stations input> [stops per group, 150]

From a stop the walk to EVERY house of the tile is calculated on today's paths (nearest allowed path point plus the straight piece to it), and the
median over the houses is taken. Said for each group: how far the earlier and the new walk lie from that median.
Groups: much slower / much faster (over 1.4 times and 5 minutes), and any walk of a tile with houses.
"""
import json
import os
import sys

import h3
import numpy as np
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import connected_components, dijkstra
from scipy.spatial import cKDTree

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "prep"))
from container import read_container

METRES_PER_SECOND, LARGE, LIMIT_SECONDS = 4.8 / 3.6, 1000, 7200
earlier, new, graph, stations = sys.argv[1:5]
stops_per_group = int(sys.argv[5]) if len(sys.argv) > 5 else 150
random = np.random.default_rng(1)


def walks(folder):
    cells, keys, seconds, count = [], [], [], 0
    for group in json.load(open(f"{folder}/tiles.json"))["groups"].values():
        for part in group["parts"]:
            x = read_container(f"{folder}/{part['file']}")[1]
            cell = x["h3_low"].astype(np.uint64) | x["h3_high"].astype(np.uint64) << np.uint64(32)
            cells.append(np.repeat(cell, np.diff(x["access_offsets"].astype(np.int64))))
            keys.append(x["access_stations"].astype(np.int64))
            seconds.append(x["access_seconds"].astype(np.int64))
    pairs = np.rec.fromarrays([np.concatenate(cells), np.concatenate(keys)], names="cell,stop")
    order = np.argsort(pairs, order=("cell", "stop"))
    return pairs[order], np.concatenate(seconds)[order]


(a, x), (b, y) = walks(earlier), walks(new)
_, left, right = np.intersect1d(a, b, assume_unique=True, return_indices=True)
cell, stop, x, y = a["cell"][left], a["stop"][left], x[left], y[right]

nodes = np.fromfile(f"{graph}/node_latitude_longitude.bin", "<i4").reshape(-1, 2)
offsets = np.fromfile(f"{graph}/edge_offsets.bin", "<u4").astype(np.int64)
targets = np.fromfile(f"{graph}/edge_targets.bin", "<u4").astype(np.int32)
lengths = np.fromfile(f"{graph}/edge_centimetres.bin", "<u4") / 100 + 0.001
network = csr_matrix((lengths, targets, offsets), shape=(len(nodes),) * 2)
_, piece = connected_components(network, directed=False)
allowed = (np.bincount(piece)[piece] >= LARGE) & (nodes[:, 0] != np.iinfo(np.int32).min)
starts = allowed.copy()
if os.path.exists(f"{graph}/no_tile_starts.bin"):
    starts &= np.fromfile(f"{graph}/no_tile_starts.bin", "u1") == 0
houses = np.fromfile(f"{graph}/houses.bin", "<i4").reshape(-1, 2) / 1e7
place = np.fromfile(stations, dtype=[("latitude", "<f8"), ("longitude", "<f8"), ("flag", "<u8")])
scale = np.array([111195, 111195 * np.cos(np.radians(np.median(houses[:, 0])))])
flat = nodes / 1e7 * scale
start_nodes, stop_nodes = np.flatnonzero(starts), np.flatnonzero(allowed)
house_way, house_node = cKDTree(flat[start_nodes]).query(houses * scale)
house_node = start_nodes[house_node]
stop_tree = cKDTree(flat[stop_nodes])
of_cell = {}
finest = {h3.get_resolution(h3.int_to_str(int(one))) for one in np.unique(cell[random.integers(0, len(cell), 3000)])}
wanted = set(cell.tolist())
for number, (latitude, longitude) in enumerate(houses):
    for resolution in finest:
        one = h3.str_to_int(h3.latlng_to_cell(latitude, longitude, resolution))
        if one in wanted:
            of_cell.setdefault(one, []).append(number)
has_houses = np.array([one in of_cell for one in cell.tolist()])
near = has_houses & (np.maximum(x, y) < LIMIT_SECONDS)
groups = {"much slower": (y > 1.4 * x) & (y - x > 300), "much faster": (x > 1.4 * y) & (x - y > 300), "any walk": np.ones(len(x), dtype=bool)}
for name, chosen in groups.items():
    print(f"{name}: {int(chosen.sum()):,} walks, {int((chosen & ~has_houses).sum()):,} of tiles without houses", flush=True)
    rows = np.flatnonzero(chosen & near)
    if len(rows) == 0:
        continue
    some = random.permutation(np.unique(stop[rows]))[:stops_per_group]
    old_error, new_error = [], []
    for one in some.tolist():
        way, node = stop_tree.query(np.array([place["latitude"][one], place["longitude"][one]]) * scale)
        distance = dijkstra(network, indices=stop_nodes[node], limit=2.5 * LIMIT_SECONDS * METRES_PER_SECOND)
        for row in rows[stop[rows] == one]:
            its = np.array(of_cell[int(cell[row])])
            true = np.median((distance[house_node[its]] + house_way[its] + way) / METRES_PER_SECOND)
            if np.isfinite(true):
                old_error.append(x[row] - true), new_error.append(y[row] - true)
    old_error, new_error = np.array(old_error), np.array(new_error)
    closer = np.abs(new_error) < np.abs(old_error)
    print(f"  {len(closer):,} compared at {len(some)} stops: the new walk is closer to the median house in {closer.mean():.1%}; "
          f"half are off by up to {np.median(np.abs(old_error)):.0f} s before, {np.median(np.abs(new_error)):.0f} s now; one in ten by over {np.percentile(np.abs(old_error), 90):.0f} s before, "
          f"{np.percentile(np.abs(new_error), 90):.0f} s now; on average {old_error.mean():+.0f} s before, {new_error.mean():+.0f} s now")
