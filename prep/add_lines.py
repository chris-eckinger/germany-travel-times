"""Adds lines that are missing in a country's timetable file from the open file of a transport association, on the country's finished files.

  python3 -I prep/add_lines.py <built folder> <settings.json> <district outlines.geojson> <timetable.zip> [<output folder>]

Without <output folder> only the table of lines is printed: what the association's file has in the districts, and how much of it we have.

 1. Lines. A line (number and operator) is looked at if at least half of its calls lie in the districts of the settings, or if it is named there
    ("lines"). Trains are never taken.
 2. Doubles. A trip is one of ours if a single trip of the same day calls within DOUBLE_METRES and DOUBLE_SECONDS of at least DOUBLE_SHARE of its calls.
    If half of the trips of a line are ours, the line is in the country's file already and none of its trips is taken; of a line that is
    missing in part, the trips we have are left out. A line
    whose trips we have at slightly other times (LOOSE_SECONDS) is another edition of a line of ours: not taken either, unless named in "take".
 3. Stations. A stop joins our station of the same name within SAME_NAME_METRES, or else the nearest one within SAME_PLACE_METRES. All
    others become stations of their own, one per stop of the association's file, behind the last number. No station of ours changes its number or place.
 4. Places and times. The rules of wrong_places.py: trips on demand that list a whole area get times that can be driven, and so do single impossible rides.

The country's own file can be read too, for a place that has no other way out on our day: "prefix": "", "lines": [...], "through": [<station ids>] and the date
of the nearest ordinary day; its stations are ours by their id. The same for a line whose way back has ended in the file while the way there goes on:
its lines in "lines" and "take", the nearest day of the same kind on which both ways run, and in "not_from" the names of the stops where the way there begins.

A ship is only compared with ships: both landings of a ferry can lie within DOUBLE_METRES of one bus stop. "no_ticket": lines on which the Deutschlandticket does not hold.

Settings: {"prefix": "mvv", "districts": [...], "dates": {"weekday": "20270113", ...}, "take": ["line/operator"], "leave": ["line/operator"], "lines": [...],
"stations": {"<stop of the file>": "<station id of ours>"}}; a kind of day without a date stays as it is. Station ids of new stations are "<prefix>:<stop>", trip ids "<prefix>:<trip>".
The changed files are stations.bin, station-ids.txt, service-day-<kind>.bin and trip-facts-<kind>.tsv.gz. New stations need walks, links and groups made again.
"""
import collections
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import numpy as np
import shapely
from scipy.spatial import cKDTree

from built_trips import KINDS, Built, Timetable, add_trips

DOUBLE_METRES, DOUBLE_SECONDS, DOUBLE_SHARE, LOOSE_SECONDS = 350, 60, 0.8, 600
built_folder, settings_path, outlines_path, timetable_path = sys.argv[1:5]
output = sys.argv[5] if len(sys.argv) > 5 else None
settings = json.load(open(settings_path, encoding="utf-8"))
built = Built(built_folder)
latitude, longitude = built.latitude, built.longitude
timetable = Timetable(timetable_path, settings["dates"], lambda line, operator, _: bool(settings.get("districts")) or f"{line}/{operator}" in settings["lines"])
stops, parent, trips, calls = timetable.stops, timetable.parent, timetable.trips, timetable.calls

# 1. the lines of the districts
wanted = set(settings.get("districts", []))
outlines = [shapely.geometry.shape(entry["geometry"]) for entry in json.load(open(outlines_path, encoding="utf-8"))["features"] if entry["properties"]["name"] in wanted] if wanted else []
assert len(outlines) == len(wanted), "a district has no outline"
ids = list(stops)
points = np.array([stops[stop][1:] for stop in ids])
inside = np.zeros(len(ids), dtype=bool)
for outline in outlines:
    inside |= shapely.contains_xy(outline, points[:, 1], points[:, 0])
inside = dict(zip(ids, inside.tolist()))
line_of = {trip: timetable.line(trip) for trip in trips}
share = collections.defaultdict(lambda: [0, 0])
for trip, visits in calls.items():
    share[line_of[trip]][0] += sum(inside.get(visit[0], False) for visit in visits)
    share[line_of[trip]][1] += len(visits)
chosen = {line for line, (here, everywhere) in share.items() if 2 * here >= everywhere and here} if outlines else set()
chosen |= set(settings.get("lines", []))
unknown = [line for name in ("take", "leave", "lines", "no_ticket") for line in settings.get(name, []) if line not in share]
assert not unknown, f"lines named in the settings but not in the file: {unknown}"
through = set(settings.get("through", []))
not_from = set(settings.get("not_from", []))
fresh = {trip: calls[trip] for trip in calls if line_of[trip] in chosen and (not through or any(parent[visit[0]] in through for visit in calls[trip])) and stops[calls[trip][0][0]][0] not in not_from}

# 2. doubles, day by day
metres = np.array([111195.0, 111195.0 * np.cos(np.radians(np.median([stops[visit[0]][1] for visits in fresh.values() for visit in visits])))])
table_of_lines = collections.defaultdict(lambda: {"trips": collections.Counter(), "ours": 0, "loose": 0, "all": 0, "names": collections.Counter()})
low, high = np.min([stops[visit[0]][1:] for visits in fresh.values() for visit in visits], axis=0) - 0.01, np.max([stops[visit[0]][1:] for visits in fresh.values() for visit in visits], axis=0) + 0.01
near_by = (latitude > low[0]) & (latitude < high[0]) & (longitude > low[1]) & (longitude < high[1])
double, matched, all_ours = set(), collections.defaultdict(lambda: collections.defaultdict(set)), collections.Counter()
for kind in KINDS:
    day = built.days[kind][1]
    line_of_ours = built.lines(kind)
    all_ours.update(line_of_ours)
    begins, trip_of, arrives = built.times(kind)
    where = day["hop_arrival_station"]
    kept, first = np.flatnonzero(near_by[where]), np.flatnonzero(near_by[day["trip_first_station"]])
    station, moment, owner = np.r_[where[kept], day["trip_first_station"][first]], np.r_[arrives[kept], day["trip_start_time"][first]], np.r_[trip_of[kept], first]
    scale = metres / DOUBLE_METRES
    ours = np.c_[latitude[station] * scale[0], longitude[station] * scale[1], moment / DOUBLE_SECONDS]
    ship = np.array([fact.split("\t")[4] == "4" for fact in built.facts[kind]])
    trees = {"ours": cKDTree(ours), "loose": cKDTree(ours * [1, 1, DOUBLE_SECONDS / LOOSE_SECONDS])}
    for trip, visits in fresh.items():
        if kind not in trips[trip][1]:
            continue
        entry = table_of_lines[line_of[trip]]
        entry["trips"][kind] += 1
        entry["all"] += 1
        by_ship = timetable.routes[trips[trip][0]][2] in (4, 1000, 1200)
        places = np.array([[stops[visit[0]][1] * scale[0], stops[visit[0]][2] * scale[1], visit[1] / DOUBLE_SECONDS] for visit in visits])
        for name, tree in trees.items():
            found = collections.Counter()
            for hits in tree.query_ball_point(places * ([1, 1, 1] if name == "ours" else [1, 1, DOUBLE_SECONDS / LOOSE_SECONDS]), 1.0, p=np.inf):
                found.update(set(owner[hits][ship[owner[hits]] == by_ship].tolist()))
            if found:
                best, number = found.most_common(1)[0]
                if number >= DOUBLE_SHARE * len(visits):
                    entry[name] += 1
                    if name == "ours":
                        double.add((trip, kind))
                        matched[line_of[trip]][line_of_ours[best]].add((kind, best))
                    if name == "loose":
                        entry["names"][line_of_ours[best]] += 1
taken, leave, take = set(), set(settings.get("leave", [])), set(settings.get("take", []))
print("line/operator | trips Mon-Thu, Fri, Sat, Sun | share of calls in the districts | ours to the minute | ours within ten minutes, as | verdict")
for line, entry in sorted(table_of_lines.items()):
    verdict = "left out by name" if line in leave else "taken by name" if line in take else "ours already" if 2 * entry["ours"] >= entry["all"] else "another edition of ours" if 2 * entry["loose"] >= entry["all"] else "MISSING"
    if verdict in ("taken by name", "MISSING"):
        taken.add(line)
    here, everywhere = share[line]
    print(f"{line} | {[entry['trips'][kind] for kind in KINDS]} | {here / everywhere:.0%} | {entry['ours'] / entry['all']:.0%} | {entry['loose'] / entry['all']:.0%} {dict(entry['names'].most_common(2)) or ''} | {verdict}")
    if line in taken and matched[line]:
        print("    also in our file:", "; ".join(f"{ours} {len(found)} of {all_ours[ours]} trips" for ours, found in matched[line].items()))
fresh = {trip: visits for trip, visits in fresh.items() if line_of[trip] in taken}
chosen = {trip: [kind for kind in trips[trip][1] if (trip, kind) not in double] for trip in fresh}
print(f"{len(taken)} lines missing, {[sum(kind in kinds for kinds in chosen.values()) for kind in KINDS]} trips on the four days")
if output:
    add_trips(built, timetable, chosen, output, settings["prefix"], settings.get("stations", {}), lambda trip: int(line_of[trip] not in settings.get("no_ticket", [])))
