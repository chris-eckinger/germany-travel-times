"""Names areas that nearly lose a kind of day: a timetable is probably missing there. Takes seconds, searches nothing, and stops nothing.

  python3 -I checks/service_by_day.py <country> <built folder> [<answers file>]

Counts the stops vehicles make per area of about 10 km (0.1 by 0.16 degrees) on each kind of day, from the finished files. Each area it names needs one
line in the answers file (countries/service-by-day.txt): country, area as printed, "real" or "gap", and why, with tabs between. Areas without a line come first
in the report. Idea and limits: ideas/medical-imaging on its own branch, 23 December 2026; it found Grimsby and Cleethorpes nearly empty on Friday.
"""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "prep"))

import numpy as np

from container import read_container

KINDS = ["weekday", "friday", "saturday", "sunday"]
country, built = sys.argv[1:3]
answers_file = sys.argv[3] if len(sys.argv) > 3 else "countries/service-by-day.txt"
answers = {}
if os.path.exists(answers_file):
    for line in open(answers_file, encoding="utf-8"):
        if line.strip() and not line.startswith("#"):
            of, area, answer, why = line.rstrip("\n").split("\t")
            assert answer in ("real", "gap"), line
            answers[of, area] = f"{answer}: {why}"
_, stations = read_container(f"{built}/stations.bin")
names, offsets = stations["names_utf8"].tobytes(), stations["name_offsets"].tolist()
north, east = np.round(stations["latitude_e7"] / 1e6).astype(int), np.round(stations["longitude_e7"] / 1.6e6).astype(int)
made = []
for kind in KINDS:
    _, day = read_container(f"{built}/service-day-{kind}.bin")
    made.append(sum(np.bincount(day[name], minlength=len(north)) for name in ("hop_arrival_station", "trip_first_station")))
made = np.array(made)
areas, inside = np.unique(np.stack([north, east], axis=1), axis=0, return_inverse=True)
inside = inside.ravel()
stops = np.array([np.bincount(inside, row) for row in made]).astype(int)
week, friday, weekend = stops[0], stops[1], stops[2:].max(axis=0)
tests = [("nothing Monday to Thursday, some at the weekend", (week == 0) & (weekend >= 4)),
         ("Monday to Thursday below 70% of the better weekend day", (week > 0) & (week < 0.7 * weekend) & (weekend >= 100)),
         ("Friday below half of Monday to Thursday, or the reverse", (np.minimum(week, friday) < 0.5 * np.maximum(week, friday)) & (np.maximum(week, friday) >= 100)),
         ("nothing at the weekend, 200 or more in the week", (weekend == 0) & (week >= 200))]
open_lines, answered = [], []
for what, found in tests:
    for area in sorted(np.flatnonzero(found), key=lambda number: -stops[:, number].max()):
        busiest = max(np.flatnonzero(inside == area), key=lambda station: made[:, station].max())
        place = f"{areas[area][0] / 10:.1f},{areas[area][1] * 0.16:.2f}"
        line = f"  {place}  {names[offsets[busiest]:offsets[busiest + 1]].decode()}: {what}; stops made {' '.join(map(str, stops[:, area]))}"
        (answered if (country, place) in answers else open_lines).append(line + (f"  [{answers[country, place]}]" if (country, place) in answers else ""))
print(f"{country}: {len(areas)} areas, stops made {dict(zip(KINDS, stops.sum(axis=1).tolist()))}; {len(open_lines)} areas without an answer, {len(answered)} answered")
print(*open_lines, *answered, sep="\n")
