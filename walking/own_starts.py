"""Says on which paths of a country's graph, joined with its neighbours' strips, no walk of a tile may begin.

  python3 -I walking/own_starts.py <own graph folder> <joined graph folder>

The neighbours' paths are there to be walked through, not to begin on: in the wilderness the path nearest to a tile's middle can lie in the next country, and the
way from it to a stop of this one was five times as long as from the nearest own path (Norway, 65.49,14.45: 3,246 seconds became 18,958). The same holds for scraps of own
paths (under LARGE nodes) that only the neighbours' paths join to the rest. Stops are not affected: some lie abroad. For the walks into the other country there is the link.
Writes no_tile_starts.bin into the joined graph, one byte per node; build_walking_tables reads it, connect_stops.py hands it on.
"""
import sys

import numpy as np
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import connected_components

LARGE = 1000                    # as in build_walking_tables


def read(folder):
    nodes = np.fromfile(f"{folder}/node_latitude_longitude.bin", "<i4").reshape(-1, 2)
    offsets, targets = np.fromfile(f"{folder}/edge_offsets.bin", "<u4").astype(np.int64), np.fromfile(f"{folder}/edge_targets.bin", "<u4").astype(np.int32)
    _, piece = connected_components(csr_matrix((np.ones(len(targets), dtype=np.int8), targets, offsets), shape=(len(nodes),) * 2), directed=False)
    return ((nodes[:, 0].astype(np.int64) + 2**31).astype(np.uint64) << np.uint64(32)) | (nodes[:, 1].astype(np.int64) + 2**31).astype(np.uint64), np.bincount(piece)[piece] >= LARGE


(own, own_large), (joined, joined_large) = read(sys.argv[1]), read(sys.argv[2])
order = np.argsort(own, kind="stable")
place = order[np.minimum(np.searchsorted(own, joined, sorter=order), len(own) - 1)]
is_own = own[place] == joined
barred = ~is_own | (joined_large & ~own_large[place])
barred.astype("u1").tofile(f"{sys.argv[2]}/no_tile_starts.bin")
print(f"{int((~is_own).sum()):,} nodes of the neighbours and {int((barred & is_own).sum()):,} of own scraps that only they join: no walk of a tile begins there")
