"""Do the new walks fit the houses of a tile better than the earlier ones? For walks that changed much and for a random sample.

  python3 -I checks/house_walks.py <earlier tiles> <new tiles> <graph with houses.bin> <stations input> [areas, 12]

From a stop the walk to EVERY house of the tile is calculated on today's paths (nearest allowed path point plus the straight piece to it), and the
median over the houses is taken. Said for each group: how far the earlier and the new walk lie from that median.
Looked at are random areas around a tile with residents, HALF degrees to each side, so that Germany fits into the memory; walks up to LIMIT_SECONDS.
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

METRES_PER_SECOND, LARGE, LIMIT_SECONDS, HALF, STOPS = 4.8 / 3.6, 1000, 7200, 0.25, 40
earlier, new, graph, stations = sys.argv[1:5]
areas = int(sys.argv[5]) if len(sys.argv) > 5 else 12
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

all_nodes = np.memmap(f"{graph}/node_latitude_longitude.bin", "<i4", "r").reshape(-1, 2)
all_offsets = np.memmap(f"{graph}/edge_offsets.bin", "<u4", "r")
all_targets, all_lengths = np.memmap(f"{graph}/edge_targets.bin", "<u4", "r"), np.memmap(f"{graph}/edge_centimetres.bin", "<u4", "r")
all_houses = np.fromfile(f"{graph}/houses.bin", "<i4").reshape(-1, 2)
barred_path = f"{graph}/no_tile_starts.bin"
all_barred = np.fromfile(barred_path, "u1") if os.path.exists(barred_path) else np.zeros(0, "u1")
place = np.fromfile(stations, dtype=[("latitude", "<f8"), ("longitude", "<f8"), ("flag", "<u8")])
latitude, longitude = all_nodes[:, 0], all_nodes[:, 1]
finest = sorted({h3.get_resolution(h3.int_to_str(int(one))) for one in np.unique(cell[random.integers(0, len(cell), 3000)])})
slower, faster = (y > 1.4 * x) & (y - x > 300), (x > 1.4 * y) & (x - y > 300)
groups = {"much slower": slower, "much faster": faster, "any walk": np.ones(len(x), dtype=bool)}
for name, chosen in groups.items():
    print(f"{name}: {int(chosen.sum()):,} of {len(x):,} walks", flush=True)
errors = {name: ([], []) for name in groups}
# where many people live, more often; only near stops of the country itself, because its houses can come from a larger map (South Tyrol: from all of Italy)
near = cKDTree(np.column_stack([place["latitude"], place["longitude"]])[place["flag"] > 1]).query(all_houses / 1e7, distance_upper_bound=0.02)[0] < 0.02
own_houses = all_houses[near]
centres = own_houses[random.integers(0, len(own_houses), areas)] / 1e7
for north, east in centres:
    wide = HALF / np.cos(np.radians(north))
    inside = lambda values: (values[:, 0] > (north - HALF) * 1e7) & (values[:, 0] < (north + HALF) * 1e7) & (values[:, 1] > (east - wide) * 1e7) & (values[:, 1] < (east + wide) * 1e7)
    numbers = np.concatenate([start + np.flatnonzero(inside(all_nodes[start:start + 4_000_000])) for start in range(0, len(all_nodes), 4_000_000)])
    first, count = all_offsets[numbers].astype(np.int64), all_offsets[numbers + 1].astype(np.int64) - all_offsets[numbers]
    slots = np.repeat(first - np.r_[0, np.cumsum(count)[:-1]], count) + np.arange(count.sum())
    target = all_targets[slots].astype(np.int64)
    to = np.minimum(np.searchsorted(numbers, target), len(numbers) - 1)
    there = numbers[to] == target
    network = csr_matrix((all_lengths[slots][there] / 100 + 0.001, (np.repeat(np.arange(len(numbers)), count)[there], to[there])), shape=(len(numbers),) * 2)
    _, piece = connected_components(network, directed=False)
    allowed = np.bincount(piece)[piece] >= LARGE
    starts = allowed.copy()
    known = numbers < len(all_barred)          # connect_stops.py adds nodes behind the last one, those are free
    starts[known] &= all_barred[numbers[known]] == 0
    scale = np.array([111195, 111195 * np.cos(np.radians(north))])
    flat = all_nodes[numbers] / 1e7 * scale
    start_nodes, stop_nodes = np.flatnonzero(starts), np.flatnonzero(allowed)
    if not len(start_nodes):
        continue
    house_tree, stop_tree = cKDTree(flat[start_nodes]), cKDTree(flat[stop_nodes])
    middle = (np.abs(place["latitude"] - north) < HALF / 2) & (np.abs(place["longitude"] - east) < wide / 2)          # far enough from the edge of the area
    houses = all_houses[inside(all_houses)] / 1e7
    of_cell = {}
    for number, (one, other) in enumerate(houses):
        for resolution in finest:
            of_cell.setdefault(h3.str_to_int(h3.latlng_to_cell(one, other, resolution)), []).append(number)
    house_way, house_node = house_tree.query(houses * scale)
    house_node = start_nodes[house_node]
    for name, chosen in groups.items():
        rows = np.flatnonzero(chosen & middle[stop] & (np.maximum(x, y) < LIMIT_SECONDS))
        for one in random.permutation(np.unique(stop[rows]))[:STOPS].tolist():
            way, node = stop_tree.query(np.array([place["latitude"][one], place["longitude"][one]]) * scale)
            distance = dijkstra(network, indices=stop_nodes[node], limit=2.5 * LIMIT_SECONDS * METRES_PER_SECOND)
            for row in rows[stop[rows] == one]:
                its = of_cell.get(int(cell[row]))
                if its:
                    true = np.median((distance[house_node[its]] + house_way[its] + way) / METRES_PER_SECOND)
                    if np.isfinite(true):
                        errors[name][0].append(x[row] - true), errors[name][1].append(y[row] - true)
for name, (old_error, new_error) in errors.items():
    old_error, new_error = np.array(old_error), np.array(new_error)
    if len(old_error):
        closer = np.abs(new_error) < np.abs(old_error)
        print(f"{name}: {len(closer):,} compared; the new walk is closer to the median house in {closer.mean():.1%}; "
              f"half are off by up to {np.median(np.abs(old_error)):.0f} s before, {np.median(np.abs(new_error)):.0f} s now; one in ten by over {np.percentile(np.abs(old_error), 90):.0f} s before, "
              f"{np.percentile(np.abs(new_error), 90):.0f} s now; on average {old_error.mean():+.0f} s before, {new_error.mean():+.0f} s now")
