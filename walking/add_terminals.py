"""Ship terminals: the way through the building, and the walks from the ship to the stops around it.

  python3 -I walking/add_terminals.py passages <walk graph folder> <countries/terminals.json>
  python3 -I walking/add_terminals.py link <walk graph folder> <countries/terminals.json> <link folder> <first stations.raw.bin> <second stations.raw.bin>
  python3 -I walking/add_terminals.py own <walk graph folder> <countries/terminals.json> <footpaths.bin> <stations.raw.bin>

A timetable gives the ship's berth. Passengers walk through the terminal's building, which the paths of the map mostly lack: from the berth
they lead around the harbour (1.3 km instead of 0.4 to the bus at Terminal D in Tallinn).
passages  joins, in place, for every terminal inside the graph the path node nearest to the berth and the one nearest to the building (or its
          door), 1.25 times the straight line long. Paths that are shorter stay as they are.
link, own add the footpaths between a berth and the stops within BERTH_METRES on these paths, both ways: ordinary footpaths end after 500 m, and at
          some terminals no stop is that near (Stockholm, Terminal D in Tallinn), so that nobody could change there. "link": between a
          berth in one country's file and the stops of the other, into link-footpaths.bin, after link_walking.py finish; "own": within one file.
Only large pieces of the network count, and the ends lie at most 500 m off it, as in build_walking_tables. Run twice, nothing changes any more.
"""
import json
import math
import os
import sys

import numpy as np
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import connected_components, dijkstra

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "prep"))
from container import read_container, write_container

LARGE, SNAP_METRES, DETOUR, BERTH_METRES, AT_BERTH_METRES, METRES_PER_SECOND = 1000, 500, 1.25, 1000, 30, 4.8 / 3.6
mode, graph, table = sys.argv[1:4]
terminals = json.load(open(table))["terminals"]
nodes = np.memmap(f"{graph}/node_latitude_longitude.bin", "<i4", mode="r").reshape(-1, 2)
terminals = [terminal for terminal in terminals if any((np.abs(piece[:, 0].astype(np.int64) - round(terminal["berth"][0] * 1e7)) < 50_000).any() and
             ((np.abs(piece.astype(np.int64) - [round(terminal["berth"][0] * 1e7), round(terminal["berth"][1] * 1e7)]) < [50_000, 100_000]).all(axis=1)).any()
             for piece in (np.asarray(nodes[start:start + 4_000_000]) for start in range(0, len(nodes), 4_000_000)))]
if not terminals:
    print("no terminal of a ship inside this graph")
    sys.exit()
nodes = np.array(nodes)
offsets, targets, lengths = (np.fromfile(f"{graph}/{name}.bin", "<u4") for name in ("edge_offsets", "edge_targets", "edge_centimetres"))
piece = connected_components(csr_matrix((np.ones(len(targets), np.int8), targets.astype(np.int64), offsets.astype(np.int64)), shape=(len(nodes),) * 2), directed=False)[1]
large = np.flatnonzero((np.bincount(piece)[piece] >= LARGE) & (np.abs(nodes[:, 0].astype(np.int64)) <= 900_000_000))


def metres_to(place):
    return np.hypot(nodes[large, 0] / 1e7 - place[0], (nodes[large, 1] / 1e7 - place[1]) * math.cos(math.radians(place[0]))) * 111195


def passages():
    added = []
    for terminal in terminals:
        ends = []
        for place in (terminal["berth"], terminal["building"]):
            metres = metres_to(place)
            ends.append((int(large[metres.argmin()]), metres.min()))
        (berth, berth_off), (building, building_off) = ends
        if max(berth_off, building_off) > SNAP_METRES or berth == building:
            continue
        straight = math.hypot(terminal["berth"][0] - terminal["building"][0], (terminal["berth"][1] - terminal["building"][1]) * math.cos(math.radians(terminal["berth"][0]))) * 111195
        centimetres = round(straight * DETOUR * 100)
        there = slice(int(offsets[berth]), int(offsets[berth + 1]))
        if (lengths[there][targets[there] == building] <= centimetres).any():
            continue
        added += [(berth, building, centimetres), (building, berth, centimetres)]
        print(f"{terminal['name']}: {straight:.0f} m in a straight line; paths begin {berth_off:.0f} m from the berth, {building_off:.0f} m from the building's centre")
    if added:
        source, target, centimetres = (np.array(column) for column in zip(*sorted(added)))
        places = offsets[source + 1].astype(np.int64)
        np.insert(targets, places, target.astype("<u4")).astype("<u4").tofile(f"{graph}/edge_targets.bin")
        np.insert(lengths, places, centimetres.astype("<u4")).astype("<u4").tofile(f"{graph}/edge_centimetres.bin")
        np.r_[0, np.cumsum(np.diff(offsets.astype(np.int64)) + np.bincount(source, minlength=len(nodes)))].astype("<u4").tofile(f"{graph}/edge_offsets.bin")
    print(f"{len(added) // 2} terminals joined")


def from_berths(stations, wanted):
    """{(berth, stop): seconds} for the stations at a berth and the stops that wanted(berth) names."""
    matrix = csr_matrix((lengths / 100, targets.astype(np.int64), offsets.astype(np.int64)), shape=(len(nodes),) * 2)
    latitude, longitude, found = stations["latitude_e7"] / 1e7, stations["longitude_e7"] / 1e7, {}
    away = lambda place: np.hypot(latitude - place[0], (longitude - place[1]) * math.cos(math.radians(place[0]))) * 111195
    for terminal in terminals:
        metres = metres_to(terminal["berth"])
        if metres.min() > SNAP_METRES:
            continue
        reached = dijkstra(matrix, indices=large[metres.argmin()], limit=BERTH_METRES)
        around = np.flatnonzero(away(terminal["berth"]) <= BERTH_METRES)
        for berth in np.flatnonzero(away(terminal["berth"]) <= AT_BERTH_METRES).tolist():
            for stop in around[wanted(berth, around)].tolist():
                near = metres_to((latitude[stop], longitude[stop]))
                walk = metres.min() + reached[large[near.argmin()]] + near.min()
                if stop != berth and near.min() <= SNAP_METRES and walk <= BERTH_METRES:
                    found[berth, stop] = found[stop, berth] = min(math.ceil(walk / METRES_PER_SECOND), found.get((berth, stop), 65535))
    return found


def merged(there, found):
    """The footpaths of both, the shorter walk where both name a pair, and how many are new or shorter."""
    every = dict(there)
    for pair, seconds in found.items():
        every[pair] = min(seconds, every.get(pair, 65535))
    return every, sum(there.get(pair) != seconds for pair, seconds in every.items())


if mode == "passages":
    passages()
elif mode == "link":
    folder, *paths = sys.argv[4:7]
    first, second = (read_container(path)[1] for path in paths)
    count = len(first["latitude_e7"])
    both = {name: np.r_[first[name], second[name]] for name in ("latitude_e7", "longitude_e7")}
    same = read_container(f"{folder}/link-stations.bin")[1]
    shared = np.isin(np.arange(len(both["latitude_e7"])), np.r_[same["same_first"], count + same["same_second"]])
    found = from_berths(both, lambda berth, stops: ((stops < count) != (berth < count)) & ~shared[stops])
    code = lambda station: station if station < count else count - station - 1
    streams = read_container(f"{folder}/link-footpaths.bin")[1]
    there = {(source, target): seconds for source, target, seconds in zip(streams["source"].tolist(), streams["target"].tolist(), streams["seconds"].tolist())}
    every, changed = merged(there, {(code(source), code(target)): seconds for (source, target), seconds in found.items()})
    pairs = sorted(every)
    write_container(f"{folder}/link-footpaths.bin", "link-footpaths", {"source": np.array([a for a, _ in pairs], dtype="<i4"), "target": np.array([b for _, b in pairs], dtype="<i4"),
                    "seconds": np.array([every[pair] for pair in pairs], dtype=streams["seconds"].dtype)}, True)
    print(f"footpaths of the link: {len(there):,} there, {changed:,} new or shorter from the berths of ships")
else:
    path, stations = sys.argv[4], read_container(sys.argv[5])[1]
    streams, count = read_container(path)[1], len(stations["latitude_e7"])
    there = dict(zip(zip(np.repeat(np.arange(count), np.diff(streams["footpath_offsets"].astype(np.int64))).tolist(), streams["footpath_targets"].tolist()), streams["footpath_seconds"].tolist()))
    every, changed = merged(there, from_berths(stations, lambda berth, stops: np.ones(len(stops), dtype=bool)))
    ordered = sorted((source, seconds, target) for (source, target), seconds in every.items())
    write_container(path, "footpaths", {"footpath_offsets": np.r_[0, np.cumsum(np.bincount([entry[0] for entry in ordered], minlength=count))].astype("<u4"),
                    "footpath_targets": np.array([entry[2] for entry in ordered], dtype="<i4"), "footpath_seconds": np.array([entry[1] for entry in ordered], dtype="<u2")}, True, station_count=count)
    print(f"footpaths: {len(there):,} there, {changed:,} new or shorter from the berths of ships")
