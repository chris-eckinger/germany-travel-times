"""Ferries that no timetable file has: turns the hours on their operators' own pages into a small timetable file (GTFS) for add_lines.py.

  python3 -I prep/ferries_by_hand.py countries/<country>-ferries.json <timetable.zip>
  python3 -I prep/add_lines.py <built folder> countries/<country>-ferries.json <district outlines, not read> <timetable.zip> <output folder>

"ferries" in the settings: {"line", "source", "crossing": minutes, "landings": [[name, latitude, longitude], [...]], "days": {"weekday" or "weekday friday" ...: [departures at the
first landing, departures at the second]}, "guessed": what the page does not say}. Departures: "5:15" is one, "7:45-20:15/30" is every 30 minutes, first and last included.
A landing at a stop of ours is named in "stations" ("<line>:0" or "<line>:1": station id); every other landing becomes a station of its own and gets its walks on real paths
(harbour_walks.py). The operator stands in the file as OPERATOR, so that nobody takes the hours for a published timetable file.
"""
import csv
import io
import json
import re
import sys
import zipfile

OPERATOR = "Fähren (Aushang)"
settings_path, target = sys.argv[1:]
settings = json.load(open(settings_path, encoding="utf-8"))


def minutes(text):
    hour, minute = text.split(":")
    return int(hour) * 60 + int(minute)


def departures(entries):
    times = set()
    for entry in entries:
        first, last, step = re.fullmatch(r"(\d+:\d\d)(?:-(\d+:\d\d)/(\d+))?", entry).groups()
        if last:
            assert (minutes(last) - minutes(first)) % int(step) == 0, f"{entry} does not end on a departure"
        times |= set(range(minutes(first), minutes(last or first) + 1, int(step or 1)))
    return sorted(times)


tables = {"agency.txt": [["agency_id", "agency_name"], ["f", OPERATOR]], "routes.txt": [["route_id", "agency_id", "route_short_name", "route_type"]], "stops.txt": [["stop_id", "stop_name", "stop_lat", "stop_lon", "parent_station"]],
          "trips.txt": [["route_id", "service_id", "trip_id"]], "stop_times.txt": [["trip_id", "stop_sequence", "stop_id", "arrival_time", "departure_time"]], "calendar_dates.txt": [["service_id", "date", "exception_type"]]}
tables["calendar_dates.txt"] += [[kind, date, "1"] for kind, date in settings["dates"].items()]
clock = lambda moment: f"{moment // 60:02d}:{moment % 60:02d}:00"
for ferry in settings["ferries"]:
    line, crossing = ferry["line"], ferry["crossing"]
    assert f"{line}/{OPERATOR}" in settings["lines"], line
    tables["routes.txt"].append([line, "f", line, "4"])
    tables["stops.txt"] += [[f"{line}:{side}", *landing, f"{line}:{side}"] for side, landing in enumerate(ferry["landings"])]
    kinds = [kind for names in ferry["days"] for kind in names.split()]
    assert sorted(kinds) == sorted(settings["dates"]), f"{line}: days missing or named twice"
    for names, sides in ferry["days"].items():
        for kind in names.split():
            for side, entries in enumerate(sides):
                for moment in departures(entries):
                    trip = f"{line}:{kind}:{side}:{moment}"
                    tables["trips.txt"].append([line, kind, trip])
                    tables["stop_times.txt"] += [[trip, "1", f"{line}:{side}", clock(moment), clock(moment)], [trip, "2", f"{line}:{1 - side}", clock(moment + crossing), clock(moment + crossing)]]
            print(line, kind, [len(departures(entries)) for entries in sides])
with zipfile.ZipFile(target, "w", zipfile.ZIP_DEFLATED) as archive:
    for name, rows in tables.items():
        text = io.StringIO()
        csv.writer(text).writerows(rows)
        archive.writestr(name, text.getvalue())
