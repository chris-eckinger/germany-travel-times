"""Makes steep ways slower: lengthens the edges of a walking graph by their slope. Run once, right after extract_walk_graph.

  python3 -I walking/add_slopes.py <graph folder> <folder of height tiles (Copernicus GLO-30, .tif)> [<latitude,longitude> ...]

Walking times are length / 4.8 km/h everywhere, so an edge that takes longer is written as a longer one. The graph has one length per edge
for both directions, so it gets the mean of up and down by a curve fitted to 7,636 recorded walks (88,000 km on paved roads, arXiv 2303.16065), 1 on the flat:
10 % slope 1.1 times, 20 % 1.4 times, 30 % 2.0 times as long; at most MOST times. (Tobler's rule, set to 1 on the flat, adds nearly twice as much.)
The heights are those of the surface, forests and houses included, every 30 m. Houses are taken out first: every point gets the lowest height
within a square of HOUSE_METRES, then the highest of these within the same square; what is narrower than the square goes, hills stay (compared with the
official ground heights of five Bavarian centres: Munich 0.3 % longer instead of 1.3, ground 0.2 %; Füssen 5.1 instead of 7.7, ground 6.3 %). Then the
heights are smoothed over SMOOTH_METRES, and a slope below IGNORED counts as flat. Bridges and tunnels (bridges_and_tunnels.bin) and edges without a height stay as they are.
The lengths as mapped are kept in edge_centimetres_flat.bin; a second run starts from them. Prints the mean factor around the given points (1 km).
Needs rasterio.
"""
import glob
import os
import shutil
import sys

import numpy as np
import rasterio

HOUSE_METRES, SMOOTH_METRES, IGNORED, MOST, MISSING, NODES_AT_ONCE = 150, 90, 0.04, 4.0, -2_147_483_648, 5_000_000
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


def extreme(grid, cells, axis, which):
    """Lowest (np.minimum) or highest (np.maximum) of an odd number of cells along one axis."""
    reach = cells // 2
    widened = np.pad(grid, [(reach, reach) if place == axis else (0, 0) for place in (0, 1)], mode="edge")
    size = grid.shape[axis]
    result = np.take(widened, range(size), axis)
    for shift in range(1, cells):
        which(result, np.take(widened, range(shift, shift + size), axis), out=result)
    return result


def odd_cells(metres, cell):
    return max(1, 2 * round((metres / cell - 1) / 2) + 1)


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
    for which in (np.minimum, np.maximum):
        for axis, metres in ((0, down_metres), (1, right_metres)):
            grid = extreme(grid, odd_cells(HOUSE_METRES, metres), axis, which)
    for axis, metres in ((0, down_metres), (1, right_metres)):
        grid = averaged(grid, odd_cells(SMOOTH_METRES, metres), axis)
    row = np.clip((transform.f - nodes[inside, 0] / 1e7) / -transform.e - 0.5, 0, grid.shape[0] - 1.001)
    column = np.clip((nodes[inside, 1] / 1e7 - transform.c) / transform.a - 0.5, 0, grid.shape[1] - 1.001)
    top, left = row.astype(int), column.astype(int)
    y, x = row - top, column - left
    height[inside] = (grid[top, left] * (1 - y) + grid[top + 1, left] * y) * (1 - x) + (grid[top, left + 1] * (1 - y) + grid[top + 1, left + 1] * y) * x
print(f"{np.isnan(height).sum():,} of {len(nodes):,} nodes without a height")

raised = np.fromfile(f"{folder}/bridges_and_tunnels.bin", dtype="<i4")
first, second = raised[:-1], raised[1:]
both = (first >= 0) & (second >= 0)
key = lambda a, b: (np.minimum(a, b).astype(np.uint64) << np.uint64(32)) | np.maximum(a, b).astype(np.uint64)
bridges = np.unique(key(first[both], second[both]))
slowed = np.empty_like(lengths)
on_bridges, longer, around = 0, 0, np.zeros((len(places), 3))
# in parts: all edges of Germany at once need more than 15 GB
for start in range(0, len(nodes), NODES_AT_ONCE):
    end = min(start + NODES_AT_ONCE, len(nodes))
    here = slice(offsets[start], offsets[end])
    sources, ends, metres = np.repeat(np.arange(start, end, dtype=np.uint32), np.diff(offsets[start:end + 1])), targets[here], lengths[here]
    slope = np.abs(height[ends] - height[sources]) / np.maximum(metres / 100, 1)
    slope = np.where(np.isnan(slope) | (slope < IGNORED), 0, slope)
    degrees = np.degrees(np.arctan(slope))
    factor = np.minimum(np.exp(0.00218 * np.minimum(degrees, 45) ** 2 + 0.00389 * degrees) * np.cosh(0.00726 * degrees), MOST)
    keys = key(sources, ends)
    on_a_bridge = bridges[np.minimum(np.searchsorted(bridges, keys), len(bridges) - 1)] == keys if len(bridges) else np.zeros(len(keys), bool)
    factor[on_a_bridge] = 1
    slowed[here] = np.round(metres * factor)
    on_bridges, longer = on_bridges + on_a_bridge.sum(), longer + (factor > 1.05).sum()
    for number, (latitude, longitude) in enumerate(places):
        near = (np.abs(nodes[sources, 0] / 1e7 - latitude) < 0.009) & (np.abs(nodes[sources, 1] / 1e7 - longitude) < 0.013)
        around[number] += near.sum(), (metres[near] * factor[near]).sum(), metres[near].sum(dtype=np.float64)
slowed.astype("<u4").tofile(f"{folder}/edge_centimetres.bin")
print(f"{on_bridges / len(lengths):.2%} of the edges on bridges or in tunnels; {longer / len(lengths):.1%} more than 5 % longer; all ways together {slowed.sum(dtype=np.float64) / lengths.sum(dtype=np.float64):.3f} times as long")
for (latitude, longitude), (edges, after, before) in zip(places, around):
    print(f"around {latitude},{longitude}: {int(edges):,} edges, {after / max(before, 1):.3f} times as long")
