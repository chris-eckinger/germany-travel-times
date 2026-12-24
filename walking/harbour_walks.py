"""Gives ship stops without any change to a stop on land the walk to the nearest ones, on real paths.

  python3 -I walking/harbour_walks.py <footpaths.bin> <finished folder> <walk graph folder> <plain stations input>

Changes on foot end after 500 metres, or 1,000 where a line needs it. A fenced harbour can lie farther from the town by path: 2.1 km from the ships to
Corsica in Marseille to the nearest bus stop, 200 metres away in a straight line. Without a change nobody can reach such a ship by train or bus.
A ship stop here is one where only ships call and that has no footpath to a stop where something else calls. It gets the walks up to 3 km to every
stop where a line calls that calls at no nearer one. The same both ways, as every footpath. <footpaths.bin> is written anew; run twice it changes nothing.
Small islands count with their own few paths, and a stop has to lie within 150 m of a path. Before, only pieces of 1,000 nodes counted, up to 500 m away: stops on
islands were joined to the opposite shore and got walks across the sound (Härön, Kalvsund in Sweden).
A stop on land within 100 m in a straight line gets its walk even without a path, at 1.25 times the straight line: no ship crosses so little water,
and the map can lack the piece between (Sconser on Skye: a main road without a footpath, the bus stop 80 m from the ship).
Second rule, for every ship stop, also one with a bus stop beside it: footpaths reach 1 km, and the station can be a little farther (Bad Honnef 1.4 km, Helsinki's
market square to the main station). It gets a walk to stops of trains, trams and undergrounds up to 3 km away on paths, nearest first, each only for lines of
trains and trams that neither the ship stop, nor a stop it already has a walk to, nor a nearer one offers. A bus that also calls there is no reason: it would be one
only by the chance that it stops at a station. A line counts as one of trains or trams when they call at more than half of its stops; replacement buses can
stop elsewhere (Hamburg's U2, Berlin's tram 67), and where only those stop the line is not offered. Nothing is taken away or made longer.
<walk graph folder>: the map before connect_stops.py, because its straight links are no paths (Mortavika in Norway got a farther stop, Kungshättan in Sweden one across a lake).
<finished folder>: stations.bin, service-day-*.bin and trip-facts-*.tsv.gz (route_type_basic 4 is a ship). <plain stations input>: from make_station_input.py, with .lines beside it.
"""
import gzip
import heapq
import math
import os
import sys

import numpy as np

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "prep"))
from container import read_container, write_container

FARTHEST, SNAP, LEAST, BESIDE = 300_000, 150, 10, 100                     # centimetres of path; metres; nodes of a piece of the network that counts
CENTIMETRES_PER_SECOND = 4.8 * 100_000 / 3600
path, built, graph, plain = sys.argv[1:5]
paths = read_container(path)[1]
stations = read_container(f"{built}/stations.bin")[1]
latitude, longitude, count = stations["latitude_e7"] / 1e7, stations["longitude_e7"] / 1e7, len(stations["latitude_e7"])
name = lambda station: stations["names_utf8"][stations["name_offsets"][station]:stations["name_offsets"][station + 1]].tobytes().decode()
offsets = paths["footpath_offsets"].astype(np.int64)
assert len(offsets) == count + 1, "footpaths and stations do not belong together"
ship, land, rail = (np.zeros(count, bool) for _ in range(3))
for kind in ("weekday", "friday", "saturday", "sunday"):
    day = read_container(f"{built}/service-day-{kind}.bin")[1]
    with gzip.open(f"{built}/trip-facts-{kind}.tsv.gz", "rt", encoding="utf-8") as handle:
        column = handle.readline().rstrip("\n").split("\t").index("route_type_basic")
        types = np.array([row.rstrip("\n").split("\t")[column] for row in handle])
    for mark, trips in ((ship, types == "4"), (land, types != "4"), (rail, np.isin(types, ("0", "1", "2")))):
        mark[day["trip_first_station"][trips]] = mark[day["hop_arrival_station"][np.repeat(trips, day["trip_hops"].astype(np.int64))]] = True
walks_of = lambda station: paths["footpath_targets"][offsets[station]:offsets[station + 1]].tolist()
cut_off = {station for station in np.flatnonzero(ship & ~land).tolist() if not land[walks_of(station)].any()}

data = np.fromfile(f"{plain}.lines", dtype="<u1")
station_count, entries = data[8:16].view("<u4").tolist()
assert station_count == count, "the lines belong to other stations"
numbers = data[16:16 + 4 * (count + 1 + entries)].view("<u4")
lines_at = lambda station: set(numbers[count + 1 + int(numbers[station]):count + 1 + int(numbers[station + 1])].tolist())
# per line: at how many of its stops trains or trams call
line_of_entry = numbers[count + 1:]
rail_calls = np.bincount(line_of_entry, weights=np.repeat(rail, np.diff(numbers[:count + 1].astype(np.int64))))
rail_lines = set(np.flatnonzero(rail_calls * 2 > np.bincount(line_of_entry)).tolist())
trains_at = lambda station: lines_at(station) & rail_lines if rail[station] else set()
nodes = np.memmap(f"{graph}/node_latitude_longitude.bin", "<i4", mode="r").reshape(-1, 2)
edge_offsets, edge_targets, edge_lengths = (np.memmap(f"{graph}/{part}.bin", "<u4") for part in ("edge_offsets", "edge_targets", "edge_centimetres"))


def neighbours(node):
    first, last = int(edge_offsets[node]), int(edge_offsets[node + 1])
    return zip(edge_targets[first:last].tolist(), edge_lengths[first:last].tolist())


def is_enough(start):
    seen, stack = {start}, [start]
    while stack and len(seen) < LEAST:
        for other, _ in neighbours(stack.pop()):
            if other not in seen:
                seen.add(other)
                stack.append(other)
    return len(seen) >= LEAST


def metres(at, others_latitude, others_longitude):
    return np.hypot(others_latitude - latitude[at], (others_longitude - longitude[at]) * math.cos(math.radians(latitude[at]))) * 111195


def snap(station, box):
    away = metres(station, nodes[box, 0] / 1e7, nodes[box, 1] / 1e7)
    for at in np.argsort(away)[:2000]:
        if away[at] > SNAP:
            return None
        if is_enough(int(box[at])):
            return int(box[at]), int(round(away[at] * 100))
    return None


known = set(zip(np.repeat(np.arange(count), np.diff(offsets)).tolist(), paths["footpath_targets"].tolist()))
added = {}
to_rail = set()
for station in np.flatnonzero(ship).tolist():
    alone = station in cut_off
    wanted = land.copy() if alone else rail.copy()
    wanted[station] = False
    straight = metres(station, latitude, longitude)
    wanted &= straight * 100 < FARTHEST
    if not alone:
        offered = set().union(*(trains_at(other) for other in [station, *walks_of(station)]))
        for other in np.flatnonzero(wanted).tolist():
            wanted[other] = bool(trains_at(other) - offered)
    if not wanted.any():
        if alone:
            print(f"  {name(station)}: no stop on land within 3 km")
        continue
    margin = FARTHEST / 100 * 1.2 / 111195
    wide = margin / math.cos(math.radians(latitude[station]))
    box = np.flatnonzero((nodes[:, 0] > (latitude[station] - margin) * 1e7) & (nodes[:, 0] < (latitude[station] + margin) * 1e7))
    box = box[np.abs(nodes[box, 1] / 1e7 - longitude[station]) < wide]
    start = snap(station, box)
    found = [(int(straight[other] * 125), other) for other in np.flatnonzero(wanted & (straight <= BESIDE)).tolist()]
    if start is None and not found:
        if alone:
            print(f"  {name(station)}: no path near")
        continue
    distance, queue = ({start[0]: start[1]}, [(start[1], start[0])]) if start else ({}, [])
    while queue:
        so_far, node = heapq.heappop(queue)
        if so_far > distance[node] or so_far > FARTHEST:
            continue
        for other, length in neighbours(node):
            if so_far + length < distance.get(other, FARTHEST + 1):
                distance[other] = so_far + length
                heapq.heappush(queue, (so_far + length, other))
    beside = {other for _, other in found}
    for other in np.flatnonzero(wanted).tolist():
        end = None if other in beside else snap(other, box)
        if end and end[0] in distance and distance[end[0]] + end[1] <= FARTHEST:
            found.append((distance[end[0]] + end[1], other))
    # the lines that count already; a ship stop alone starts from nothing, as ever, and then gets its trains as well
    for rule, choice in ((("land", land),) if alone else ()) + (("rail", rail),):
        seen, taken = set(), []
        if rule == "rail":
            for other in [station, *walks_of(station), *(b for a, b in added if a == station)]:
                seen |= trains_at(other)
        offers = lines_at if rule == "land" else trains_at
        for length, other in sorted(found):
            if choice[other] and (rule == "land" or (station, other) not in known and (station, other) not in added) and offers(other) - seen:
                seen |= offers(other)
                taken.append((length, other))
                for pair in ((station, other), (other, station)):
                    if pair not in known:
                        added[pair] = math.ceil(length / CENTIMETRES_PER_SECOND)
        if taken and rule == "rail":
            to_rail.add(station)
        if taken or rule == "land":
            print(f"  {name(station)}: " + (f"{len(taken)} stops{' with trains or trams' if rule == 'rail' else ''}, the nearest {name(taken[0][1])} after {taken[0][0] / 100:,.0f} metres" if taken else "no stop on land within 3 km"))
own = list(zip(np.repeat(np.arange(count), np.diff(offsets)).tolist(), paths["footpath_targets"].tolist(), paths["footpath_seconds"].tolist()))
every = sorted(own + [(*pair, seconds) for pair, seconds in added.items()], key=lambda entry: (entry[0], entry[2], entry[1]))
write_container(path, "footpaths", {
    "footpath_offsets": np.r_[0, np.cumsum(np.bincount([entry[0] for entry in every], minlength=count))].astype("<u4"),
    "footpath_targets": np.array([entry[1] for entry in every], dtype="<i4"), "footpath_seconds": np.array([entry[2] for entry in every], dtype="<u2"),
    **{name: values for name, values in paths.items() if name not in ("footpath_offsets", "footpath_targets", "footpath_seconds")}}, True, station_count=count)
print(f"ship stops: {len(cut_off)} without a change to a stop on land; {len(to_rail)} with a walk to more trains or trams; {len(added)} footpaths added to {len(own):,}")
