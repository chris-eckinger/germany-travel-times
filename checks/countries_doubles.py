"""Looks for trips that are still there twice when several countries are in use, without using the code that joined them.

  python3 -I checks/countries_doubles.py <kind of day> <country> <country> [<country> ...]      (in the order of countries.json, Germany first)

Reads hops-<kind>.bin, trip-facts or trip-ids, and the finished links and group files; closes what they close and adds what they add. Then every
two open trips of different origin that call at two or more common places (400 m) in the same order, at times at most five minutes apart, and
that do not run apart beyond them, are listed: trains always, buses when the line has the same number. Exit code 1 if a train is found.
"""
import collections
import glob
import gzip
import json
import math
import os
import re
import sys

REPOSITORY = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
sys.path.insert(0, os.path.join(REPOSITORY, "prep"))
import numpy as np

from container import read_container

METRES, SECONDS = 400, 300
kind, *countries = sys.argv[1:]
data = os.environ.get("COUNTRY_DATA", f"{REPOSITORY}/data")
folder = lambda country: f"{data}/built/native" if country == "germany" else f"{data}/{country}/built"
clock = lambda seconds: f"{seconds // 3600}:{seconds % 3600 // 60:02d}"
names, latitude, longitude, first_station = [], [], [], {}
for country in countries:
    header, streams = read_container(f"{folder(country)}/stations.raw.bin")
    text, offsets = streams["names_utf8"].tobytes(), streams["name_offsets"]
    first_station[country] = len(names)
    names += [text[offsets[index]:offsets[index + 1]].decode() for index in range(header["station_count"])]
    latitude.append(streams["latitude_e7"] / 1e7)
    longitude.append(streams["longitude_e7"] / 1e7)
latitude, longitude = np.concatenate(latitude), np.concatenate(longitude)

# only stations near one of another country matter
cells = collections.defaultdict(set)
origin = np.concatenate([np.full(len(range(first_station[country], (list(first_station.values()) + [len(names)])[place + 1])), place) for place, country in enumerate(countries)])
rows, columns = np.floor(latitude / 0.005).astype(int), np.floor(longitude / 0.008).astype(int)
for index, cell in enumerate(zip(rows.tolist(), columns.tolist())):
    cells[cell].add(int(origin[index]))
around = lambda row, column: [(row + down, column + right) for down in (-1, 0, 1) for right in (-1, 0, 1)]
shared = np.array([len(set().union(*(cells.get(cell, set()) for cell in around(row, column)))) > 1 for row, column in zip(rows.tolist(), columns.tolist())])

closed, trips = collections.defaultdict(set), []       # trips: (origin, line, rail, [(station, time)])
links = [(first, second) for place, second in enumerate(countries) for first in countries[:place] if os.path.exists(f"{data}/{second}/link-{first}/link-{kind}.bin")]
pair_trips = {}
for first, second in links:
    table = read_container(f"{data}/{second}/link-{first}/link-{kind}.bin")[1]
    closed[first] |= set(table["replaced_first"].tolist())
    closed[second] |= set(table["replaced_second"].tolist())
    pair_trips[first, second] = table


def unpack(table, station_of):
    """The trips of a link or group file as lists of (station, arrival or departure)."""
    changes = dict(zip(table["mismatch_hop"].tolist(), table["mismatch_station"].tolist()))
    hop, result = 0, []
    for start, moment, count, mode in zip(table["trip_first_station"].tolist(), table["trip_start_time"].tolist(), table["trip_hops"].tolist(), table["trip_mode"].tolist()):
        stops = [(station_of(start), moment)]
        for index in range(hop, hop + count):
            moment += int(table["hop_dwell"][index]) + int(table["hop_ride"][index])
            stops.append((station_of(int(table["hop_arrival_station"][index])), moment))
        hop += count
        result.append((stops, mode))
    return result


groups, closed_joined = [], collections.defaultdict(set)
for path in sorted(glob.glob(f"{data}/groups/*/group.json")):
    about = json.load(open(path))
    if set(about["countries"]) <= set(countries):
        table = read_container(f"{os.path.dirname(path)}/group-{kind}.bin")[1]
        groups.append((about["countries"], table))
        for source, trip in zip(table["closed_source"].tolist(), table["closed_trip"].tolist()):
            source = about["sources"][source]
            (closed[source] if isinstance(source, str) else closed_joined["+".join(source)]).add(trip)

for country in countries:
    base, hops = first_station[country], np.memmap(f"{folder(country)}/hops-{kind}.bin", dtype="<i4", mode="r", offset=32).reshape(-1, 6)
    wanted = np.zeros(int(hops[-1, 4]) + 1, bool)
    for start in range(0, len(hops), 2_000_000):
        piece = np.asarray(hops[start:start + 2_000_000])
        wanted[piece[shared[base + piece[:, 0]] | shared[base + piece[:, 1]], 4]] = True
    wanted[list(closed[country])] = False
    picked = np.concatenate([np.asarray(hops[start:start + 2_000_000])[wanted[np.asarray(hops[start:start + 2_000_000, 4])]] for start in range(0, len(hops), 2_000_000)])
    facts = f"{folder(country)}/trip-facts-{kind}.tsv.gz"
    if os.path.exists(facts):
        rows_of = [line.split("\t") for line in gzip.open(facts, "rt", encoding="utf-8").read().splitlines()[1:]]
        facts_of = lambda trip: (rows_of[trip][1], rows_of[trip][4] == "2")
    else:
        import duckdb
        ids = [line.rsplit(",", 3)[0] for line in open(f"{folder(country)}/trip-ids-{kind}.txt", encoding="utf-8").read().splitlines()[1:]]
        feed = duckdb.connect(f"{data}/work/feed.duckdb" if country == "germany" else f"{data}/{country}/work/feed.duckdb", read_only=True)
        feed.execute("PRAGMA threads=1")
        feed.execute("PRAGMA memory_limit='1GB'")
        known = {row[0]: (row[1], row[2] == 2) for row in feed.execute("SELECT trip_id, coalesce(route_short_name, ''), route_type::INTEGER FROM trips JOIN routes USING(route_id) WHERE trip_id IN (SELECT unnest(?))",
                                                                     [[ids[trip] for trip in np.unique(picked[:, 4]).tolist()]]).fetchall()}
        facts_of = lambda trip: known[ids[trip]]
    if not len(picked):      # nothing of this country calls near another one
        continue
    starts = np.r_[np.flatnonzero(np.r_[True, picked[1:, 4] != picked[:-1, 4]]), len(picked)]
    for low, high in zip(starts, starts[1:]):
        rows_here = picked[low:high]
        line, is_rail = facts_of(int(rows_here[0, 4]))
        trips.append((country, line, is_rail, [(base + int(rows_here[0, 0]), int(rows_here[0, 2]))] + [(base + int(row[1]), int(row[3])) for row in rows_here]))
for (first, second), table in pair_trips.items():
    name = f"{first}+{second}"
    for number, (stops, mode) in enumerate(unpack(table, lambda code: first_station[first] + code if code >= 0 else first_station[second] - code - 1)):
        if number not in closed_joined[name]:
            trips.append((name, "?", mode == 2 or mode == 1, stops))
for members, table in groups:
    # a larger group of countries in use may close what a smaller one has added
    name = "+".join(members)
    coded = {**table, **{f"{what}_station": np.array([first_station[members[country]] + station for country, station in zip(table[f"{what}_country"].tolist(), table[f"{what}_station"].tolist())])
                         for what in ("trip_first", "hop_arrival", "mismatch")}}
    for number, (stops, mode) in enumerate(unpack(coded, lambda station: station)):
        if number not in closed_joined[name]:
            trips.append((name, "?", mode in (1, 2), stops))

places = collections.defaultdict(list)
for number, (_, _, _, stops) in enumerate(trips):
    for position, (station, moment) in enumerate(stops):
        if shared[station] or "+" in trips[number][0]:
            places[int(rows[station]), int(columns[station]), moment // SECONDS].append((number, position))
near = lambda a, b: math.hypot((latitude[a] - latitude[b]) * 111195, (longitude[a] - longitude[b]) * 111195 * math.cos(math.radians(latitude[a]))) <= METRES
print(f"{kind}, {' '.join(countries)}: {len(trips):,} open trips looked at, {len(places):,} places and times", flush=True)
found, seen = [], set()
for number, (source, line, is_rail, stops) in enumerate(trips):
    votes = collections.Counter()
    for station, moment in stops:
        if not (shared[station] or "+" in source):
            continue
        others = {other for row, column in around(int(rows[station]), int(columns[station])) for slot in (-1, 0, 1)
                  for other, position in places.get((row, column, moment // SECONDS + slot), ()) if other > number}
        votes.update(others)
    for other, count in votes.items():
        if count < 2 or trips[other][0] == source or trips[other][2] != is_rail:
            continue
        digits = [re.sub("[^0-9A-Z]", "", text.upper()) for text in (line, trips[other][1])]
        if not is_rail and "?" not in (line, trips[other][1]) and digits[0] != digits[1]:
            continue
        pairs, start, at = [], 0, []
        for own_position, (station, moment) in enumerate(stops):
            for position in range(start, len(trips[other][3])):
                there, then = trips[other][3][position]
                if abs(then - moment) <= SECONDS and near(station, there):
                    pairs.append((station, moment, then))
                    at.append((own_position, position))
                    start = position + 1
                    break
        far = pairs and max(math.hypot((latitude[a[0]] - latitude[b[0]]) * 111, (longitude[a[0]] - longitude[b[0]]) * 70) for a in pairs[:1] for b in pairs[-1:])
        # two buses in a town share two stops by chance; the same bus shares most of what lies between
        if len(pairs) < 2 or far < 2 or not is_rail and len(pairs) < 4:
            continue
        # two trains that share a stretch and come from or go to different places are not the same train; one stop more on
        # one side does not count, because a timetable may end a train at a point on the border
        lengths = len(stops), len(trips[other][3])
        if min(at[0]) > 1 or min(lengths[0] - 1 - at[-1][0], lengths[1] - 1 - at[-1][1]) > 1 or min(at[0]) == 1 and len(pairs) < 0.6 * min(lengths):
            continue
        if len(pairs) < 0.6 * (min(at[-1][0] - at[0][0], at[-1][1] - at[0][1]) + 1) or len(pairs) < 0.6 * min(lengths):
            continue
        found.append((is_rail, source, trips[other][0], line, trips[other][1], len(pairs), number, other))
text = lambda number: f"{trips[number][0]} {trips[number][1]} {names[trips[number][3][0][0]]} {clock(trips[number][3][0][1])} > {names[trips[number][3][-1][0]]} {clock(trips[number][3][-1][1])} ({len(trips[number][3])})"
for is_rail, *_, count, number, other in sorted(found, key=lambda row: (not row[0], row[1:5], trips[row[6]][3][0][1])):
    print(f"  {'train' if is_rail else 'bus'}, {count} common stops: {text(number)} | {text(other)}")
print(f"twice: {sum(row[0] for row in found)} trains, {sum(not row[0] for row in found)} buses")
sys.exit(any(row[0] for row in found))
