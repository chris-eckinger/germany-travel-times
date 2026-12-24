"""Leaves out of a neighbour's border strip what lies inside the own country, where only its own paths count.

  python3 -I walking/only_beyond_border.py <own land.geojson> <strip graph folder> ...

Extracts of the map reach a little over the border, and two countries' files are seldom from the same hour: an older edition of a path beside today's
is a dead end, and a tile whose middle lies nearest to it got a walk around half the town (Luxembourg, 49.6505,5.9356: 20 minutes became 36).
Edges with both ends inside go, their nodes lose their coordinates' use (no edge leads there, so nothing is joined to them). Changes the folders in place.
"""
import json
import sys

import numpy as np
import shapely

land = shapely.make_valid(shapely.from_geojson(json.dumps(json.load(open(sys.argv[1]))["geometry"])))
shapely.prepare(land)
for folder in sys.argv[2:]:
    nodes = np.fromfile(f"{folder}/node_latitude_longitude.bin", "<i4").reshape(-1, 2)
    offsets = np.fromfile(f"{folder}/edge_offsets.bin", "<u4").astype(np.int64)
    targets, lengths = np.fromfile(f"{folder}/edge_targets.bin", "<u4"), np.fromfile(f"{folder}/edge_centimetres.bin", "<u4")
    inside = shapely.contains_xy(land, nodes[:, 1] / 1e7, nodes[:, 0] / 1e7)
    source = np.repeat(np.arange(len(nodes)), np.diff(offsets))
    kept = ~(inside[source] & inside[targets])
    np.r_[0, np.cumsum(np.bincount(source[kept], minlength=len(nodes)))].astype("<u4").tofile(f"{folder}/edge_offsets.bin")
    targets[kept].tofile(f"{folder}/edge_targets.bin"), lengths[kept].tofile(f"{folder}/edge_centimetres.bin")
    print(f"{folder}: {int((~kept).sum()) // 2:,} of {len(kept) // 2:,} edges lie inside the own country and are left out")
