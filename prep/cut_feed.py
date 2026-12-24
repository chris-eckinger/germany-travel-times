"""Cuts a few lines out of a large timetable file (GTFS), so that add_lines.py can read them in a minute.

  python3 -I prep/cut_feed.py <timetable.zip> <settings of add_lines.py> <small timetable.zip>

The settings name the lines as "line/operator" in "lines". Route ids beginning with one of the entries of "leave_routes" stay out (another country's lines in a neighbour's
file). Everything else is copied as it is; shapes and transfers are left out.
"""
import csv
import io
import json
import sys
import zipfile

source, settings_path, target = sys.argv[1:4]
settings = json.load(open(settings_path, encoding="utf-8"))
wanted, foreign = set(settings["lines"]), tuple(settings.get("leave_routes", []))
archive = zipfile.ZipFile(source)
read = lambda name: csv.DictReader(io.TextIOWrapper(archive.open(name), "utf-8-sig", newline=""))
agencies = {row["agency_id"]: " ".join(row["agency_name"].split()) for row in read("agency.txt")}
found = {}
for row in read("routes.txt"):
    line = f"{row['route_short_name'] or row.get('route_long_name', '')}/{agencies[row['agency_id']]}"
    if line in wanted and not (foreign and row["route_id"].startswith(foreign)):
        found[row["route_id"]] = line
assert set(found.values()) == wanted, f"not in the file: {sorted(wanted - set(found.values()))}"
trips = {row["trip_id"]: row["service_id"] for row in read("trips.txt") if row["route_id"] in found}
services, stops = set(trips.values()), set()
with zipfile.ZipFile(target, "w", zipfile.ZIP_DEFLATED) as out:
    def copy(name, keep):
        with archive.open(name) as raw, out.open(name, "w", force_zip64=True) as handle:
            text = io.TextIOWrapper(raw, "utf-8-sig", newline="")
            rows, written = csv.reader(text), io.TextIOWrapper(handle, "utf-8", newline="")
            heading = next(rows)
            writer, count = csv.writer(written), 0
            writer.writerow(heading)
            for values in rows:
                if keep(dict(zip(heading, values))):
                    writer.writerow(values)
                    count += 1
            written.flush()
            written.detach()
        print(f"{name}: {count:,}")

    def called(row):
        if row["trip_id"] in trips:
            stops.add(row["stop_id"])
            return True

    copy("agency.txt", lambda row: True)
    copy("routes.txt", lambda row: row["route_id"] in found)
    copy("trips.txt", lambda row: row["trip_id"] in trips)
    copy("stop_times.txt", called)
    stops |= {row["parent_station"] for row in read("stops.txt") if row["stop_id"] in stops and row.get("parent_station")}
    copy("stops.txt", lambda row: row["stop_id"] in stops)
    copy("calendar.txt", lambda row: row["service_id"] in services)
    copy("calendar_dates.txt", lambda row: row["service_id"] in services)
