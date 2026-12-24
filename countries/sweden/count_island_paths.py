"""Makes the paths of small islands count, which build_walking_tables would pass over as scraps (pieces under 1,000 nodes). Run last on the graph.

  python3 -I countries/sweden/count_island_paths.py <walk graph folder> <land.geojson> <output graph folder>

Without them a tile on such an island is tied to the nearest path across the water and its landing stage is left out: people
would walk over the sea instead of taking the boat. These count: on every island (a piece of the land but the largest) that no piece of at
least 1,000 nodes reaches, its largest piece if that has 10 nodes or more, and every other with 100 or more. (--island-component-nodes of
build_walking_tables finds only islands whose stop is served.) Each gets a tail of 1,000 nodes without coordinates: that makes it large enough,
nothing is ever tied to such a node, and no way leads through it. Needs `pip install scipy shapely`.
"""
import json
import os
import shutil
import sys

import numpy as np
import shapely
import shapely.geometry
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import connected_components

LARGE, LEAST, LEAST_FURTHER, MISSING = 1000, 10, 100, -2**31      # MISSING as in walking/src/lib.rs
graph, land_path, output = sys.argv[1:4]
nodes = np.fromfile(f"{graph}/node_latitude_longitude.bin", dtype="<i4").reshape(-1, 2)
offsets, targets = np.fromfile(f"{graph}/edge_offsets.bin", dtype="<u4").astype(np.int64), np.fromfile(f"{graph}/edge_targets.bin", dtype="<u4").astype(np.int32)
count, piece = connected_components(csr_matrix((np.ones(len(targets), dtype=np.int8), targets, offsets), shape=(len(nodes), len(nodes))), directed=False)
size = np.bincount(piece)
land = shapely.get_parts(shapely.geometry.shape(json.load(open(land_path))["geometry"]))
islands = np.delete(land, np.argmax(shapely.area(land)))


def on_islands(numbers):
    """(island, position in numbers) for every node that lies on an island."""
    return shapely.STRtree(shapely.points(nodes[numbers, 1] / 1e7, nodes[numbers, 0] / 1e7)).query(islands, predicate="contains")


in_large = np.flatnonzero(size[piece] >= LARGE)
cells = (nodes[in_large, 0].astype(np.int64) // 7000) * 10**7 + nodes[in_large, 1].astype(np.int64) // 13000   # one node per 80 m is enough
in_large = in_large[np.unique(cells, return_index=True)[1]]
reached = np.zeros(len(islands), dtype=bool)
reached[on_islands(in_large)[0]] = True
first = np.full(count, -1, dtype=np.int64)
first[piece[::-1]] = np.arange(len(nodes) - 1, -1, -1)
small = np.flatnonzero((size >= LEAST) & (size < LARGE))
island, position = on_islands(first[small])
largest = {}
for number, candidate in zip(island.tolist(), small[position].tolist()):
    if not reached[number]:
        largest.setdefault(number, []).append((int(size[candidate]), candidate))
chosen = [candidate for found in largest.values() for rank, (nodes_in_it, candidate) in enumerate(sorted(found, reverse=True)) if rank == 0 or nodes_in_it >= LEAST_FURTHER]
starts, tail = first[sorted(chosen)], np.arange(LARGE)
lengths = np.fromfile(f"{graph}/edge_centimetres.bin", dtype="<u4")
before = len(nodes)
new = before + np.arange(len(starts))[:, None] * LARGE + tail                       # island by island, a chain of nodes
source = np.concatenate([np.c_[starts, new[:, :-1]].ravel(), new.ravel()])
target = np.concatenate([new.ravel(), np.c_[starts, new[:, :-1]].ravel()])
total = before + new.size
degree = np.r_[np.diff(offsets), np.zeros(new.size, dtype=np.int64)]
every_source = np.r_[np.repeat(np.arange(total), degree), source]
order = np.argsort(every_source, kind="stable")
os.makedirs(output, exist_ok=True)
np.r_[0, np.cumsum(np.bincount(every_source, minlength=total))].astype("<u4").tofile(f"{output}/edge_offsets.bin")
np.r_[targets, target][order].astype("<u4").tofile(f"{output}/edge_targets.bin")
np.r_[lengths, np.full(len(source), 100, dtype="<u4")][order].astype("<u4").tofile(f"{output}/edge_centimetres.bin")
np.concatenate([nodes, np.full((new.size, 2), MISSING, dtype="<i4")]).astype("<i4").tofile(f"{output}/node_latitude_longitude.bin")
for name in ("graph.json", "coastline.json", "no_tile_starts.bin", "houses.bin", "tile_starts.bin"):
    if os.path.exists(f"{graph}/{name}"):
        shutil.copyfile(f"{graph}/{name}", f"{output}/{name}")
print(f"{len(islands):,} islands, {int(reached.sum()):,} reached by a large piece of the network; {len(chosen):,} small pieces on {len(largest):,} further islands count as well")
