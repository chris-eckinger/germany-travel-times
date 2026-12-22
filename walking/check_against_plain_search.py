"""Recomputes access lists for a few random tiles with a plain Python search and compares them with the tables.

  python3 -I walking/check_against_plain_search.py <graph folder> <plain tables folder> <stations_input.bin> <how many tiles> [<random seed>]

Independent of the Rust program: its own snapping, its own shortest-path search (heapq), its own access rule
(all stations within 800 m; per kind of day the 3 nearest beyond among the stations served on it; not the train station).
It looks only 3 km around each tile, so it checks every entry up to 3 km and skips tiles whose list needs more.
"""
import glob
import heapq
import json
import math
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from read_tables import read_tiles_part

graph_folder, tables_folder, stations_path, tile_count = sys.argv[1], sys.argv[2], sys.argv[3], int(sys.argv[4])
random = np.random.default_rng(int(sys.argv[5]) if len(sys.argv) > 5 else 1)
settings = json.load(open(f"{tables_folder}/summary.json"))["settings"]
CHECK_CENTIMETRES = 300_000
BOX_METRES = 4_500
centimetres_per_second = settings["walking_kilometres_per_hour"] * 100_000 / 3600

coordinates = np.memmap(f"{graph_folder}/node_latitude_longitude.bin", dtype="<i4").reshape(-1, 2)
edge_offsets = np.memmap(f"{graph_folder}/edge_offsets.bin", dtype="<u4")
edge_targets = np.memmap(f"{graph_folder}/edge_targets.bin", dtype="<u4")
edge_centimetres = np.memmap(f"{graph_folder}/edge_centimetres.bin", dtype="<u4")
node_latitude, node_longitude = np.array(coordinates[:, 0]), np.array(coordinates[:, 1])
stations = np.fromfile(stations_path, dtype=[("latitude", "<f8"), ("longitude", "<f8"), ("flag", "<u8")])
# Bit d: served on kind of day d. Tables built with one list for all days treat every station as served on every day.
served = np.full(len(stations), 15) if settings.get("one_list_for_all_days", True) else ((stations["flag"] >> 1) & 15).astype(int)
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


def snap(latitude, longitude, box_nodes, limit_centimetres, islands=()):
    """Nearest node of a large enough piece of the network: (node, centimetres) or None."""
    distances = centimetres_between(latitude, longitude, node_latitude[box_nodes] / 1e7, node_longitude[box_nodes] / 1e7)
    for position in np.argsort(distances)[:2000]:
        if distances[position] > limit_centimetres:
            return None
        if int(box_nodes[position]) in islands or component_is_large(int(box_nodes[position]), neighbours_of, settings["minimum_component_nodes"]):
            return int(box_nodes[position]), int(round(distances[position]))
    return None


def island_nodes(box_stations, box_nodes):
    """Option --island-component-nodes: the small pieces that count because a served station has no large piece within its limit."""
    least, limit, nodes = settings.get("island_component_nodes", 0), settings["station_snap_limit_metres"] * 100, set()
    for station in box_stations if least else ():
        latitude, longitude = stations["latitude"][station], stations["longitude"][station]
        if snap(latitude, longitude, box_nodes, limit):
            continue
        distances = centimetres_between(latitude, longitude, node_latitude[box_nodes] / 1e7, node_longitude[box_nodes] / 1e7)
        for position in np.argsort(distances):
            if distances[position] > limit:
                break
            start = int(box_nodes[position])
            if component_is_large(start, neighbours_of, least):
                waiting = [start]
                while waiting:
                    node = waiting.pop()
                    if node not in nodes:
                        nodes.add(node)
                        waiting.extend(neighbours_of(node))
                break
    return nodes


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
    latitude_margin = BOX_METRES / 111_000
    longitude_margin = latitude_margin / math.cos(math.radians(latitude))
    box_nodes = np.flatnonzero((np.abs(node_latitude / 1e7 - latitude) < latitude_margin) & (np.abs(node_longitude / 1e7 - longitude) < longitude_margin))
    box_stations = np.flatnonzero((np.abs(stations["latitude"] - latitude) < latitude_margin) & (np.abs(stations["longitude"] - longitude) < longitude_margin))
    islands = island_nodes(box_stations, box_nodes)
    start = snap(latitude, longitude, box_nodes, 1e9, islands)
    stations_at_node = {}
    for station in box_stations:
        snapped = snap(stations["latitude"][station], stations["longitude"][station], box_nodes, settings["station_snap_limit_metres"] * 100, islands)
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
    ranked = sorted((centimetres, station) for station, centimetres in found.items() if centimetres <= CHECK_CENTIMETRES)
    within = [(station, centimetres) for centimetres, station in ranked if centimetres <= settings["access_metres"] * 100]
    beyond = []
    for day in range(4):          # the nearest few beyond, separately among the stations served on each kind of day
        beyond += [(station, centimetres) for centimetres, station in ranked if centimetres > settings["access_metres"] * 100 and served[station] >> day & 1][:settings["nearest_beyond_count"]]
    expected = {station: math.ceil(centimetres / centimetres_per_second) for station, centimetres in within + beyond}
    from_table = {station: seconds for station, (seconds, kind) in table.items() if kind & 3}
    if expected != from_table:
        mismatches.append((hex(int(part["h3"][tile])), expected, from_table))
    checked_tiles += 1
    checked_entries += len(expected)
print(f"tiles checked {checked_tiles} | entries compared {checked_entries} | tiles skipped (stand-in or list reaching beyond 3 km) {skipped} | mismatches {len(mismatches)}")
for mismatch in mismatches[:10]:
    print("  tile", mismatch[0], "plain search", mismatch[1], "table", mismatch[2])
sys.exit(1 if mismatches else 0)
