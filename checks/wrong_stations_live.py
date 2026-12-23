"""Stations in the wrong place, for every country, from the packed files the page loads. No database and no timetable file needed.

  python3 -I checks/wrong_stations_live.py <site folder, e.g. docs> [<country> ...]
  python3 -I checks/wrong_stations_live.py <folder of a built country: stations.bin, service-day-<kind>.bin>

A ride between two neighbouring stops is impossible if even the straight line is too fast: above 400 km/h by train, 150 km/h by anything
else, a minute added as times are full minutes, from 3 km on; the shortest time of the four sample days counts. On-demand trips (more
than half of at least three rides take no time at all: they list a whole area at one minute) have no pairs of their own. A trip that is plainly
an ordinary bus is not one of them and is counted like any other: at least ORDINARY_RIDES of its rides take time, and at least ORDINARY_SHARE
of those without time are shorter than ORDINARY_METRES (stops less than a minute apart). The on-demand trips left out are listed by line with
their impossible rides (names from trip-facts-<kind>.tsv.gz in data/ or country-data/, else first and last stop), so that an ordinary bus among them is seen. Trips of either sort on
which a passenger crosses 5 km or more at such a speed, on any of the four days, are counted as "areas crossed in no time" and must go (prep/invented_times.py closes them). The station with most
impossible neighbours is named, its pairs are taken away, and so on: so each wrong station counts once. Of two stations with one pair
only, nobody can tell from this which one is wrong; the second is given in brackets. "open": rides on the four sample days, over such a pair,
of trips that a passenger can use across it (gets on before, off after it): these change the map. checks/wrong_stations.py
says more about a single file.

The last line of a country must be "open and unexplained: 0" before it is published. A pair that is right after all, or cannot be
repaired, is explained in countries/<country>-repairs.json: "explained": [{"stops": [name, name], "why": ...}]; repairs: prep/repair_stops.py.
"""
import collections
import gzip
import json
import os
import sys

import numpy as np

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "prep"))
from container import read_container

KINDS = ("weekday", "friday", "saturday", "sunday")
KILOMETRES, TRAIN_SPEED, OTHER_SPEED, TRAIN = 3, 400, 150, 2
ORDINARY_RIDES, ORDINARY_SHARE, ORDINARY_METRES = 3, 0.75, 1000


def path_of(value):
    while not isinstance(value, str):
        value = value["file"]
    return value


def lines_of(country, kind, count):
    """The line and operator of every trip, or None where no file of facts fits these trips."""
    for folder in (f"data/{country}", f"country-data/{country}"):
        path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", folder, "built", f"trip-facts-{kind}.tsv.gz")
        if os.path.exists(path):
            with gzip.open(path, "rt", encoding="utf-8") as text:
                rows = [line.rstrip("\n").split("\t") for line in text][1:]
            if len(rows) == count:
                return [f"{row[1]} ({row[3]})" for row in rows]


def rides_of(path, kilometres_between):
    """from, to, seconds, trip, may get on, may get off, is a train, is on demand, or has as many rides without time; one row per hop"""
    header, day = read_container(path)
    hops_of = day["trip_hops"].astype(np.int64)
    first = np.r_[0, np.cumsum(hops_of)[:-1]]
    end = day["hop_arrival_station"].astype(np.int64)
    start = np.r_[0, end[:-1]]
    start[first] = day["trip_first_station"]
    start[day["mismatch_hop"]] = day["mismatch_station"]
    seconds = day["hop_ride"].astype(np.int64)
    seconds[day["long_ride_hop"]] = day["long_ride_seconds"]
    trip = np.repeat(np.arange(len(hops_of)), hops_of)
    still = np.bincount(trip, weights=seconds == 0, minlength=len(hops_of))
    on_demand = (hops_of >= 3) & (still > hops_of / 2)
    close = np.bincount(trip, weights=(seconds == 0) & (kilometres_between(start, end) * 1000 < ORDINARY_METRES), minlength=len(hops_of))
    standing = on_demand.copy()
    on_demand &= ~((hops_of - still >= ORDINARY_RIDES) & (close >= ORDINARY_SHARE * still))
    return start, end, seconds, trip, day["hop_flags"].astype(np.int64), np.repeat(day["trip_mode"], hops_of), on_demand[trip], standing[trip], first, hops_of


def areas_crossed(day, standing, start, end, seconds, trip, flags, first, hops_of, north, east):
    """Trips, on-demand or ordinary, with most rides without time, on which someone may get on, and off again 5 km or more on, faster than OTHER_SPEED."""
    dwell, crossed = day["hop_dwell"].astype(np.int64), 0
    for number in np.unique(trip[standing]).tolist():
        begin, last = first[number], first[number] + hops_of[number]
        calls = np.r_[start[begin], end[begin:last]]
        time = np.r_[0, np.cumsum(seconds[begin:last] + np.r_[0, dwell[begin + 1:last]])]      # arrivals; the wait at the first of two stops counts as riding
        on, off = np.flatnonzero(flags[begin:last] & 1), np.flatnonzero(flags[begin:last] & 2) + 1
        way = np.hypot(north[calls[off]][None] - north[calls[on]][:, None], east[calls[off]][None] - east[calls[on]][:, None])
        crossed += bool(((off[None] > on[:, None]) & (way >= 5) & (way * 3600 > OTHER_SPEED * (time[off][None] - time[on][:, None] + 60))).any())
    return crossed


def check(country, stations_path, days):
    explained = set()
    for path in (os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "countries", f"{country}-repairs.json"), f"data/{country}/repairs.json"):
        if os.path.exists(path):
            explained |= {frozenset(entry["stops"]) for entry in json.load(open(path, encoding="utf-8")).get("explained", []) if entry["why"]}
    header, stations = read_container(stations_path)
    text, offsets = stations["names_utf8"].tobytes(), stations["name_offsets"]
    name = lambda index: text[offsets[index]:offsets[index + 1]].decode()
    latitude, longitude = np.radians(stations["latitude_e7"] / 1e7), np.radians(stations["longitude_e7"] / 1e7)
    count, shortest, usable, left_out, crossed = len(latitude), {}, collections.Counter(), 0, 0
    trips_left_out, impossible_left_out = collections.Counter(), collections.Counter()

    def kilometres_between(start, end):
        part = np.sin((latitude[end] - latitude[start]) / 2) ** 2 + np.cos(latitude[start]) * np.cos(latitude[end]) * np.sin((longitude[end] - longitude[start]) / 2) ** 2
        return 2 * 6371 * np.arcsin(np.sqrt(part))
    for kind in KINDS:
        start, end, seconds, trip, flags, mode, on_demand, standing, first, hops_of = rides_of(days[kind], kilometres_between)
        left_out = max(left_out, len(np.unique(trip[on_demand])))
        crossed = max(crossed, areas_crossed(read_container(days[kind])[1], standing, start, end, seconds, trip, flags, first, hops_of,
                                             np.degrees(latitude) * 111.195, np.degrees(longitude) * 111.195 * np.cos(latitude)))
        kilometres = kilometres_between(start, end)
        limit = np.where(mode == TRAIN, TRAIN_SPEED, OTHER_SPEED)
        impossible = (kilometres > KILOMETRES) & (kilometres / (seconds + 60) * 3600 > limit)
        numbers = np.unique(trip[on_demand]).tolist()
        lines = lines_of(country, kind, len(hops_of)) if numbers else None
        broken = np.bincount(trip[on_demand & impossible], minlength=len(hops_of))
        for number in numbers:
            line = lines[number] if lines else f"{name(start[first[number]])} - {name(end[first[number] + hops_of[number] - 1])}"
            trips_left_out[line] += 1
            impossible_left_out[line] += int(broken[number])
        for hop in np.flatnonzero(~on_demand & impossible).tolist():
            pair = tuple(sorted((int(start[hop]), int(end[hop]))))
            shortest[pair] = min(shortest.get(pair, (1e9, 0)), (int(seconds[hop]), float(kilometres[hop])))
            begin, last = first[trip[hop]], first[trip[hop]] + hops_of[trip[hop]]
            usable[pair] += bool((flags[begin:hop + 1] & 1).any() and (flags[hop:last] & 2).any())
    unexplained = sum(1 for pair in shortest if usable[pair] and frozenset(map(name, pair)) not in explained)
    found, left = [], dict(shortest)
    while left:
        neighbours = collections.defaultdict(list)
        for pair in left:
            neighbours[pair[0]].append(pair)
            neighbours[pair[1]].append(pair)
        station = max(neighbours, key=lambda index: (len(neighbours[index]), sum(left[pair][1] for pair in neighbours[index]), -index))
        pairs = neighbours[station]
        worst = max(pairs, key=lambda pair: left[pair][1])
        found.append((left[worst][1], left[worst][0], station, sum(worst) - station, len(pairs), sum(usable[pair] for pair in pairs)))
        for pair in pairs:
            del left[pair]
    found.sort(reverse=True)
    visible = [entry for entry in found if entry[5]]
    print(f"{country}: {len(found)} of {count:,} stations, {len(visible)} of them open to passengers ({len(shortest)} pairs; {left_out:,} on-demand trips, areas crossed in no time by {crossed:,})")
    for kilometres, seconds, station, other, pairs, rides in found[:int(os.environ.get('SHOW', 6))]:
        where = f"{np.degrees(latitude[station]):.4f}, {np.degrees(longitude[station]):.4f}"
        print(f"    {kilometres:6.1f} km in {seconds / 60:.0f} min: {name(station)} ({where}) - " + (f"{name(other)}" if pairs > 1 else f"[{name(other)}]") + f"; {pairs} neighbours, {rides} open rides")
    for line, rides in impossible_left_out.most_common(int(os.environ.get("SHOW", 6))):
        if rides:
            print(f"    left out as on-demand: {line}: {trips_left_out[line]} trips on the four days, {rides} impossible rides")
    print(f"    on-demand, all four days: {sum(trips_left_out.values()):,} trips of {len(trips_left_out):,} lines, {sum(rides > 0 for rides in impossible_left_out.values()):,} lines with {sum(impossible_left_out.values()):,} impossible rides")
    print(f"    {country}, pairs of stops open and unexplained: {unexplained}, trips that cross an area in no time: {crossed}")
    return unexplained + crossed


folder, wanted, total = sys.argv[1], sys.argv[2:], 0
if os.path.exists(f"{folder}/countries.json"):
    manifest, index = (json.load(open(f"{folder}/{name}.json", encoding="utf-8")) for name in ("manifest", "countries"))
    for country, entry in {"germany": manifest, **index["countries"]}.items():
        if not wanted or country in wanted:
            total += check(country, f"{folder}/{path_of(entry['stations'])}", {kind: f"{folder}/{path_of(entry['days'][kind])}" for kind in KINDS})
else:
    total = check(os.path.basename(os.path.dirname(os.path.abspath(folder))), f"{folder}/stations.bin", {kind: f"{folder}/service-day-{kind}.bin" for kind in KINDS})
print(f"open and unexplained: {total}")
sys.exit(1 if total else 0)
