"""Recomputes access lists for a few random tiles with a plain Python search and compares them with the tables.

  python3 -I walking/check_against_plain_search.py <graph folder> <plain tables folder> <stations_input.bin> <how many tiles> [<random seed>]

Independent of the Rust program: its own snapping, its own shortest-path search (heapq), its own access rule
(all stations within 800 m; per kind of day the 3 nearest beyond among the stations served on it; not the train station;
farther stops by line: up to 2 km, train stations up to 4 km, where a line calls that calls at no nearer station of the list;
all up to 4 km while fewer than 20 lines call at the list).
Not repeated: the stops around a point where nobody may get on or off (Germany: tiles near the Harz railways may differ by them).
It looks only 4 km around each tile, so it checks every entry up to 4 km and skips tiles whose list needs more.
Then the same for the footpaths of as many random stations.
"""
import glob
import heapq
import json
import math
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from read_tables import read_footpaths, read_tiles_part

graph_folder, tables_folder, stations_path, tile_count = sys.argv[1], sys.argv[2], sys.argv[3], int(sys.argv[4])
random = np.random.default_rng(int(sys.argv[5]) if len(sys.argv) > 5 else 1)
settings = json.load(open(f"{tables_folder}/summary.json"))["settings"]
CHECK_CENTIMETRES = 400_000
BOX_METRES = 5_500
centimetres_per_second = settings["walking_kilometres_per_hour"] * 100_000 / 3600

coordinates = np.memmap(f"{graph_folder}/node_latitude_longitude.bin", dtype="<i4").reshape(-1, 2)
edge_offsets = np.memmap(f"{graph_folder}/edge_offsets.bin", dtype="<u4")
edge_targets = np.memmap(f"{graph_folder}/edge_targets.bin", dtype="<u4")
edge_centimetres = np.memmap(f"{graph_folder}/edge_centimetres.bin", dtype="<u4")
node_latitude, node_longitude = np.array(coordinates[:, 0]), np.array(coordinates[:, 1])
stations = np.fromfile(stations_path, dtype=[("latitude", "<f8"), ("longitude", "<f8"), ("flag", "<u8")])
# Bit d: served on kind of day d. Tables built with one list for all days treat every station as served on every day.
served = np.full(len(stations), 15) if settings.get("one_list_for_all_days", True) else ((stations["flag"] >> 1) & 15).astype(int)
by_line = settings.get("by_line", False)
calls = {}
if by_line:                       # station -> {line: days}
    data = np.fromfile(f"{stations_path}.lines", dtype="<u1")
    count, entries = data[8:16].view("<u4").tolist()
    numbers = data[16:16 + 4 * (count + 1 + entries)].view("<u4")
    days = data[16 + 4 * (count + 1 + entries):]


def lines_at(station):
    if station not in calls:
        calls[station] = {}
        for at in range(numbers[station], numbers[station + 1]):
            line = int(numbers[count + 1 + at])
            calls[station][line] = calls[station].get(line, 0) | int(days[at])
    return calls[station]


def brings_new(seen, station):
    """Whether a line calls there that is not among those seen, for getting on or off, on some kind of day. Then they count as seen."""
    new = [line for line, marks in lines_at(station).items() if marks & ~seen.get(line, 0)]
    for line in new:
        seen[line] = seen.get(line, 0) | lines_at(station)[line]
    return bool(new)


parts = [read_tiles_part(path) for path in sorted(glob.glob(f"{tables_folder}/tiles-*.bin"))]


def centimetres_between(latitude, longitude, other_latitude, other_longitude):
    """Great-circle distance; all arguments in degrees."""
    first, second = np.radians(latitude), np.radians(other_latitude)
    haversine = np.sin((second - first) / 2) ** 2 + np.cos(first) * np.cos(second) * np.sin(np.radians(other_longitude - longitude) / 2) ** 2
    return 2 * 637_100_880.0 * np.arcsin(np.sqrt(haversine))


def component_is_large(start, neighbours_of, wanted):
    seen, stack = {start}, [start]
    while stack and len(seen) < wanted:
        for neighbour in neighbours_of(stack.pop()):
            if neighbour not in seen:
                seen.add(neighbour)
                stack.append(neighbour)
    return len(seen) >= wanted


def neighbours_of(node):
    return edge_targets[edge_offsets[node]:edge_offsets[node + 1]].tolist()


def snap(latitude, longitude, box_nodes, limit_centimetres):
    """Nearest node of a large enough piece of the network: (node, centimetres) or None."""
    distances = centimetres_between(latitude, longitude, node_latitude[box_nodes] / 1e7, node_longitude[box_nodes] / 1e7)
    for position in np.argsort(distances)[:2000]:
        if distances[position] > limit_centimetres:
            return None
        if component_is_large(int(box_nodes[position]), neighbours_of, settings["minimum_component_nodes"]):
            return int(box_nodes[position]), int(round(distances[position]))
    return None


def around(latitude, longitude, start):
    """Everything a search of our own finds: [(centimetres, station)], nearest first. start: node and centimetres to it, or None to look for it."""
    latitude_margin = BOX_METRES / 111_000
    longitude_margin = latitude_margin / math.cos(math.radians(latitude))
    box_nodes = np.flatnonzero((np.abs(node_latitude / 1e7 - latitude) < latitude_margin) & (np.abs(node_longitude / 1e7 - longitude) < longitude_margin))
    start = snap(latitude, longitude, box_nodes, start)
    if start is None:
        return []
    box_stations = np.flatnonzero((np.abs(stations["latitude"] - latitude) < latitude_margin) & (np.abs(stations["longitude"] - longitude) < longitude_margin))
    stations_at_node = {}
    for station in box_stations:
        snapped = snap(stations["latitude"][station], stations["longitude"][station], box_nodes, settings["station_snap_limit_metres"] * 100)
        if snapped:
            stations_at_node.setdefault(snapped[0], []).append((int(station), snapped[1]))
    distance, queue, found = {start[0]: start[1]}, [(start[1], start[0])], {}
    while queue:
        centimetres, node = heapq.heappop(queue)
        if centimetres > distance[node] or centimetres > CHECK_CENTIMETRES:
            continue
        for station, station_snap in stations_at_node.get(node, []):
            found[station] = centimetres + station_snap
        for slot in range(edge_offsets[node], edge_offsets[node + 1]):
            target, reached = int(edge_targets[slot]), centimetres + int(edge_centimetres[slot])
            if reached < distance.get(target, 1 << 60):
                distance[target] = reached
                heapq.heappush(queue, (reached, target))
    return sorted((centimetres, station) for station, centimetres in found.items() if centimetres <= CHECK_CENTIMETRES)


checked_tiles, checked_entries, skipped, mismatches = 0, 0, 0, []
while checked_tiles < tile_count:
    part = parts[random.integers(len(parts))]
    tile = int(random.integers(len(part["h3"])))
    latitude, longitude = part["latitude_e7"][tile] / 1e7, part["longitude_e7"][tile] / 1e7
    entries = slice(part["access_offsets"][tile], part["access_offsets"][tile + 1])
    table = {int(station): (int(seconds), int(kind)) for station, seconds, kind in
             zip(part["access_station"][entries], part["access_seconds"][entries], part["access_kind"][entries])}
    limit_seconds = math.floor(CHECK_CENTIMETRES / centimetres_per_second)
    listed = [seconds for seconds, kind in table.values() if kind & 3]
    if part["flags"][tile] or not listed or max(listed) > limit_seconds:
        skipped += 1
        continue
    ranked = around(latitude, longitude, 1e9)
    if by_line:
        ranked = [entry for entry in ranked if served[entry[1]]]      # nobody can get on or off at the others
    within = [(station, centimetres) for centimetres, station in ranked if centimetres <= settings["access_metres"] * 100]
    beyond = []
    for day in range(4):          # the nearest few beyond, separately among the stations served on each kind of day
        beyond += [(station, centimetres) for centimetres, station in ranked if centimetres > settings["access_metres"] * 100 and served[station] >> day & 1][:settings["nearest_beyond_count"]]
    chosen = dict(within + beyond)
    if by_line:
        nearest_trains = {station for station, (_, kind) in table.items() if kind & 4}
        for few_lines in (0, settings.get("few_lines", 0)):      # the ordinary choice, then what comes on top while few lines call
            listed, seen = set(chosen) | nearest_trains, {}
            for centimetres, station in ranked:
                if station in listed:
                    brings_new(seen, station)
                    continue
                if few_lines:
                    allowed = len(seen) < few_lines and settings["line_metres"] * 100 < centimetres <= settings["line_far_metres"] * 100 and not stations["flag"][station] & 1
                else:
                    allowed = centimetres <= settings["line_train_metres" if stations["flag"][station] & 1 else "line_metres"] * 100
                if allowed and brings_new(seen, station):
                    chosen[station] = centimetres
    expected = {station: math.ceil(centimetres / centimetres_per_second) for station, centimetres in chosen.items()}
    from_table = {station: seconds for station, (seconds, kind) in table.items() if kind & 19}
    if expected != from_table:
        mismatches.append((hex(int(part["h3"][tile])), expected, from_table))
    checked_tiles += 1
    checked_entries += len(expected)
print(f"tiles checked {checked_tiles} | entries compared {checked_entries} | tiles skipped (stand-in or list reaching beyond 4 km) {skipped} | mismatches {len(mismatches)}")
for mismatch in mismatches[:10]:
    print("  tile", mismatch[0], "plain search", mismatch[1], "table", mismatch[2])

# Footpaths: all up to the ordinary limit; beyond it, up to the limit by line, those that one of the two ends needs.
paths = read_footpaths(f"{tables_folder}/station_footpaths.bin")


def wanted_from(station):
    seen, wanted = {}, {}
    if by_line:
        brings_new(seen, station)
    for centimetres, other in around(stations["latitude"][station], stations["longitude"][station], settings["station_snap_limit_metres"] * 100):
        if other != station and centimetres <= (settings["line_footpath_metres"] if by_line else settings["footpath_metres"]) * 100:
            new = by_line and brings_new(seen, other)
            if new or centimetres <= settings["footpath_metres"] * 100:
                wanted[other] = centimetres
    return wanted


wrong = compared = 0
for station in random.integers(len(stations), size=tile_count).tolist():
    expected = wanted_from(station)
    entries = slice(paths["footpath_offsets"][station], paths["footpath_offsets"][station + 1])
    table = dict(zip(paths["footpath_station"][entries].tolist(), paths["footpath_seconds"][entries].tolist()))
    for other in table.keys() - expected.keys():               # needed by the other end?
        back = wanted_from(other)
        if station in back:
            expected[other] = back[station]
    expected = {other: math.ceil(centimetres / centimetres_per_second) for other, centimetres in expected.items()}
    compared += len(expected)
    if expected != table:
        wrong += 1
        print("  station", station, "plain search", expected, "table", table)
print(f"stations checked {tile_count} | footpaths compared {compared} | mismatches {wrong}")
sys.exit(1 if mismatches or wrong else 0)
