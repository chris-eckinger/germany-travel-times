import sys, numpy as np
from scipy.spatial import cKDTree
work = sys.argv[1]
coordinates = np.fromfile(f"{work}/station_coordinates.bin", dtype=np.float64).reshape(-1, 2)
latitude, longitude = coordinates[:, 0], coordinates[:, 1]
# local metric projection, good enough for distances of a few hundred metres
x_metres = longitude * 111320.0 * np.cos(np.radians(latitude))
y_metres = latitude * 110574.0
points = np.column_stack([x_metres, y_metres]).astype(np.float64)
np.column_stack([x_metres, y_metres]).astype(np.float32).tofile(f"{work}/station_xy.bin")
STRAIGHT_LINE_LIMIT = 400.0      # about 500 m on real streets
DETOUR_FACTOR, WALK_SPEED = 1.25, 4.8 / 3.6
tree = cKDTree(points)
pairs = tree.query_pairs(STRAIGHT_LINE_LIMIT, output_type="ndarray")
distance = np.hypot(*(points[pairs[:, 0]] - points[pairs[:, 1]]).T)
walk_seconds = np.ceil(distance * DETOUR_FACTOR / WALK_SPEED).astype(np.int32)
source = np.concatenate([pairs[:, 0], pairs[:, 1]]); target = np.concatenate([pairs[:, 1], pairs[:, 0]])
seconds = np.concatenate([walk_seconds, walk_seconds])
order = np.argsort(source, kind="stable")
source, target, seconds = source[order], target[order], seconds[order]
offsets = np.zeros(len(points) + 1, dtype=np.int32)
np.add.at(offsets, source + 1, 1); offsets = np.cumsum(offsets).astype(np.int32)
offsets.tofile(f"{work}/footpath_offsets.bin"); target.astype(np.int32).tofile(f"{work}/footpath_targets.bin"); seconds.astype(np.int32).tofile(f"{work}/footpath_seconds.bin")
degree = np.diff(offsets)
print("stations", len(points), "footpath pairs", len(pairs), "mean neighbours", round(float(degree.mean()), 2), "max", int(degree.max()), "share with none", round(float((degree == 0).mean()), 3))
