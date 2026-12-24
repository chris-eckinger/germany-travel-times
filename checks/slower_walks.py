"""Why did some walks get much slower? Takes some at random and shows where today's paths break off. Reads only.

  python3 -I checks/slower_walks.py <earlier tiles folder> <new tiles folder> <walk graph folder> <stations input> <earlier paths: graph folder> [<how many>]

Much slower: more than 1.4 times and 5 minutes. <earlier paths> is a graph of the earlier version (an unpacked border strip will do; a walk outside it is passed over).
For every walk: its time on the earlier paths, and the pieces of that way that today's paths lack (no path point within 15 m), or the place where the connection is cut.
"way still there": it can be walked as before, only slower through slopes, or another end was chosen.
"""
import json
import os
import sys

import numpy as np
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import dijkstra
from scipy.spatial import cKDTree

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "prep"))
from container import read_container

earlier, new, graph, stations_path, old_graph = sys.argv[1:6]
count = int(sys.argv[6]) if len(sys.argv) > 6 else 10
stations = np.fromfile(stations_path, dtype=[("latitude", "<f8"), ("longitude", "<f8"), ("flag", "<u8")])


def walks(folder):
    tile, station, seconds, place = [], [], [], {}
    for group in ("coarse", "split"):
        for piece in json.load(open(f"{folder}/tiles.json"))["groups"][group]["parts"]:
            part = read_container(f"{folder}/{piece['file']}")[1]
            cells = part["h3_low"].astype(np.uint64) | part["h3_high"].astype(np.uint64) << np.uint64(32)
            place.update(zip(cells.tolist(), zip((part["latitude_e7"] / 1e7).tolist(), (part["longitude_e7"] / 1e7).tolist())))
            tile.append(np.repeat(cells, np.diff(part["access_offsets"].astype(np.int64)))), station.append(part["access_stations"].astype(np.int64)), seconds.append(part["access_seconds"].astype(np.int64))
    tile, station, seconds = map(np.concatenate, (tile, station, seconds))
    order = np.lexsort((station, tile))
    return tile[order], station[order], seconds[order], place


tile, station, before, place = walks(earlier)
tile_now, station_now, now, _ = walks(new)
width = np.uint64(len(stations))
cells, index = np.unique(np.r_[tile, tile_now], return_inverse=True)
key, key_now = index[:len(tile)].astype(np.uint64) * width + station.astype(np.uint64), index[len(tile):].astype(np.uint64) * width + station_now.astype(np.uint64)
at = np.minimum(np.searchsorted(key_now, key), len(key_now) - 1)
much = np.flatnonzero((key_now[at] == key) & (now[at] > 1.4 * before) & (now[at] - before > 300))
print(f"{len(much):,} of {len(key):,} walks more than 1.4 times and 5 minutes slower, at {len(np.unique(tile[much])):,} tiles")


class Paths:
    def __init__(self, folder):
        self.nodes = np.fromfile(f"{folder}/node_latitude_longitude.bin", "<i4").reshape(-1, 2) / 1e7
        self.offsets = np.fromfile(f"{folder}/edge_offsets.bin", "<u4").astype(np.int64)
        self.targets, self.lengths = (np.memmap(f"{folder}/{name}.bin", "<u4", "r") for name in ("edge_targets", "edge_centimetres"))

    def near(self, start, end):
        """The part of the network around both, as a small matrix."""
        middle, reach = (np.array(start) + end) / 2, max(0.03, np.abs(np.array(start) - end).max())
        inside = np.flatnonzero((np.abs(self.nodes[:, 0] - middle[0]) < reach) & (np.abs(self.nodes[:, 1] - middle[1]) < 1.7 * reach))
        number = np.full(len(self.nodes), -1); number[inside] = np.arange(len(inside))
        count = self.offsets[inside + 1] - self.offsets[inside]
        slots = np.repeat(self.offsets[inside] - np.r_[0, np.cumsum(count)[:-1]], count) + np.arange(count.sum())
        source, target = np.repeat(np.arange(len(inside)), count), number[np.asarray(self.targets[slots])]
        kept = target >= 0
        return self.nodes[inside], csr_matrix((np.asarray(self.lengths[slots])[kept] / 100 + 0.001, (source[kept], target[kept])), shape=(len(inside),) * 2)


flat = lambda points, latitude: np.column_stack([points[:, 0] * 111195, points[:, 1] * 111195 * np.cos(np.radians(latitude))])
paths, old_paths, shown = Paths(graph), Paths(old_graph), 0
for walk in np.random.default_rng(1).permutation(much):
    start, end = place[int(tile[walk])], (stations["latitude"][station[walk]], stations["longitude"][station[walk]])
    points, ways = old_paths.near(start, end)
    if len(points) < 100:
        continue
    metres = flat(points, start[0]); ends = flat(np.array([start, end]), start[0])
    tree = cKDTree(metres)
    starts, goals = tree.query(ends[0], 25)[1], tree.query(ends[1], 25)[1]
    if np.isfinite(dijkstra(ways, directed=False, indices=starts[0], limit=before[walk] / 3.6 * 4.8 * 1.1)[goals]).any():
        starts = starts[:1]                     # the walk began at the path nearest to the tile's middle
    away, back = dijkstra(ways, directed=False, indices=starts, return_predecessors=True)
    total = away[:, goals] + np.hypot(*(metres[starts] - ends[0]).T)[:, None] + np.hypot(*(metres[goals] - ends[1]).T)
    row, column = np.unravel_index(np.argmin(total), total.shape)
    if not np.isfinite(total[row, column]) or total[row, column] / 4.8 * 3.6 > 1.4 * before[walk]:
        continue                                # its earlier way does not lie in these paths
    way = [goals[column]]
    while way[-1] != starts[row]:
        way.append(back[row, way[-1]])
    way = np.array(way[::-1])
    today, ways_today = paths.near(start, end)
    away_today, same = cKDTree(flat(today, start[0])).query(metres[way])
    gone = away_today > 15
    # piece by piece on today's paths: at most 4.2 times as far (slopes make an edge up to 4 times as long, MOST in add_slopes.py) between two points of the way as before, else the connection is cut there
    cut = []
    if not gone.any():
        ahead = dijkstra(ways_today, directed=False, indices=same)
        pieces = ahead[np.arange(len(way) - 1), same[1:]]
        old_pieces = np.asarray(ways[way[:-1], way[1:]]).ravel()
        cut = np.flatnonzero(pieces > 4.2 * old_pieces + 30)
        along = pieces.sum() + total[row, column] - old_pieces.sum()
    shown += 1
    where = points[way][gone]
    print(f"{start[0]:.4f},{start[1]:.4f} to station {station[walk]}: {before[walk]} -> {now[at[walk]]} s, {total[row, column] / 4.8 * 3.6:.0f} s on the earlier paths; "
          + (f"{gone.sum()} of {len(way)} points of the way are gone, first at {where[0][0]:.5f},{where[0][1]:.5f}, last at {where[-1][0]:.5f},{where[-1][1]:.5f}" if gone.any()
             else "cut at " + ", ".join(f"{points[way[one]][0]:.5f},{points[way[one]][1]:.5f} ({old_pieces[one]:.0f} -> {pieces[one]:.0f} m)" for one in cut[:3]) if len(cut)
             else f"way still there, now {along / 4.8 * 3.6:.0f} s along it (slopes)"))
    if shown == count:
        break
print(f"{shown} shown")
