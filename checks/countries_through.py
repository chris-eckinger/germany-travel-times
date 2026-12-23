"""The through trains between two places after joining: every open trip that calls at both, with where it runs and which file it is from.

  python3 -I checks/countries_through.py <kind of day> <station pattern> <station pattern> <country> <country> [<country> ...]     (countries as for countries_doubles.py)

Reads the published files of the countries, their links and groups, closes what they close and prints what stays open: one line per train, in the order of the
clock, so that a missing, doubled or cut train is seen at once. Trains only.
"""
import glob
import json
import os
import re
import sys

REPOSITORY = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
sys.path.insert(0, os.path.join(REPOSITORY, "prep"))
import numpy as np

from container import read_container

kind, one, other, *countries = sys.argv[1:]
data = os.environ.get("COUNTRY_DATA", f"{REPOSITORY}/data")
folder = lambda country: f"{data}/built/native" if country == "germany" else f"{data}/{country}/built"
clock = lambda seconds: f"{seconds // 3600}:{seconds % 3600 // 60:02d}"
names, first_station, starts, stops, times, closed, sources = [], {}, {}, {}, {}, {}, []
for country in countries:
    header, streams = read_container(f"{folder(country)}/stations.raw.bin")
    text, offsets = streams["names_utf8"].tobytes(), streams["name_offsets"]
    first_station[country] = len(names)
    names += [text[offsets[index]:offsets[index + 1]].decode() for index in range(header["station_count"])]


def unpack(streams, station_of):
    """Per trip: stations and (arrival, departure) in order; trains only."""
    per_trip = streams["trip_hops"].astype(np.int64)
    first_hop, trips = np.r_[0, np.cumsum(per_trip)], {}
    ride, dwell = streams["hop_ride"].astype(np.int64), streams["hop_dwell"].astype(np.int64)
    for trip in np.flatnonzero(streams["trip_mode"] != 0) if (streams["trip_mode"] != 0).any() else range(len(per_trip)):
        low, high = first_hop[trip], first_hop[trip + 1]
        clock_now, calls = int(streams["trip_start_time"][trip]), [(station_of("first", trip), None, int(streams["trip_start_time"][trip]))]
        for hop in range(low, high):
            leaves = clock_now + int(dwell[hop])
            calls[-1] = (*calls[-1][:2], leaves)
            clock_now = leaves + int(ride[hop])
            calls.append((station_of("arrival", hop), clock_now, None))
        trips[int(trip)] = calls
    return trips


found = {}
for country in countries:
    hops = np.memmap(f"{folder(country)}/hops-{kind}.bin", dtype="<i4", mode="r", offset=32).reshape(-1, 6)
    trip_of_hop = np.ascontiguousarray(hops[:, 4])
    mode = read_container(f"{folder(country)}/service-day-{kind}.raw.bin")[1]["trip_mode"]
    base = first_station[country]
    matching = {pattern: np.array([bool(re.search(pattern, name)) for name in names[base:base + int(max(hops[:, 0].max(), hops[:, 1].max())) + 1]]) for pattern in (one, other)}
    touched = [set(np.unique(trip_of_hop[known[hops[:, 0]] | known[hops[:, 1]]]).tolist()) for known in matching.values()]
    for trip in sorted(touched[0] | touched[1]):
        if mode[trip] == 0:
            continue
        low, high = np.searchsorted(trip_of_hop, trip), np.searchsorted(trip_of_hop, trip, "right")
        rows = hops[low:high].tolist()
        found[country, trip] = [(base + rows[0][0], None, rows[0][2])] + [(base + row[1], row[3], None) for row in rows]
closed = set()
for index, second in enumerate(countries):
    for first in countries[:index]:
        path = f"{data}/{second}/link-{first}/link-{kind}.bin"
        if not os.path.exists(path):
            continue
        streams = read_container(path)[1]
        closed |= {(first, int(trip)) for trip in streams["replaced_first"]} | {(second, int(trip)) for trip in streams["replaced_second"]}
        station = lambda what, at: (lambda code: first_station[first] + code if code >= 0 else first_station[second] - code - 1)(int(streams["trip_first_station" if what == "first" else "hop_arrival_station"][at]))
        found.update({((first, second), trip): calls for trip, calls in unpack(streams, station).items()})
for path in sorted(glob.glob(f"{data}/groups/*/group.json")):
    group = json.load(open(path))
    if set(group["countries"]) <= set(countries):
        streams = read_container(f"{os.path.dirname(path)}/group-{kind}.bin")[1]
        sources = [tuple(source) if isinstance(source, list) else source for source in group["sources"]]
        closed |= {(sources[source], int(trip)) for source, trip in zip(streams["closed_source"], streams["closed_trip"])}
        station = lambda what, at: first_station[group["countries"][int(streams["trip_first_country" if what == "first" else "hop_arrival_country"][at])]] + int(streams["trip_first_station" if what == "first" else "hop_arrival_station"][at])
        found.update({(tuple(group["countries"]), trip): calls for trip, calls in unpack(streams, station).items()})
lines = []
for key, calls in found.items():
    if key in closed:
        continue
    at = [next((call for call in calls if re.search(pattern, names[call[0]])), None) for pattern in (one, other)]
    if all(at):
        begin, end = sorted(at, key=calls.index)
        moment = begin[2] or begin[1]
        lines.append((moment, f"{names[begin[0]]} {clock(moment)} > {names[end[0]]} {clock(end[1])} | whole train: {names[calls[0][0]]} {clock(calls[0][2])} > {names[calls[-1][0]]} {clock(calls[-1][1])}, {len(calls)} stops | {key[0] if isinstance(key[0], str) else '+'.join(key[0])}"))
for _, line in sorted(lines):
    print(line)
print(len(lines), "trains")
