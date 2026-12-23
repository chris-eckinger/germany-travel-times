"""Places that a country's Monday-to-Thursday day leaves without any way out, although their line runs on another ordinary day from Monday to Thursday.

  python3 -I checks/other_days.py <country> <folder with <source>.zip> [cleared] [--holidays 20270106,...] [--weeks 3] [--land <land.geojson>] [--write]

Reads the published files with their whole calendars (countries/<country>-sources.json); the built days hold one date only. "cleared": only sources marked cleared.
Stops belong together when a vehicle links them or they lie within 1 km. Looked at is every group apart from the largest that another ordinary day links to the
largest, or that has a vehicle on another ordinary day and none on ours. Its lines take the nearest such day: "line_days" in the source list, which
prep/load_sources.py follows. With --write they are put in there; those of an earlier run are taken out first.
Not taken, only named: lines that run on fewer than DAYS_A_WEEK days of that week ("not on this day" is true for them), and places outside the country (--land).
Coaches (route types 200 to 299, and the lines a source names under "coaches") are listed with the days on which they run and
never moved here: a step shared by all countries adds them where a place would otherwise have none.
The rule: DECISIONS.md, 23 December 2026, "A place with no other way out gets the nearest day with service".
"""
import argparse
import csv
import datetime
import io
import json
import math
import zipfile

import numpy as np
import shapely
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.spatial import cKDTree

DAYS_A_WEEK, WALK_KM = 4, 1.0

arguments = argparse.ArgumentParser()
arguments.add_argument("country"), arguments.add_argument("folder"), arguments.add_argument("only", nargs="?")
arguments.add_argument("--holidays", default=""), arguments.add_argument("--weeks", type=int, default=3)
arguments.add_argument("--land"), arguments.add_argument("--write", action="store_true"), arguments.add_argument("--list")
options = arguments.parse_args()
list_file = options.list or f"countries/{options.country}-sources.json"
listed = json.load(open(list_file, encoding="utf-8"))
sources = [source for source in listed["sources"] if options.only != "cleared" or source["cleared"]]
day_of = lambda text: datetime.date(int(text[:4]), int(text[4:6]), int(text[6:]))
text_of = lambda day: day.strftime("%Y%m%d")
free = set(options.holidays.split(","))
places, names = [], []
ours, other = set(), {}                       # links between stops: on our day; by distance in days from our day
running_there, line_of, week_of, coaches = {}, {}, {}, []
centre_of = {}

for source in sources:
    first = len(places)
    archive = zipfile.ZipFile(f"{options.folder}/{source['name']}.zip")
    table = lambda name: csv.DictReader(io.TextIOWrapper(archive.open(name), "utf-8-sig")) if name in archive.namelist() else iter(())
    chosen = source.get("days", {}).get("weekday") or listed["days"]["weekday"]
    centre = centre_of[source["name"]] = day_of(chosen.split("/")[-1 if source.get("trains") else 0])
    number = {}
    for stop in table("stops.txt"):
        number[stop["stop_id"]] = len(places)
        places.append((float(stop["stop_lat"] or 0), float(stop["stop_lon"] or 0))), names.append(stop["stop_name"])
    agencies = source.get("only_agencies")
    routes = {route["route_id"]: route for route in table("routes.txt") if not agencies or route.get("agency_id") in agencies}
    calendar, changes = list(table("calendar.txt")), {}
    for change in table("calendar_dates.txt"):
        changes.setdefault(change["date"], {})[change["service_id"]] = change["exception_type"] == "1"

    def running(day):
        text, column = text_of(day), day.strftime("%A").lower()
        services = {service["service_id"] for service in calendar if service[column] == "1" and service["start_date"] <= text <= service["end_date"]}
        for service, runs in changes.get(text, {}).items():
            services.add(service) if runs else services.discard(service)
        return services

    # from a week before our day. Christmas to Epiphany is not ordinary: weekend trains run daily then (Slovakia: Banská Štiavnica, Tatranská Lomnica)
    span = [centre + datetime.timedelta(step) for step in range(-13, 7 * options.weeks + 14)]
    services = {day: running(day) for day in span}
    ordinary = [day for day in span if -7 <= (day - centre).days <= 7 * options.weeks and day.weekday() < 4 and day != centre
                and text_of(day) not in free and not (day.month == 12 and day.day >= 21 or day.month == 1 and day.day <= 6)]
    trips = {trip["trip_id"]: (trip["route_id"], trip["service_id"]) for trip in table("trips.txt") if trip["route_id"] in routes}
    calls = {}
    for call in table("stop_times.txt"):
        if call["trip_id"] in trips:
            calls.setdefault(call["trip_id"], []).append((int(call["stop_sequence"]), number[call["stop_id"]]))
    pairs_of, services_of = {}, {}
    for trip, visited in calls.items():
        way = [stop for _, stop in sorted(visited)]
        pairs_of.setdefault(trips[trip], set()).update((a, b) for a, b in zip(way, way[1:]) if a != b)
        services_of.setdefault(trips[trip][0], set()).add(trips[trip][1])
    for (route, service), pairs in pairs_of.items():
        line = source["name"], route
        if service in services[centre]:
            ours |= pairs
        for day in ordinary:
            if service in services[day]:
                step = (day - centre).days
                other.setdefault(step, set()).update(pairs)
                for pair in pairs:
                    running_there.setdefault((step, pair), set()).add(line)
    for route, own in services_of.items():
        line_of[source["name"], route] = routes[route].get("route_short_name") or routes[route].get("route_long_name") or route
        week_of[source["name"], route] = {day for day in span if own & services[day]}
        if 200 <= int(routes[route]["route_type"]) < 300 or {route, routes[route].get("route_short_name")} & set(source.get("coaches", [])):
            coaches.append((source["name"], route))

spot = np.array(places)
flat = np.c_[spot[:, 0], spot[:, 1] * math.cos(math.radians(np.median(spot[:, 0])))] * 111.2
used = np.zeros(len(spot), bool)
used[[stop for pairs in [ours, *other.values()] for pair in pairs for stop in pair]] = True
numbers = np.flatnonzero(used)
walks = numbers[cKDTree(flat[numbers]).query_pairs(WALK_KM, output_type="ndarray")]
inside = np.ones(len(spot), bool)
if options.land:
    land = json.load(open(options.land, encoding="utf-8"))
    shapes = [shapely.geometry.shape(part["geometry"]) for part in land["features"]] if "features" in land else [shapely.geometry.shape(land.get("geometry", land))]
    inside = shapely.contains_xy(shapely.union_all(shapes), spot[:, 1], spot[:, 0])


def groups(pairs):
    both = np.concatenate([np.array(sorted(pairs), dtype=np.int64).reshape(-1, 2), walks])
    group = connected_components(coo_matrix((np.ones(len(both)), (both[:, 0], both[:, 1])), (len(spot), len(spot))), directed=False)[1]
    return group, np.bincount(group[numbers]).argmax()


group, main = groups(ours)
wider = {step: groups(ours | pairs) for step, pairs in other.items()}
served = np.zeros(len(spot), bool)
served[[stop for pair in ours for stop in pair]] = True
take, rare, abroad, nothing = {}, [], 0, []
for one in np.unique(group[numbers]):
    members = numbers[group[numbers] == one]
    if one == main:
        continue
    there = set(members.tolist())
    # the days that help: linked to the largest group, or any vehicle where there is none on ours
    better = {}
    for step, pairs in other.items():
        linked = (wider[step][0][members] == wider[step][1]).any()
        if linked or not served[members].any():
            lines = {line for pair in pairs - ours if there & set(pair) for line in running_there[step, pair]} - set(coaches)
            if lines:
                better[step] = not linked, lines
    if not better:
        nothing.append(names[members[0]])
        continue
    if not inside[members].any():
        abroad += 1
        continue
    step = min(better, key=lambda step: (better[step][0], abs(step), step))
    for line in sorted(better[step][1]):
        day = centre_of[line[0]] + datetime.timedelta(step)
        monday = day - datetime.timedelta(day.weekday())
        in_week = sum(monday + datetime.timedelta(more) in week_of[line] for more in range(7))
        text = f"  {spot[members[0], 0]:.4f},{spot[members[0], 1]:.4f} {names[members[0]]} ({len(members)} stops): {line[0]} {line_of[line]}, {text_of(day)}, {in_week} days in that week"
        if in_week < DAYS_A_WEEK:
            rare.append(text)
        else:
            old = take.get(line)
            if not old or abs((day - centre_of[line[0]]).days) < abs((old[0] - centre_of[line[0]]).days):
                take[line] = day, text
print(f"{options.country}: {len(take)} lines take another day from Monday to Thursday, because a place has no way out on ours")
for day, text in take.values():
    print(text)
print(f"{len(rare)} left as they are, because the line runs on fewer than {DAYS_A_WEEK} days a week")
print("\n".join(rare) if rare else "", end="\n" if rare else "")
print(f"places abroad, left to their own country: {abroad}; apart from the rest on every ordinary day looked at: {', '.join(nothing) or 'none'}")
some = []
for line in coaches:
    monday = centre_of[line[0]] - datetime.timedelta(centre_of[line[0]].weekday())
    days = [monday + datetime.timedelta(more) in week_of[line] for more in range(4)]
    if 0 < sum(days) < 4:
        some.append(f"  {line[0]} {line_of[line]} ({line[1]}): " + ", ".join(name for name, runs in zip(("Monday", "Tuesday", "Wednesday", "Thursday"), days) if runs))
print(f"coach lines: {len(coaches)}; on some of the four days only: {len(some)}")
print("\n".join(some) if some else "", end="\n" if some else "")
if options.write:
    for source in sources:
        source.pop("line_days", None)
        lines = {line[1]: text_of(day) for line, (day, _) in sorted(take.items()) if line[0] == source["name"]}
        if lines:
            source["line_days"] = {"weekday": lines}
    with open(list_file, "w", encoding="utf-8") as handle:
        json.dump(listed, handle, ensure_ascii=False, indent=1)
        handle.write("\n")
