"""No ride inside a country may get lost or slower by joining it with others. Does not use the code that joined them.

  python3 -I checks/countries_lost.py <country> <country> [<country> ...] [--data <folder>]      (from the repository folder, Germany first)

For each trip that a link or a group of these countries takes out: every ride between two of its stops that are not in another one of them (get
on allowed at the one, get off at the other) must still exist on one trip that is left, that leaves no earlier and arrives no later.
Exit code 1 if a ride is lost or slower.
Lines named in countries.json under operators_file_counts are counted apart: there the operator's own file is meant to replace the other one.
A ride that begins or ends in a country not given may be up to five minutes off: neither file is the one that counts there.
"""
import collections
import glob
import gzip
import json
import os
import re
import sys

import numpy as np

sys.path.insert(0, "prep")
sys.path.insert(0, "walking")
from container import read_container
from country_outlines import mark_countries

arguments, data = sys.argv[1:], "data"
if "--data" in arguments:
    place = arguments.index("--data")
    data = arguments[place + 1]
    del arguments[place:place + 2]
countries = arguments
built = {country: f"{data}/built/native" if country == "germany" else f"{data}/{country}/built" for country in countries}
stations = {country: read_container(f"{built[country]}/stations.raw.bin")[1] for country in countries}
links = [(first, second) for place, second in enumerate(countries) for first in countries[:place] if os.path.exists(f"{data}/{second}/link-{first}/link-stations.bin")]
key = lambda country, station: countries.index(country) << 24 | station
one = {}
for first, second in links:             # a station of a later country is one of an earlier one
    table = read_container(f"{data}/{second}/link-{first}/link-stations.bin")[1]
    for theirs, ours in zip(table["same_second"].tolist(), table["same_first"].tolist()):
        one.setdefault(key(second, theirs), set()).add(key(first, ours))
whole = {}
for station in sorted(one):             # all stations taken for one, over several countries too
    members = {station} | one[station] | set().union(*(whole.get(other, {other}) for other in one[station] | {station}))
    for member in members:
        whole[member] = members
canonical = {station: min(members) for station, members in whole.items()}
code = lambda country, station: canonical.get(key(country, station), key(country, station))
clock = lambda seconds: f"{seconds // 3600}:{seconds % 3600 // 60:02d}"


def name(value):
    table, index = stations[countries[value >> 24]], value & 0xFFFFFF
    return bytes(table["names_utf8"][table["name_offsets"][index]:table["name_offsets"][index + 1]]).decode()


outlines = ",".join(f"{country}={data}/walking/work/germany_land.geojson" if country == "germany" else f"{country}={data}/{country}/work/land.geojson" for country in countries)
THIRD_COUNTRY_SECONDS = 300
home, elsewhere = {}, {}                # in the country itself or in a country that is not among those given
for country in countries:
    where = mark_countries(outlines, stations[country]["latitude_e7"] / 1e7, stations[country]["longitude_e7"] / 1e7)
    elsewhere[country] = ~np.isin(where, countries)
    home[country] = (where == country) | elsewhere[country]


def rides(hops):
    """What may be used of a trip: [(place in the trip, station, departure)], [(place in the trip, station, arrival)]."""
    return ([(place, hop[0], hop[2]) for place, hop in enumerate(hops) if hop[4] & 1], [(place + 1, hop[1], hop[3]) for place, hop in enumerate(hops) if hop[4] & 2])


def unpack(table, start_of, arrival_of, change_of):
    """The trips a link or a group adds, as lists of hops."""
    changes, at, result = {hop: change_of(place) for place, hop in enumerate(table["mismatch_hop"].tolist())}, 0, []
    for number, (moment, count) in enumerate(zip(table["trip_start_time"].tolist(), table["trip_hops"].tolist())):
        trip, station = [], start_of(number)
        for index in range(at, at + count):
            station = changes.get(index, station)
            departure = moment + int(table["hop_dwell"][index])
            moment = departure + int(table["hop_ride"][index])
            trip.append((station, arrival_of(index), departure, moment, int(table["hop_flags"][index])))
            station = trip[-1][1]
        at += count
        result.append(trip)
    return result


def given_up(country, kind, numbers):
    """Those of these trips that countries.json gives up by name, because the operator's own file is the other country's."""
    every = json.load(open("countries.json"))["neighbours"]
    entries = [entry for other in countries if other in every for entry in every[other].get("operators_file_counts", []) if entry["with"] == country]
    if not entries:
        return set()
    facts_file = f"{built[country]}/trip-facts-{kind}.tsv.gz"
    if not os.path.exists(f"{built[country]}/trip-ids-{kind}.txt") and not os.path.exists(facts_file):
        facts_file = f"country-data/{country}/built/trip-facts-{kind}.tsv.gz"                  # finished folders: line and operator stand in the trip facts
    if os.path.exists(facts_file) and not os.path.exists(f"{built[country]}/trip-ids-{kind}.txt"):
        with gzip.open(facts_file, "rt", encoding="utf-8") as handle:
            rows = [row.split("\t") for row in handle.read().rstrip("\n").split("\n")[1:]]
        return {number for number in numbers if any(re.search(entry["line"], rows[number][1]) and re.search(entry["operator"], rows[number][3]) for entry in entries)}
    import duckdb
    names = [line.rstrip("\n").rsplit(",", 3)[0] for line in open(f"{built[country]}/trip-ids-{kind}.txt", encoding="utf-8")][1:]
    database = duckdb.connect(f"{data}/work/feed.duckdb" if country == "germany" else f"{data}/{country}/work/feed.duckdb", read_only=True)
    facts = {trip: (line or "", operator or "") for trip, line, operator in database.execute(
        "SELECT trip_id, route_short_name, agency_name FROM trips JOIN routes USING(route_id) LEFT JOIN agency USING(agency_id) WHERE trip_id IN (SELECT unnest(?))", [[names[number] for number in numbers]]).fetchall()}
    return {number for number in numbers if any(re.search(entry["line"], facts[names[number]][0]) and re.search(entry["operator"], facts[names[number]][1]) for entry in entries)}


bad = 0
for kind in ("weekday", "friday", "saturday", "sunday"):
    closed, added, closed_added = {country: set() for country in countries}, {}, collections.defaultdict(set)
    for first, second in links:
        table = read_container(f"{data}/{second}/link-{first}/link-{kind}.bin")[1]
        closed[first] |= set(table["replaced_first"].tolist())
        closed[second] |= set(table["replaced_second"].tolist())
        of_link = lambda value: code(first, value) if value >= 0 else code(second, -value - 1)
        added[first, second] = unpack(table, lambda number: of_link(int(table["trip_first_station"][number])), lambda index: of_link(int(table["hop_arrival_station"][index])),
                                      lambda place: of_link(int(table["mismatch_station"][place])))
    for path in sorted(glob.glob(f"{data}/groups/*/group.json")) if len(countries) > 2 else ():
        about = json.load(open(path))
        members = about["countries"]
        if not set(members) <= set(countries):
            continue
        table = read_container(f"{os.path.dirname(path)}/group-{kind}.bin")[1]
        for source, trip in zip(table["closed_source"].tolist(), table["closed_trip"].tolist()):
            source = about["sources"][source]
            if isinstance(source, str):
                closed[source].add(trip)
            else:
                closed_added[tuple(source)].add(trip)
        of_group = lambda what, index: code(members[int(table[f"{what}_country"][index])], int(table[f"{what}_station"][index]))
        added[tuple(members)] = unpack(table, lambda number: code(members[int(table["trip_first_country"][number])], int(table["trip_first_station"][number])),
                                       lambda index: of_group("hop_arrival", index), lambda place: of_group("mismatch", place))
    removed, left = {}, []
    tables = {country: np.fromfile(f"{built[country]}/hops-{kind}.bin", dtype="<i4", offset=32).reshape(-1, 6) for country in countries}
    codes = {country: np.array([code(country, station) for station in range(len(home[country]))]) for country in countries}

    def gathered(country, picked):
        result, rows, table = {}, tables[country], codes[country].tolist()
        for row in rows[picked].tolist():
            result.setdefault(row[4], []).append((table[row[0]], table[row[1]], row[2], row[3], row[5]))
        return result
    for country in countries:
        removed[country] = gathered(country, np.isin(tables[country][:, 4], list(closed[country])))
    wanted = np.array(sorted({station for side in removed.values() for trip in side.values() for hop in trip for station in hop[:2]}))
    for country in countries:
        near, rows = np.isin(codes[country], wanted), tables[country]
        trips = np.setdiff1d(np.unique(rows[near[rows[:, 0]] | near[rows[:, 1]], 4]), list(closed[country]))
        left += gathered(country, np.isin(rows[:, 4], trips)).values()
    for origin, trips in added.items():
        left += [trip for number, trip in enumerate(trips) if number not in closed_added[origin]]
    boards, leaves = collections.defaultdict(list), [collections.defaultdict(list) for _ in left]
    for number, trip in enumerate(left):
        on, off = rides(trip)
        for place, station, moment in on:
            boards[station].append((moment, number, place))
        for place, station, moment in off:
            leaves[number][station].append((place, moment))
    for country in countries:
        inside = {code(country, int(station)) for station in np.flatnonzero(home[country])}
        third = {code(country, int(station)) for station in np.flatnonzero(elsewhere[country])}
        lost, looked = [], 0
        named = given_up(country, kind, list(removed[country]))
        if named:
            print(f"{kind}, {country}: {len(named):,} trips given up by name (operators_file_counts), not looked at")
        for number, hops in removed[country].items():
            if number in named:
                continue
            on, off = rides(hops)
            worst = []
            for place, station, departure in on:
                if station not in inside:
                    continue
                options = [(max(0, departure - moment), other, at) for moment, other, at in boards[station] if -7200 <= departure - moment <= 1800]
                for end, target, arrival in off:
                    if end <= place or target not in inside or target == station:
                        continue
                    looked += 1
                    loss = min((max(early, moment - arrival) for early, other, at in options for stop, moment in leaves[other].get(target, ()) if stop > at), default=99999)
                    if loss > (THIRD_COUNTRY_SECONDS if station in third or target in third else 0):
                        worst.append((loss, station, departure, target, arrival))
            if worst:
                lost.append((number, hops, sorted(worst, reverse=True)))
        print(f"{kind}, {country}: {len(removed[country]):,} trips taken out, {looked:,} rides inside the country; trips with a ride lost or slower: {len(lost)}")
        for number, hops, worst in sorted(lost, key=lambda entry: -len(entry[2]))[:15]:
            loss, station, departure, target, arrival = worst[0]
            print(f"    {number}: {name(hops[0][0])} {clock(hops[0][2])} > {name(hops[-1][1])} {clock(hops[-1][3])}, {len(hops) + 1} stops | {len(worst)} rides, "
                  f"{sum(entry[0] == 99999 for entry in worst)} of them gone; e.g. {name(station)} {clock(departure)} > {name(target)} {clock(arrival)}{'' if loss == 99999 else f', {loss} s'}")
        bad += len(lost)
print("trips with a ride lost or slower:", bad)
sys.exit(bad > 0)
