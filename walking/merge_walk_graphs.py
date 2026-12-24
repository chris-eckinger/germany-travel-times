"""Puts the walking graph of a country together with the parts of its neighbours' graphs around it.

  python3 -I walking/merge_walk_graphs.py <graph folder> <graph folder of a neighbour>[,<graph folder of another>...] <margin in degrees> <output folder>

The box is the one of the neighbour's own graph widened by the margin. Both graphs come from extract_walk_graph. A node
of OpenStreetMap has the same coordinates in both extracts, so nodes at exactly the same coordinates are one node; that
is how the paths join at the border. The output has the format of extract_walk_graph.
"""
import json
import sys

import numpy as np

MISSING = np.iinfo(np.int32).max
second_folder, first_folders, margin, output_folder = sys.argv[1:5]
first_folders = first_folders.split(",")
import os
import shutil

os.makedirs(output_folder, exist_ok=True)


def read(folder, name, kind):
    return np.memmap(f"{folder}/{name}.bin", dtype=kind, mode="r")


def edges_of(folder, box):
    """Coordinates (packed into one number per node) of both ends of every edge inside the box, each edge once, and its length."""
    nodes = read(folder, "node_latitude_longitude", "<i4").reshape(-1, 2)
    offsets, targets, lengths = read(folder, "edge_offsets", "<u4"), read(folder, "edge_targets", "<u4"), read(folder, "edge_centimetres", "<u4")
    step = 4_000_000
    ends_a, ends_b, metres = [np.zeros(0, np.uint64)], [np.zeros(0, np.uint64)], [np.zeros(0, "<u4")]      # a neighbour without a common border has no path here
    inside = np.zeros(len(nodes), dtype=bool)
    for start in range(0, len(nodes), step):
        piece = np.asarray(nodes[start:start + step])
        inside[start:start + step] = (piece[:, 0] >= box[0]) & (piece[:, 0] <= box[2]) & (piece[:, 1] >= box[1]) & (piece[:, 1] <= box[3])
    chosen = np.flatnonzero(inside)
    code = np.zeros(len(nodes), dtype=np.uint64) if len(chosen) * 4 > len(nodes) else None
    coordinates = np.asarray(nodes[chosen]).astype(np.int64)
    packed = ((coordinates[:, 0] + 2**31).astype(np.uint64) << np.uint64(32)) | (coordinates[:, 1] + 2**31).astype(np.uint64)
    del code
    for start in range(0, len(chosen), step):
        numbers = chosen[start:start + step]
        first, count = np.asarray(offsets[numbers]).astype(np.int64), np.asarray(offsets[numbers + 1]).astype(np.int64) - np.asarray(offsets[numbers]).astype(np.int64)
        slots = np.repeat(first - np.r_[0, np.cumsum(count)[:-1]], count) + np.arange(count.sum())
        source, target = np.repeat(numbers, count), np.asarray(targets[slots]).astype(np.int64)
        keep = (target > source) & inside[target]
        ends_a.append(np.repeat(packed[start:start + step], count)[keep])
        ends_b.append(packed[np.searchsorted(chosen, target[keep])])
        metres.append(np.asarray(lengths[slots[keep]]))
    if not ends_a:                      # a neighbour across the sea: none of its paths lie in the box
        return np.zeros(0, dtype=np.uint64), np.zeros(0, dtype=np.uint64), np.zeros(0, dtype=lengths.dtype)
    return np.concatenate(ends_a), np.concatenate(ends_b), np.concatenate(metres)


own = read(second_folder, "node_latitude_longitude", "<i4").reshape(-1, 2)
known = own[:, 0] != MISSING
known &= (np.abs(own[:, 0].astype(np.int64)) <= 900_000_000)
widen = round(float(margin) * 1e7)
box = [int(own[known, 0].min()) - widen, int(own[known, 1].min()) - widen, int(own[known, 0].max()) + widen, int(own[known, 1].max()) + widen]
parts = [edges_of(folder, box) for folder in (second_folder, *first_folders)]
assert len(parts[0][0]), "the country itself has no paths"
print(f"box {[value / 1e7 for value in box]}: edges {len(parts[0][0]):,} of the country, {', '.join(f'{len(part[0]):,}' for part in parts[1:])} of its neighbours", flush=True)
a, b, lengths = (np.concatenate(columns) for columns in zip(*parts))
del parts
nodes, numbers = np.unique(np.concatenate([a, b]), return_inverse=True)
a, b = numbers[:len(a)].astype(np.uint64), numbers[len(a):].astype(np.uint64)
del numbers
key = (np.minimum(a, b) << np.uint64(32)) | np.maximum(a, b)
key, position = np.unique(key[a != b], return_index=True)
lengths = lengths[a != b][position]
a, b = (key >> np.uint64(32)).astype(np.int64), (key & np.uint64(0xFFFFFFFF)).astype(np.int64)
source, target, both = np.concatenate([a, b]), np.concatenate([b, a]), np.concatenate([lengths, lengths])
order = np.lexsort((target, source))
offsets = np.zeros(len(nodes) + 1, dtype=np.int64)
offsets[1:] = np.cumsum(np.bincount(source, minlength=len(nodes)))
coordinates = np.column_stack([(nodes >> np.uint64(32)).astype(np.int64) - 2**31, (nodes & np.uint64(0xFFFFFFFF)).astype(np.int64) - 2**31])
coordinates.astype("<i4").tofile(f"{output_folder}/node_latitude_longitude.bin")
offsets.astype("<u4").tofile(f"{output_folder}/edge_offsets.bin")
target[order].astype("<u4").tofile(f"{output_folder}/edge_targets.bin")
both[order].astype("<u4").tofile(f"{output_folder}/edge_centimetres.bin")
# the houses of the country itself, where the walks of its tiles start (build_walking_tables)
if os.path.exists(f"{second_folder}/houses.bin"):
    shutil.copyfile(f"{second_folder}/houses.bin", f"{output_folder}/houses.bin")
made_from = []
for folder in (second_folder, *first_folders):
    about = json.load(open(f"{folder}/graph.json"))
    made_from += [about["extract"]] if "extract" in about else about["made_from"]      # a graph put together here is itself made of several
summary = {"made_from": made_from, "nodes": len(nodes), "undirected_edges": len(key), "total_kilometres": round(lengths.sum() / 1e5)}
json.dump(summary, open(f"{output_folder}/graph.json", "w"), indent=1)
print(f"{len(nodes):,} nodes, {len(key):,} edges, {summary['total_kilometres']:,} km")
