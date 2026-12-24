"""Puts the walking graph of a country together with the parts of its neighbours' graphs around it.

  python3 -I walking/merge_walk_graphs.py <graph folder> <graph folder of a neighbour>[,<graph folder of another>...] <margin in degrees> <output folder>

The box is the one of the neighbour's own graph widened by the margin. Both graphs come from extract_walk_graph. A node
of OpenStreetMap has the same coordinates in both extracts, so nodes at exactly the same coordinates are one node; that
is how the paths join at the border. The output has the format of extract_walk_graph.
"""
import json
import sys

import numpy as np

MISSING, STEP = np.iinfo(np.int32).max, 4_000_000
second_folder, first_folders, margin, output_folder = sys.argv[1:5]
first_folders = first_folders.split(",")
import os
import shutil

os.makedirs(output_folder, exist_ok=True)


def read(folder, name, kind):
    return np.memmap(f"{folder}/{name}.bin", dtype=kind, mode="r")


def kept_edges(folder, box):
    """The edges inside the box, each once, piece by piece: node numbers of both ends, length."""
    nodes = read(folder, "node_latitude_longitude", "<i4").reshape(-1, 2)
    offsets, targets, lengths = read(folder, "edge_offsets", "<u4"), read(folder, "edge_targets", "<u4"), read(folder, "edge_centimetres", "<u4")
    inside = np.zeros(len(nodes), dtype=bool)
    for start in range(0, len(nodes), STEP):
        piece = np.asarray(nodes[start:start + STEP])
        inside[start:start + STEP] = (piece[:, 0] >= box[0]) & (piece[:, 0] <= box[2]) & (piece[:, 1] >= box[1]) & (piece[:, 1] <= box[3])
    for start in range(0, len(nodes), STEP):
        bounds = np.asarray(offsets[start:start + STEP + 1]).astype(np.int64)
        source = np.repeat(np.arange(start, start + len(bounds) - 1, dtype=np.uint32), np.diff(bounds))
        target = np.asarray(targets[bounds[0]:bounds[-1]])
        keep = (target > source) & inside[source] & inside[target]
        yield source[keep], target[keep], np.asarray(lengths[bounds[0]:bounds[-1]])[keep]


def packed(folder, numbers):
    """Coordinates of nodes, packed into one number per node."""
    coordinates = np.asarray(read(folder, "node_latitude_longitude", "<i4").reshape(-1, 2)[numbers]).astype(np.int64) + 2**31
    return (coordinates[:, 0].astype(np.uint64) << np.uint64(32)) | coordinates[:, 1].astype(np.uint64)


own = read(second_folder, "node_latitude_longitude", "<i4").reshape(-1, 2)
known = own[:, 0] != MISSING
known &= (np.abs(own[:, 0].astype(np.int64)) <= 900_000_000)
widen = round(float(margin) * 1e7)
box = [int(own[known, 0].min()) - widen, int(own[known, 1].min()) - widen, int(own[known, 0].max()) + widen, int(own[known, 1].max()) + widen]
folders = (second_folder, *first_folders)
# first look: which nodes have an edge inside the box, and how many edges there are. Everything in pieces and small types: Germany with its neighbours has 100 million edges
used, counts = [], []
for folder in folders:
    has_edge, count = np.zeros(len(read(folder, "node_latitude_longitude", "<i4")) // 2, dtype=bool), 0
    for source, target, metres in kept_edges(folder, box):
        has_edge[source] = has_edge[target] = True
        count += len(source)
    used.append(np.flatnonzero(has_edge).astype(np.uint32))
    counts.append(count)
assert counts[0], "the country itself has no paths"
print(f"box {[value / 1e7 for value in box]}: edges {counts[0]:,} of the country, {', '.join(f'{count:,}' for count in counts[1:])} of its neighbours", flush=True)
nodes = np.unique(np.concatenate([np.unique(packed(folder, numbers)) for folder, numbers in zip(folders, used)]))
key, lengths, filled = np.empty(sum(counts), dtype=np.uint64), np.empty(sum(counts), dtype=np.uint32), 0
for folder, numbers in zip(folders, used):
    number_here = np.zeros(len(read(folder, "node_latitude_longitude", "<i4")) // 2, dtype=np.uint32)
    for start in range(0, len(numbers), STEP):
        number_here[numbers[start:start + STEP]] = np.searchsorted(nodes, packed(folder, numbers[start:start + STEP]))
    for source, target, metres in kept_edges(folder, box):
        a, b = number_here[source], number_here[target]
        apart = a != b
        a, b = a[apart], b[apart]
        key[filled:filled + len(a)] = (np.minimum(a, b).astype(np.uint64) << np.uint64(32)) | np.maximum(a, b)
        lengths[filled:filled + len(a)] = metres[apart]
        filled += len(a)
del used, number_here
key, lengths = key[:filled], lengths[:filled]
order = np.argsort(key, kind="stable")          # of an edge that several graphs have, the country's own one comes first and stays
key, lengths = key[order], lengths[order]
del order
first = np.r_[True, key[1:] != key[:-1]]
key, lengths = key[first], lengths[first]
del first
a, b = (key >> np.uint64(32)).astype(np.uint32), (key & np.uint64(0xFFFFFFFF)).astype(np.uint32)
del key
# every edge in both directions, sorted by source and target: at each node first the targets with smaller numbers (edges where it is b), then those with larger ones
smaller, larger = np.bincount(b, minlength=len(nodes)), np.bincount(a, minlength=len(nodes))
offsets = np.r_[0, np.cumsum(smaller + larger)]
smaller_before, larger_before = np.r_[0, np.cumsum(smaller)], np.r_[0, np.cumsum(larger)]
del smaller, larger
by_b = np.argsort(b, kind="stable").astype(np.uint32)
targets_file, lengths_file = (np.memmap(f"{output_folder}/{name}.bin", dtype="<u4", mode="w+", shape=(2 * len(a),)) for name in ("edge_targets", "edge_centimetres"))
for start in range(0, len(a), STEP):
    here = np.arange(start, min(start + STEP, len(a)))
    slots = here + smaller_before[a[here].astype(np.int64) + 1]
    targets_file[slots], lengths_file[slots] = b[here], lengths[here]
    edges = by_b[here]
    slots = here + larger_before[b[edges]]
    targets_file[slots], lengths_file[slots] = a[edges], lengths[edges]
targets_file.flush(), lengths_file.flush()
del by_b, targets_file, lengths_file, smaller_before, larger_before
offsets.astype("<u4").tofile(f"{output_folder}/edge_offsets.bin")
np.column_stack([((nodes >> np.uint64(32)).astype(np.int64) - 2**31).astype("<i4"), ((nodes & np.uint64(0xFFFFFFFF)).astype(np.int64) - 2**31).astype("<i4")]).tofile(f"{output_folder}/node_latitude_longitude.bin")
# the houses of the country itself, where the walks of its tiles start (build_walking_tables)
if os.path.exists(f"{second_folder}/houses.bin"):
    shutil.copyfile(f"{second_folder}/houses.bin", f"{output_folder}/houses.bin")
made_from = []
for folder in (second_folder, *first_folders):
    about = json.load(open(f"{folder}/graph.json"))
    made_from += [about["extract"]] if "extract" in about else about["made_from"]      # a graph put together here is itself made of several
summary = {"made_from": made_from, "nodes": len(nodes), "undirected_edges": len(a), "total_kilometres": round(int(lengths.sum(dtype=np.int64)) / 1e5)}
json.dump(summary, open(f"{output_folder}/graph.json", "w"), indent=1)
print(f"{len(nodes):,} nodes, {len(a):,} edges, {summary['total_kilometres']:,} km")
