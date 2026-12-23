"""Places that a country's Monday-to-Thursday day leaves without any way out, although their line runs on another ordinary day from Monday to Thursday.

  python3 -I checks/other_days.py <country> <folder with <source>.zip> [cleared] [--holidays 20270106,...] [--weeks 3] [--land <land.geojson>] [--write]

Reads the published files with their whole calendars (countries/<country>-sources.json); the built days hold one date only. "cleared": only sources marked cleared.
Stops belong together when a vehicle links them or they lie within 1 km. Looked at is every group apart from the largest that another ordinary day links to the largest, or that has a vehicle on another ordinary day and none on
ours. The lines that call there take as few such days as possible, the nearest first, at most MOST_DAYS_AWAY days off: "line_days" in the source list. With --write they are put in
there; those of an earlier run are taken out first. prep/line_days.py says what the programs do with them: a line without a trip on our day takes all of
that date; one that runs on our day keeps its trips and gets only those of that date that call at the place.
Counted is only what calls at the place: on at least DAYS_A_WEEK days of an ordinary week, one of them Monday to Thursday, and on two such dates or more.
Services on request with fixed times in the file count as scheduled (decision of 20 December 2026), those without times do not. Community buses count like
any other line; the report names those it knows by the words in COMMUNITY. School buses (route type 712) stay out.
21 December to 6 January never counts as ordinary, as weekend trains run daily then. Only a file that ends by 6 January may use these days; it is named.
Places outside the country are left out with --land.
Coaches (route types 200 to 299, and the lines a source names under "coaches") are listed with the days on which they run and
never moved here: a step shared by all countries adds them where a place would otherwise have none.
One day per file ("days" of the source); operators with days of their own inside a file have to be looked at by hand.
AFTER the days change: compare the walks with the earlier build, as stops with their first trips push others out of the tiles' lists (walking/keep_earlier_walks.py).
The rule: DECISIONS.md, 23 December 2026, "A place with no other way out gets the nearest day with service".
"""
import argparse
import csv
import datetime
import io
import json
import math
import re
import zipfile

import numpy as np
import shapely
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.spatial import cKDTree

DAYS_A_WEEK, MOST_DAYS_AWAY, WALK_KM = 3, 14, 1.0
COMMUNITY = re.compile(r"b(ü|ue)rger(bus|rufauto|mobil|auto)|community|buurtbus|falubusz|tanyabusz|n(ä|ae)rtrafik|dial.?a.?ride", re.I)
SCHOOL = "712"
christmas = lambda day: day.month == 12 and day.day >= 21 or day.month == 1 and day.day <= 6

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
sizes = []
centre_of, covered, named, short_files = {}, {}, {}, []
stop_ids, patterns, days_of = [], {}, {}       # patterns: line -> [(service, stops)]; days_of: (source, service) -> the days on which it runs

for source in sources:
    first = len(places)
    archive = zipfile.ZipFile(f"{options.folder}/{source['name']}.zip")
    files = {name.rsplit("/", 1)[-1]: name for name in archive.namelist()}            # some lie in a folder
    table = lambda name: csv.DictReader(io.TextIOWrapper(archive.open(files[name]), "utf-8-sig")) if name in files else iter(())
    chosen = source.get("days", {}).get("weekday") or listed["days"]["weekday"]
    centre = centre_of[source["name"]] = day_of(chosen.split("/")[-1 if source.get("trains") else 0])
    number = {}
    for stop in table("stops.txt"):
        number[stop["stop_id"]] = len(places)
        places.append((float(stop["stop_lat"] or 0), float(stop["stop_lon"] or 0))), names.append(stop["stop_name"]), stop_ids.append(stop["stop_id"])
    sizes.append(len(places) - sum(sizes))
    agencies = source.get("only_agencies")
    routes = {route["route_id"]: route for route in table("routes.txt") if not agencies or route.get("agency_id") in agencies}
    operators = {agency.get("agency_id"): agency["agency_name"] for agency in table("agency.txt")}
    calendar, changes = list(table("calendar.txt")), {}
    last = max((service["end_date"] for service in calendar), default="")
    for change in table("calendar_dates.txt"):
        last = max(last, change["date"]) if change["exception_type"] == "1" else last
        changes.setdefault(change["date"], {})[change["service_id"]] = change["exception_type"] == "1"

    def running(day):
        text, column = text_of(day), day.strftime("%A").lower()
        services = {service["service_id"] for service in calendar if service[column] == "1" and service["start_date"] <= text <= service["end_date"]}
        for service, runs in changes.get(text, {}).items():
            services.add(service) if runs else services.discard(service)
        return services

    assert last, f"{source['name']}: no calendar in the file"
    # Christmas to Epiphany: weekend trains run daily then (Slovakia: Banská Štiavnica, Tatranská Lomnica)
    ends_early = last <= f"{centre.year + (centre.month == 12)}0106"
    if ends_early:
        short_files.append(f"{source['name']} (ends {last})")
    # a file that ends early may end before our day; back to 14 December, for the last ordinary week
    earliest = min(-7, (datetime.date(centre.year - (centre.month < 12), 12, 14) - centre).days) if ends_early else -7
    span = [centre + datetime.timedelta(step) for step in range(earliest - 6, 7 * options.weeks + 14)]
    services = {day: running(day) for day in span}
    covered[source["name"]] = span[0], min(span[-1], day_of(last))
    ordinary = [day for day in span if earliest <= (day - centre).days <= 7 * options.weeks and day.weekday() < 4 and day != centre
                and text_of(day) not in free and (ends_early or not christmas(day))]
    trips = {trip["trip_id"]: (trip["route_id"], trip["service_id"]) for trip in table("trips.txt") if trip["route_id"] in routes}
    calls = {}
    for call in table("stop_times.txt"):
        if call["trip_id"] in trips:
            if call["arrival_time"].strip() or call["departure_time"].strip():        # only fixed times count
                calls.setdefault(call["trip_id"], []).append((int(call["stop_sequence"]), number[call["stop_id"]]))
    pairs_of, services_of = {}, {}
    for trip, visited in calls.items():
        way = [stop for _, stop in sorted(visited)]
        pairs_of.setdefault(trips[trip], set()).update((a, b) for a, b in zip(way, way[1:]) if a != b)
        services_of.setdefault(trips[trip][0], set()).add(trips[trip][1])
    for (route, service), pairs in pairs_of.items():
        line = source["name"], route
        patterns.setdefault(line, []).append((service, {stop for pair in pairs for stop in pair}))
        days_of[source["name"], service] = {day for day in span if service in services[day]}
        if service in services[centre]:
            ours |= pairs
        for day in ordinary:
            if service in services[day]:
                step = (day - centre).days
                other.setdefault(step, set()).update(pairs)
                for pair in pairs:
                    running_there.setdefault((step, pair), set()).add(line)
    for route, own in services_of.items():
        text = " ".join(filter(None, (routes[route].get("route_short_name"), routes[route].get("route_long_name"), operators.get(routes[route].get("agency_id")) or (list(operators.values())[0] if len(operators) == 1 else ""))))
        if routes[route]["route_type"] == SCHOOL:
            named[source["name"], route] = "school bus"
        elif COMMUNITY.search(text):
            named[source["name"], route] = "community bus"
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




def days_at(line, there):
    """All days looked at on which the line calls at one of these stops."""
    return {day for service, stops in patterns[line] if stops & there for day in days_of[line[0], service]}


def ordinary_week(line, runs, day):
    """The days, 0 to 6, out of runs in the nearest week without Christmas or a public holiday; in the week of the day if there is none."""
    monday = day - datetime.timedelta(day.weekday())
    weeks = [[monday + datetime.timedelta(7 * step + more) for more in range(7)] for step in range(-6, 7)]
    begins, ends = covered[line[0]]
    weeks = [week for week in weeks if begins <= week[0] and week[-1] <= ends and not any(christmas(one) or text_of(one) in free for one in week)]
    week = min(weeks, key=lambda week: abs((week[0] - monday).days), default=[monday + datetime.timedelta(more) for more in range(7)])
    return [more for more, one in enumerate(week) if one in runs]


group, main = groups(ours)
wider = {step: groups(ours | pairs) for step, pairs in other.items()}
served = np.zeros(len(spot), bool)
served[[stop for pair in ours for stop in pair]] = True
take, rare, abroad, nothing = {}, [], 0, []       # take: line -> {date: stops of the places}
moved, waiting = [], []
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
    fits, reasons = {}, {}
    for step, (apart, lines) in better.items():
        for line in lines:
            day, runs = centre_of[line[0]] + datetime.timedelta(step), days_at(line, there)
            week = ordinary_week(line, runs, day)
            dates = sum(line in entry[1] for entry in better.values())
            reasons[line, step] = week, [reason for reason, holds in (
                (f"fewer than {DAYS_A_WEEK} days a week", len(week) < DAYS_A_WEEK), ("not from Monday to Thursday in an ordinary week", bool(week) and week[0] > 3), ("on one date only", dates < 2),
                (f"more than {MOST_DAYS_AWAY} days from ours", abs(step) > MOST_DAYS_AWAY),
                ("school bus", named.get(line) == "school bus")) if holds]
            if not reasons[line, step][1]:
                fits.setdefault(step, (apart, set()))[1].add(line)
    # the nearest day with a line that may be moved; without one, the nearest day of all is named
    chosen = fits or better
    step = min(chosen, key=lambda step: (chosen[step][0], abs(step), step))
    waiting.append((members, there, fits, reasons, {line: step for line in chosen[step][1]}, {line: {other for other in chosen if chosen[other][0] == chosen[step][0] and line in chosen[other][1]} for line in chosen[step][1]}))
# As few dates as possible for each line, the nearest among equals: a boat that serves four places on three weekdays would otherwise sail three times as often
for line in {line for entry in waiting if entry[2] for line in entry[4]}:
    left = [entry for entry in waiting if entry[2] and line in entry[4]]
    while left:
        best = min({step for entry in left for step in entry[5][line]}, key=lambda step: (-sum(step in entry[5][line] for entry in left), abs(step), step))
        for entry in left:
            if best in entry[5][line]:
                entry[4][line] = best
        left = [entry for entry in left if best not in entry[5][line]]
four_days = {name: {day_of(text) for value in {**listed["days"], **next(source for source in sources if source["name"] == name).get("days", {})}.values() for text in value.split("/")} for name in centre_of}
for members, there, fits, reasons, step_of, _ in waiting:
    empty = not any(days_at(line, there) & four_days[line[0]] for line in patterns)
    for line, step in sorted(step_of.items()):
        day = centre_of[line[0]] + datetime.timedelta(step)
        week, against = reasons[line, step]
        first = min(days_at(line, there))
        text = (f"  {spot[members[0], 0]:.4f},{spot[members[0], 1]:.4f} {names[members[0]]} ({len(members)} stops): {line[0]} {line_of[line]} ({line[1]}), {text_of(day)}, calls there "
                + (" ".join("Mon Tue Wed Thu Fri Sat Sun".split()[more] for more in week) or "on no day of an ordinary week")
                + ("; the line also runs on our day" if centre_of[line[0]] in days_at(line, set(numbers.tolist())) else "") + (f"; {named[line]}" if named.get(line) == "community bus" else "")
                + ("; NO TRIP THERE ON ANY OF OUR FOUR DAYS" if empty else "") + (f", THE LINE'S FIRST ONE IS ON {text_of(first)}: a season that begins later?" if first > max(four_days[line[0]]) else ""))
        if not fits:
            rare.append(text + "; " + ", ".join(against))
        else:
            moved.append(text)
            take.setdefault(line, {}).setdefault(day, set()).update(there)
print(f"{options.country}: {len(take)} lines take another day from Monday to Thursday, because a place has no way out on ours")
print("\n".join(moved) if moved else "", end="\n" if moved else "")
print(f"{len(rare)} left as they are, each with the reason")
print("\n".join(rare) if rare else "", end="\n" if rare else "")
print(f"files that end by 6 January, so that days of the holidays had to count: {', '.join(short_files) or 'none'}")
print(f"places abroad, left to their own country: {abroad}; apart from the rest on every ordinary day looked at: {', '.join(nothing) or 'none'}")
some = []
for line in coaches:
    monday = centre_of[line[0]] - datetime.timedelta(centre_of[line[0]].weekday())
    days = [monday + datetime.timedelta(more) in week_of[line] for more in range(4)]
    if 0 < sum(days) < 4:
        some.append(f"  {line[0]} {line_of[line]} ({line[1]}): " + ", ".join(name for name, runs in zip(("Monday", "Tuesday", "Wednesday", "Thursday"), days) if runs))
print(f"coach lines: {len(coaches)}; on some of the four days only: {len(some)}")
print("\n".join(some) if some else "", end="\n" if some else "")
first_of = {}
for source in sources:
    first_of[source["name"]] = sum(sizes[:len(first_of)]), sum(sizes[:len(first_of) + 1])


def places_of(source, stops):
    """The stop_ids of the place in this source, of those that its trips call at."""
    low, high = first_of[source]
    return sorted(stop_ids[stop] for stop in stops if low <= stop < high)


if options.write:
    for source in sources:
        source.pop("line_days", None)
        lines = {}
        for line, dates in sorted(take.items()):
            if line[0] != source["name"]:
                continue
            # a line without a trip on our day takes all of the date for most stops; everything else is added for the stops of the place alone
            whole = None if centre_of[line[0]] in days_at(line, set(numbers.tolist())) else min(dates, key=lambda day: (-len(dates[day]), abs((day - centre_of[line[0]]).days), day))
            what = [text_of(whole)] if whole else []
            what += [{"date": text_of(day), "stops": places_of(line[0], dates[day])} for day in sorted(dates) if day != whole]
            lines[line[1]] = what[0] if len(what) == 1 else what
        if lines:
            source["line_days"] = {"weekday": lines}
    with open(list_file, "w", encoding="utf-8") as handle:
        json.dump(listed, handle, ensure_ascii=False, indent=1)
        handle.write("\n")
