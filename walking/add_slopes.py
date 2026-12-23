"""Makes steep ways slower: lengthens the edges of a walking graph by their slope. Run once, right after extract_walk_graph.

  python3 -I walking/add_slopes.py <graph folder> <folder of height tiles (Copernicus GLO-30, .tif)> [<latitude,longitude> ...]

Walking times are length / 4.8 km/h everywhere, so an edge that takes longer is written as a longer one. The graph has one length per edge
for both directions, so it gets the mean of up and down by Tobler's rule (speed falls with exp(-3.5 x |slope + 0.05|)), set to 1 on the flat:
10 % slope 1.2 times, 20 % 1.7 times, 30 % 2.4 times as long; at most MOST times.
The heights are those of the surface, forests and houses included, every 30 m. They are smoothed over SMOOTH_METRES, and a slope below
IGNORED counts as flat. Bridges and tunnels (bridges_and_tunnels.bin) and edges without a height stay as they are.
The lengths as mapped are kept in edge_centimetres_flat.bin; a second run starts from them. Prints the mean factor around the given points (1 km).
Needs rasterio.
"""
import glob
import os
import shutil
import sys

import numpy as np
import rasterio

SMOOTH_METRES, IGNORED, MOST, MISSING = 90, 0.04, 4.0, -2_147_483_648
folder, heights_folder = sys.argv[1:3]
places = [tuple(map(float, text.split(","))) for text in sys.argv[3:]]
flat_path = f"{folder}/edge_centimetres_flat.bin"
if not os.path.exists(flat_path):
    shutil.copy(f"{folder}/edge_centimetres.bin", flat_path)
nodes = np.fromfile(f"{folder}/node_latitude_longitude.bin", dtype="<i4").reshape(-1, 2)
offsets = np.fromfile(f"{folder}/edge_offsets.bin", dtype="<u4").astype(np.int64)
targets = np.fromfile(f"{folder}/edge_targets.bin", dtype="<u4")
lengths = np.fromfile(flat_path, dtype="<u4")


def averaged(grid, cells, axis):
    """Mean over an odd number of cells along one axis."""
    reach = cells // 2
    widened = np.pad(grid, [(reach + 1, reach) if place == axis else (0, 0) for place in (0, 1)], mode="edge").cumsum(axis=axis, dtype=np.float64)
    size = widened.shape[axis]
    return ((np.take(widened, range(cells, size), axis) - np.take(widened, range(0, size - cells), axis)) / cells).astype(np.float32)


height = np.full(len(nodes), np.nan, dtype=np.float32)
for path in sorted(glob.glob(f"{heights_folder}/*.tif")):
    with rasterio.open(path) as tile:
        box, transform = tile.bounds, tile.transform
        inside = np.flatnonzero((nodes[:, 0] != MISSING) & (nodes[:, 0] >= box.bottom * 1e7) & (nodes[:, 0] < box.top * 1e7) & (nodes[:, 1] >= box.left * 1e7) & (nodes[:, 1] < box.right * 1e7))
        if not len(inside):
            continue
        grid = tile.read(1)
    down_metres = -transform.e * 111_195
    right_metres = transform.a * 111_195 * np.cos(np.radians((box.top + box.bottom) / 2))
    for axis, metres in ((0, down_metres), (1, right_metres)):
        grid = averaged(grid, max(1, 2 * round((SMOOTH_METRES / metres - 1) / 2) + 1), axis)
    row = np.clip((transform.f - nodes[inside, 0] / 1e7) / -transform.e - 0.5, 0, grid.shape[0] - 1.001)
    column = np.clip((nodes[inside, 1] / 1e7 - transform.c) / transform.a - 0.5, 0, grid.shape[1] - 1.001)
    top, left = row.astype(int), column.astype(int)
    y, x = row - top, column - left
    height[inside] = (grid[top, left] * (1 - y) + grid[top + 1, left] * y) * (1 - x) + (grid[top, left + 1] * (1 - y) + grid[top + 1, left + 1] * y) * x
print(f"{np.isnan(height).sum():,} of {len(nodes):,} nodes without a height")

sources = np.repeat(np.arange(len(nodes), dtype=np.uint32), np.diff(offsets))
slope = np.abs(height[targets] - height[sources]) / np.maximum(lengths / 100, 1)
slope = np.where(np.isnan(slope) | (slope < IGNORED), 0, slope)
tobler = lambda value: np.exp(3.5 * np.abs(value + 0.05))
factor = np.minimum((tobler(slope) + tobler(-slope)) / (2 * tobler(0.0)), MOST)
factor = np.maximum(factor, 1)
raised = np.fromfile(f"{folder}/bridges_and_tunnels.bin", dtype="<i4")
first, second = raised[:-1], raised[1:]
both = (first >= 0) & (second >= 0)
key = lambda a, b: (np.minimum(a, b).astype(np.uint64) << np.uint64(32)) | np.maximum(a, b).astype(np.uint64)
on_a_bridge = np.isin(key(sources, targets), np.unique(key(first[both], second[both])))
factor[on_a_bridge] = 1
np.round(lengths * factor).astype("<u4").tofile(f"{folder}/edge_centimetres.bin")
print(f"{on_a_bridge.mean():.2%} of the edges on bridges or in tunnels; {(factor > 1.05).mean():.1%} more than 5 % longer; all ways together {(lengths * factor).sum() / lengths.sum():.3f} times as long")
for latitude, longitude in places:
    near = (np.abs(nodes[sources, 0] / 1e7 - latitude) < 0.009) & (np.abs(nodes[sources, 1] / 1e7 - longitude) < 0.013)
    print(f"around {latitude},{longitude}: {near.sum():,} edges, {(lengths[near] * factor[near]).sum() / max(lengths[near].sum(), 1):.3f} times as long")
