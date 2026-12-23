"""Finds walks that were added to packed tiles although the packing had taken this tile's walks out because they lead over the sea.

  python3 -I walking/check_sea_walks.py <tiles folder> <stations.bin> <earlier tiles folder> <earlier stations.bin> [<land.geojson or .gz> [<walk graph folder>]]

pack_own_tables.py takes every path walk from a tile that is joined to its path across the sea, and gives it exact straight lines instead
(a quarter longer, 4.8 km/h), or nothing. So a walk of another length is suspicious at a tile
whose earlier list is empty or holds nothing but such lines (the second is often only a piece of path without a stop). With the outline and the path map (border_strip.py unpack, where the strip holds the whole country) it is decided:
the walk is real when tile and stop lie at the same connected piece of path. Walks and stations are compared by place, not by number.
With the path map every tile that is joined to its path across the sea is looked at too: without it nothing is found where the earlier version was packed
without the rule (Germany). A tile that the earlier version did not have is not looked at. A neighbouring country counts as sea, if the outline ends there.
An outline with holes for lakes makes every lake a sea. The path map must hold the whole country: beyond a mere border strip every tile looks cut off.
Exit status 1 when something is found.
"""
import glob
import gzip
import json
import os
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.join(HERE, "..", "prep"))
from container import read_container

METRES_PER_SECOND, LONGER, ENOUGH_NODES, ISLAND_NODES = 4.8 / 3.6, 1.25, 1000, 10       # as in build_walking_tables: smaller pieces of path do not count
tiles, stations, earlier_tiles, earlier_stations = sys.argv[1:5]


def read(folder, stations_path):
    places = read_container(stations_path)[1]
    parts = [read_container(path)[1] for path in sorted(glob.glob(f"{folder}/coarse-*.bin")) + sorted(glob.glob(f"{folder}/split-*.bin"))]
    joined = {name: np.concatenate([part[name] for part in parts]) for name in ("latitude_e7", "longitude_e7", "access_stations", "access_seconds")}
    joined["population"] = np.concatenate([part.get("population", np.zeros(len(part["h3_low"]), dtype="<u4")) for part in parts])
    joined["h3"] = np.concatenate([part["h3_low"].astype(np.uint64) | part["h3_high"].astype(np.uint64) << np.uint64(32) for part in parts])
    tile = np.repeat(np.arange(len(joined["h3"])), np.concatenate([np.diff(part["access_offsets"].astype(np.int64)) for part in parts]))
    station = joined["access_stations"].astype(np.int64)
    latitude, longitude = places["latitude_e7"].astype(np.int64)[station], places["longitude_e7"].astype(np.int64)[station]
    place = (latitude + 900_000_000) * 3_600_000_001 + longitude + 1_800_000_000
    metres = np.hypot((latitude - joined["latitude_e7"][tile]) / 1e7 * 111195, (longitude - joined["longitude_e7"][tile]) / 1e7 * 111195 * np.cos(np.radians(joined["latitude_e7"][tile] / 1e7)))
    straight = np.abs(np.ceil(metres * LONGER / METRES_PER_SECOND) - joined["access_seconds"]) <= 1
    return joined, tile, place, straight, latitude, longitude, places


new, tile, place, straight, latitude, longitude, places = read(tiles, stations)
old, old_tile, old_place, old_straight, *_ = read(earlier_tiles, earlier_stations)
others = np.bincount(old_tile, weights=~old_straight, minlength=len(old["h3"]))                # walks that are no such line
empty = np.bincount(old_tile, minlength=len(old["h3"])) == 0
order = np.argsort(old["h3"])
was = order[np.minimum(np.searchsorted(old["h3"], new["h3"], sorter=order), len(order) - 1)]
was = np.where(old["h3"][was] == new["h3"], was, -1)                                           # per tile: its row in the earlier version
both = np.unique(np.concatenate([place, old_place]))
key = lambda row, where: row * len(both) + np.searchsorted(both, where)
added = (was[tile] >= 0) & ~np.isin(key(was[tile], place), key(old_tile, old_place))
broken = np.flatnonzero(added & ~straight & (others == 0)[was[tile]])
print(f"{len(new['h3']):,} tiles, {int(added.sum()):,} walks added since the earlier version, {int((was < 0).sum()):,} tiles it did not have")
for text, which in (("had no walk", empty), ("had only straight lines", (others == 0) & ~empty)):
    of = broken[which[was[tile[broken]]]]
    print(f"{int(which.sum()):,} tiles {text}; walks added there: {len(of):,} at {len(np.unique(tile[of])):,} tiles with {int(new['population'][np.unique(tile[of])].sum()):,} residents")
if (len(broken) or len(sys.argv) > 6) and len(sys.argv) > 5:
    import shapely
    from sea_walks import over_the_sea, small_pieces

    with (gzip.open if sys.argv[5].endswith(".gz") else open)(sys.argv[5], "rt") as handle:
        land = json.load(handle)
    tree = shapely.STRtree(small_pieces(shapely.make_valid(shapely.from_geojson(json.dumps(land["geometry"])))))
    if len(sys.argv) > 6:
        from scipy.sparse import csr_matrix
        from scipy.sparse.csgraph import connected_components

        # A walk is real when a piece of path within 500 m of the tile, not across the sea, also comes within 500 m of the stop.
        nodes = np.fromfile(f"{sys.argv[6]}/node_latitude_longitude.bin", dtype="<i4").reshape(-1, 2) / 1e7
        offsets, targets = np.fromfile(f"{sys.argv[6]}/edge_offsets.bin", dtype="<u4").astype(np.int64), np.fromfile(f"{sys.argv[6]}/edge_targets.bin", dtype="<u4").astype(np.int64)
        piece = connected_components(csr_matrix((np.ones(len(targets), dtype=np.int8), targets, offsets), shape=(len(nodes), len(nodes))), directed=False)[1]
        # Tiles that build_walking_tables joined to a path across the sea, whatever the earlier version did with them.
        from scipy.spatial import cKDTree

        asked = np.unique(tile[added])
        flat = lambda points: points * [111195, 111195 * np.cos(np.radians(new["latitude_e7"].mean() / 1e7))]
        large = nodes[(np.bincount(piece)[piece] >= ENOUGH_NODES) & (np.abs(nodes[:, 0]) <= 90)]
        at = np.c_[new["latitude_e7"][asked], new["longitude_e7"][asked]] / 1e7
        away, which = cKDTree(flat(large)).query(flat(at))
        asked, at, to = asked[away > 450], at[away > 450], large[which[away > 450]]
        far = np.hypot((to[:, 0] - at[:, 0]) * 111195, (to[:, 1] - at[:, 1]) * 111195 * np.cos(np.radians(at[:, 0]))) > 500
        joined = asked[far & over_the_sea(tree, None, at[:, 0], at[:, 1], to[:, 0], to[:, 1])]
        # Tiles and stops whose nearest path is a small piece of its own, such as a small island (--island-component-nodes): a run without that option joins them to the mainland.
        islands = nodes[(np.bincount(piece)[piece] >= ISLAND_NODES) & (np.bincount(piece)[piece] < ENOUGH_NODES)]
        def on_small_piece(points):
            if not len(islands):
                return np.zeros(len(points), dtype=bool)
            near = cKDTree(flat(islands)).query(flat(points), distance_upper_bound=500)[0]
            return near < np.minimum(cKDTree(flat(large)).query(flat(points), distance_upper_bound=500)[0], 500.1)
        every_tile = np.flatnonzero(np.bincount(tile[added], minlength=len(new["h3"])))
        small = every_tile[on_small_piece(np.c_[new["latitude_e7"][every_tile], new["longitude_e7"][every_tile]] / 1e7)]
        small_stop = on_small_piece(np.c_[places["latitude_e7"], places["longitude_e7"]] / 1e7)[new["access_stations"]]
        more = np.setdiff1d(np.flatnonzero(added & ~straight & (np.isin(tile, joined) | np.isin(tile, small) | small_stop)), broken)
        print(f"{len(joined):,} tiles with added walks are joined to their path across the sea, {len(small):,} lie at a small piece of path; {len(more):,} walks there or to a stop at such a piece, not counted above")
        broken = np.union1d(broken, more)
        start = np.c_[new["latitude_e7"][tile[broken]], new["longitude_e7"][tile[broken]]] / 1e7
        goal = np.c_[latitude[broken], longitude[broken]] / 1e7
        every = cKDTree(flat(nodes))
        reach = lambda points: [np.array(near, dtype=np.int64) for near in every.query_ball_point(flat(points), 500)]
        starts, starts_of = np.unique(start, axis=0, return_inverse=True)
        goals, goals_of = np.unique(goal, axis=0, return_inverse=True)
        own_pieces = []
        for (north, east), near in zip(starts, reach(starts)):
            dry = ~over_the_sea(tree, None, np.full(len(near), north), np.full(len(near), east), nodes[near, 0], nodes[near, 1])
            own_pieces.append(set(piece[near[dry]].tolist()))
        goal_pieces = [set(piece[near].tolist()) for near in reach(goals)]
        verdict = np.array([2 if not own_pieces[a] else 0 if own_pieces[a] & goal_pieces[b] else 1 for a, b in zip(starts_of.ravel(), goals_of.ravel())])
        unknown = np.array([not goal_pieces[b] for b in goals_of.ravel()])
        for text, which in (("tile and stop on the same piece of path, a real walk", (verdict == 0) & ~unknown), ("on different pieces", (verdict == 1) & ~unknown),
                            ("no path within 500 m of the tile without crossing the sea", (verdict == 2) & ~unknown), ("the path map has no path at the stop, no answer", unknown)):
            print(f"  {text}: {int(which.sum()):,} walks at {len(np.unique(tile[broken[which]])):,} tiles with {int(new['population'][np.unique(tile[broken[which]])].sum()):,} residents")
        broken = broken[(verdict > 0) & ~unknown]
    if not len(broken):
        sys.exit(0)
    crossing = over_the_sea(tree, None, new["latitude_e7"][tile[broken]] / 1e7, new["longitude_e7"][tile[broken]] / 1e7, latitude[broken] / 1e7, longitude[broken] / 1e7)
    broken = broken[crossing]
    print(f"FOUND: {len(broken):,} of them cross more than 100 m outside the land in a straight line, at {len(np.unique(tile[broken])):,} tiles with {int(new['population'][np.unique(tile[broken])].sum()):,} residents")
names = places["names_utf8"].tobytes() if "names_utf8" in places else b""
for at in broken[np.unique(tile[broken], return_index=True)[1]][:20]:
    station = new["access_stations"][at]
    print(f"  {new['latitude_e7'][tile[at]] / 1e7:.4f},{new['longitude_e7'][tile[at]] / 1e7:.4f} ({new['population'][tile[at]]} residents) to {names[places['name_offsets'][station]:places['name_offsets'][station + 1]].decode()}, {new['access_seconds'][at] / 60:.0f} min")
sys.exit(1 if len(broken) else 0)
