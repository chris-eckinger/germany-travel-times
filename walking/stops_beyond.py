"""Walks for stops of one country's file that lie inside the other country beyond the path map of the link.

  python3 -I walking/stops_beyond.py <link folder> <joint graph> <first built> <first tiles folder> <first land.geojson> <second built> <second tiles folder> <second land.geojson>

A border-strip.bin ends 25 km behind the border. A coach stop deeper inside (Germany's file in Kaunas) has no path there, so nobody could walk to it.
But the country itself has nearly always a stop beside it, with real walks from its whole path map. The stop X takes them over: the way from X to such a stop S
(straight line, a quarter longer, at most BESIDE_METRES), then S's own walks to tiles, also by way of a third stop that S has a footpath to. Every one of
these ways exists; it can only be somewhat longer than the shortest. Together at most LONGEST seconds.
X counts as beyond when it, or a stop of the country within EDGE_METRES of it, is more than SNAP_METRES from the paths of the link: at the edge of the strip half of the ways are missing.
Only what is missing or longer in the link changes. Run it after link_walking.py finish and before missing_stops_link.sh; run twice it changes nothing.
"""
import glob
import json
import os
import sys

import numpy as np
import shapely
from scipy.spatial import cKDTree

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "prep"))
from container import read_container, write_container

BESIDE_METRES, EDGE_METRES, SNAP_METRES, DETOUR, METRES_PER_SECOND, LONGEST = 500, 3000, 500, 1.25, 4.8 / 3.6, 7200
TRY = os.environ.get("TRY")                 # for checking: every stop alone inside the other country counts as beyond, nothing is written, the result goes to this file
folder, graph, *rest = sys.argv[1:9]
link = read_container(f"{folder}/link-stations.bin")[1]
tiles_file, paths_file = read_container(f"{folder}/link-tiles.bin")[1], read_container(f"{folder}/link-footpaths.bin")[1]
nodes = np.fromfile(f"{graph}/node_latitude_longitude.bin", dtype="<i4").reshape(-1, 2) / 1e7
nodes = nodes[np.abs(nodes[:, 0]) < 90]


def flat(places, latitude):
    return places * [111195, 111195 * np.cos(np.radians(latitude))]


def load(built):
    stations = read_container(f"{built}/stations.raw.bin" if os.path.exists(f"{built}/stations.raw.bin") else f"{built}/stations.bin")[1]
    place, served = np.c_[stations["latitude_e7"], stations["longitude_e7"]] / 1e7, np.zeros(len(stations["latitude_e7"]), dtype=bool)
    for path in glob.glob(f"{built}/service-day-*.bin"):
        day = read_container(path)[1]
        served[day["trip_first_station"]] = served[day["hop_arrival_station"]] = True
    text, starts = stations["names_utf8"].tobytes(), stations["name_offsets"]
    return place, served, lambda number: text[starts[number]:starts[number + 1]].decode()


sides = [load(rest[0]), load(rest[3])]
same = np.full(len(sides[1][0]), -1, dtype=np.int64)
same[link["same_second"]] = link["same_first"]
code = [np.arange(len(sides[0][0])), np.where(same >= 0, same, -np.arange(len(same)) - 1)]
alone = [np.setdiff1d(np.arange(len(sides[0][0])), link["same_first"]), np.flatnonzero(same < 0)]
cells = tiles_file["h3_low"].astype(np.uint64) | tiles_file["h3_high"].astype(np.uint64) << np.uint64(32)
walks, paths, tried = {}, {}, {}
for foreign, own in ((0, 1), (1, 0)):                  # stops of the file "foreign" in the country "own"
    (place, served, name), (own_place, own_served, _), (_, own_tiles, land) = sides[foreign], sides[own], rest[3 * own:3 * own + 3]
    here = alone[foreign][served[alone[foreign]]]
    outline = shapely.make_valid(shapely.from_geojson(json.dumps(json.load(open(land))["geometry"])))
    shapely.prepare(outline)
    here = here[shapely.contains_xy(outline, place[here, 1], place[here, 0])]
    if not len(here):
        continue
    middle = place[here, 0].mean()
    candidates = np.flatnonzero(own_served)
    near = cKDTree(flat(own_place[candidates], middle))
    if len(nodes):
        ways = cKDTree(flat(nodes, middle))
        far = lambda places: ways.query(flat(places, middle), distance_upper_bound=SNAP_METRES)[0] > SNAP_METRES
    else:
        far = lambda places: np.ones(len(places), dtype=bool)
    around = near.query_ball_point(flat(place[here], middle), EDGE_METRES)
    beyond = far(place[here])
    for at in np.flatnonzero(~beyond):
        beyond[at] = len(around[at]) and far(own_place[candidates[around[at]]]).any()
    if TRY:
        beyond[:] = True
    if not beyond.any():
        continue
    footpaths = read_container(f"{own_tiles}/footpaths.bin")[1]
    offsets, targets, seconds = footpaths["footpath_offsets"].astype(np.int64), footpaths["footpath_targets"].astype(np.int64), footpaths["footpath_seconds"].astype(np.int64)
    reach, without = {}, []                              # station of the country -> [(X, seconds)]
    for at in np.flatnonzero(beyond):
        x, best = int(here[at]), {}
        for stop in candidates[near.query_ball_point(flat(place[here[at]], middle), BESIDE_METRES)].tolist():
            metres = float(np.hypot(*flat(own_place[stop] - place[x], place[x, 0])))
            start = int(np.ceil(metres * DETOUR / METRES_PER_SECOND))
            best[stop] = min(start, best.get(stop, LONGEST))
            for entry in range(offsets[stop], offsets[stop + 1]):
                whole = start + int(seconds[entry])
                if whole < best.get(int(targets[entry]), LONGEST):
                    best[int(targets[entry])] = whole
        if not best:
            without.append(name(x))
        for stop, whole in best.items():
            reach.setdefault(stop, []).append((x, whole))
            a, b = int(code[foreign][x]), int(code[own][stop])
            for pair in ((a, b), (b, a)):
                paths[pair] = min(whole, paths.get(pair, LONGEST))
    wanted = np.zeros(len(own_place), dtype=bool)
    wanted[list(reach)] = True
    for path in sorted(glob.glob(f"{own_tiles}/coarse-*.bin") + glob.glob(f"{own_tiles}/split-*.bin")):
        part = read_container(path)[1]
        cell = np.repeat(part["h3_low"].astype(np.uint64) | part["h3_high"].astype(np.uint64) << np.uint64(32), np.diff(part["access_offsets"].astype(np.int64)))
        fits = np.flatnonzero(wanted[part["access_stations"]] & (part["access_seconds"] < LONGEST))
        for tile, stop, first in zip(cell[fits].tolist(), part["access_stations"][fits].tolist(), part["access_seconds"][fits].tolist()):
            for x, more in reach[stop]:
                key = (tile, int(code[foreign][x]))
                if first + more < walks.get(key, LONGEST):
                    walks[key] = first + more
    print(f"stops of the {'first' if foreign == 0 else 'second'} country's file inside the other one, beyond the paths: {int(beyond.sum()):,}, with walks taken over from a stop beside: {int(beyond.sum()) - len(without):,}"
          + (f"; WITHOUT any stop within {BESIDE_METRES} m: {', '.join(without)}" if without else ""))
if TRY:
    np.save(TRY, np.array([(tile, stop, whole) for (tile, stop), whole in walks.items()], dtype=[("h3", "<u8"), ("code", "<i8"), ("seconds", "<i8")]))
    sys.exit()


def merge(known, found):
    added = shortened = 0
    for key, whole in found.items():
        if key not in known or whole < known[key]:
            added, shortened = added + (key not in known), shortened + (key in known)
            known[key] = whole
    return added, shortened


if walks or paths:
    known = {}
    for key, whole in zip(zip(np.repeat(cells, np.diff(tiles_file["access_offsets"].astype(np.int64))).tolist(), tiles_file["access_stations"].tolist()), tiles_file["access_seconds"].tolist()):
        known[key] = min(whole, known.get(key, 65535))
    result = merge(known, walks)
    if any(result):
        cell, stop, whole = np.array([key[0] for key in known], dtype=np.uint64), np.array([key[1] for key in known], dtype="<i4"), np.array(list(known.values()), dtype="<u2")
        order = np.lexsort((whole, cell))
        names, starts = np.unique(cell[order], return_index=True)
        write_container(f"{folder}/link-tiles.bin", "link-tiles", {
            "h3_low": (names & np.uint64(0xFFFFFFFF)).astype("<u4"), "h3_high": (names >> np.uint64(32)).astype("<u4"),
            "access_offsets": np.r_[starts, len(cell)].astype("<u4"), "access_stations": stop[order], "access_seconds": whole[order]}, True)
    print(f"walks from tiles: {result[0]:,} added, {result[1]:,} shortened")
    known = {(a, b): whole for a, b, whole in zip(*(paths_file[key].tolist() for key in ("source", "target", "seconds")))}
    result = merge(known, paths)
    if any(result):
        write_container(f"{folder}/link-footpaths.bin", "link-footpaths", {"source": np.array([key[0] for key in known], dtype="<i4"),
                        "target": np.array([key[1] for key in known], dtype="<i4"), "seconds": np.array(list(known.values()), dtype="<u2")}, True)
    print(f"footpaths: {result[0]:,} added, {result[1]:,} shortened")
else:
    print("no stop beyond the paths")
