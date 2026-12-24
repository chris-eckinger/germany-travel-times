"""Compares trips added by missing_trips.py with their source, and looks for trips that are now there twice.

  python3 -I prep/check_added_trips.py <built folder> <settings.json> <timetable.zip> [<how many>]      (default 20, chosen at random with a fixed seed)

Reads the source on its own, without missing_trips.py: is the trip's service running on each of the days, are all stops within 260 m of the file's,
are the times the same to the second. Doubles: another trip of the finished day calls within 350 m and two minutes of the start, the middle and the end of an added one."""
import collections
import csv
import datetime
import io
import json
import math
import os
import random
import re
import sys
import zipfile

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import numpy as np
from scipy.spatial import cKDTree

from built_trips import KINDS, WEEK, Built

folder, settings_path, zip_path = sys.argv[1:4]
number = int(sys.argv[4]) if len(sys.argv) > 4 else 20
settings = json.load(open(settings_path, encoding="utf-8"))
built, archive = Built(folder), zipfile.ZipFile(zip_path)
table = lambda name: csv.DictReader(io.TextIOWrapper(archive.open(name), "utf-8-sig", newline=""))
mark = settings["prefix"] + ":"
clock = lambda text: sum(int(part) * factor for part, factor in zip(text.split(":"), (3600, 60, 1)))
days = collections.defaultdict(dict)
for kind in KINDS:
    day = built.days[kind][1]
    begins, trip_of, arrives = built.times(kind)
    facts = [fact.split("\t") for fact in built.facts[kind]]
    added = [trip for trip, fact in enumerate(facts) if fact[0].startswith(mark)]
    station = np.r_[day["hop_arrival_station"], day["trip_first_station"]].astype(int)
    owner = np.r_[trip_of, np.arange(len(facts))]
    scale = np.array([111195.0, 111195.0 * 0.63]) / 350
    tree = cKDTree(np.c_[built.latitude[station] * scale[0], built.longitude[station] * scale[1], np.r_[arrives, day["trip_start_time"]] / 120])
    twice = []
    for trip in added:
        hops = slice(int(begins[trip]), int(begins[trip]) + int(day["trip_hops"][trip]))
        ways = [int(day["trip_first_station"][trip])] + day["hop_arrival_station"][hops].tolist()
        times = [int(day["trip_start_time"][trip])] + arrives[hops].tolist()
        days[facts[trip][0][len(mark):]][kind] = (ways, times)
        common = None
        for call in (0, len(ways) // 2, -1):
            near = set(owner[tree.query_ball_point([built.latitude[ways[call]] * scale[0], built.longitude[ways[call]] * scale[1], times[call] / 120], 1.0, p=np.inf)].tolist())
            common = near if common is None else common & near
        others = sorted(common - {trip})
        if others:
            twice.append(f"{facts[trip][1]}/{facts[trip][3]} = {facts[others[0]][1]}/{facts[others[0]][3]}")
    ticket = int(day["trip_deutschlandticket"][added].sum())
    print(f"{kind}: {len(added)} added, Deutschlandticket on {ticket}; also there as another trip: {len(twice)} {dict(collections.Counter(twice).most_common(8))}", flush=True)

plain = lambda name: re.sub(r"#\d+$", "", name)                          # a trip in parts: "<trip>", "<trip>#2"; some files have # in ids of their own
wanted = set(days) | set(map(plain, days))
known = {row["trip_id"]: (row["service_id"], row["route_id"]) for row in table("trips.txt") if row["trip_id"] in wanted}
origin = {name: name if name in known else plain(name) for name in days}
chosen = random.Random(20261224).sample(sorted(set(origin.values())), min(number, len(set(origin.values()))))
service = {trip: known[trip] for trip in chosen}
calendar = {row["service_id"]: row for row in table("calendar.txt")}
exceptions = {(row["service_id"], row["date"]): row["exception_type"] for row in table("calendar_dates.txt")}
stops = {row["stop_id"]: row for row in table("stops.txt")}
lines = {row["route_id"]: row["route_short_name"] for row in table("routes.txt")}
calls = collections.defaultdict(list)
reader = csv.reader(io.TextIOWrapper(archive.open("stop_times.txt"), "utf-8-sig", newline=""))
at = {name: place for place, name in enumerate(next(reader))}
for row in reader:
    if row[at["trip_id"]] in service:
        calls[row[at["trip_id"]]].append((int(row[at["stop_sequence"]]), row[at["stop_id"]], clock(row[at["arrival_time"]]), clock(row[at["departure_time"]])))
good = 0
for trip in chosen:
    faults, notes, visits, runs = [], [], sorted(calls[trip]), set()
    for kind, date in settings["dates"].items():
        row = calendar.get(service[trip][0])
        on = bool(row) and row["start_date"] <= date <= row["end_date"] and row[WEEK[datetime.datetime.strptime(date, "%Y%m%d").weekday()]] == "1"
        if {"1": True, "2": False}.get(exceptions.get((service[trip][0], date)), on):
            runs.add(kind)
    pieces = [name for name in days if origin[name] == trip]
    have = {kind for name in pieces for kind in days[name]}
    if have - runs:
        faults.append(f"on days it does not run: {sorted(have - runs)}")
    if runs - have:
        notes.append(f"runs on {sorted(runs - have)} too, left out there")
    for name in pieces:
        position, worst, late = 0, 0.0, 0
        for place, second in zip(*next(iter(days[name].values()))):
            gaps = [(math.hypot(built.latitude[place] - float(stops[stop]["stop_lat"]), (built.longitude[place] - float(stops[stop]["stop_lon"])) * 0.63) * 111195, min(abs(second - arrive), abs(second - leave)), index)
                    for index, (_, stop, arrive, leave) in enumerate(visits) if index >= position]
            gap = min(gaps, key=lambda entry: (entry[1] + entry[0] / 5, entry[2]), default=(9e9, 999999, position))
            position, worst, late = gap[2] + 1, max(worst, gap[0]), max(late, gap[1])
        if worst > 260 or late:
            faults.append(f"{name}: farthest stop {worst:.0f} m, largest time difference {late:.0f} s")
    good += not faults
    print(f"  {lines[service[trip][1]]} {stops[visits[0][1]]['stop_name']} {visits[0][3] // 3600:02}:{visits[0][3] % 3600 // 60:02} - {stops[visits[-1][1]]['stop_name']}, {len(visits)} calls, {len(pieces)} part(s), {sorted(have)}: {'; '.join(faults + notes) or 'same'}")
print(f"{good} of {len(chosen)} trips as in the source")
