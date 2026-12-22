"""Looks up random trips of the finished files in the published timetable, without any of the preparation code.

  python3 -I countries/british-isles/check_trips.py <built folder> <feed.duckdb> <kind> <date> <how many> <name>=<file.zip> ...

Reads service-day-<kind>.bin byte by byte with its own small reader, takes random trips, finds each by its original id in the
published zip file and compares every call: name of the stop, arrival, departure. Also asks whether the trip runs on the date.
The database is used only to find the original trip id. Stations are merged platforms, so a name must fit the nearest stop within 450 m.
"""
import csv
import datetime
import io
import math
import random
import struct
import subprocess
import sys
import zipfile
import zlib

import duckdb

built, database, kind, date, how_many = sys.argv[1:6]
files = dict(argument.split("=", 1) for argument in sys.argv[6:])


def streams(path):
    data, found = open(path, "rb").read(), {}
    for place in range(struct.unpack_from("<I", data, 12)[0]):
        name, size, sort, _, count, offset, stored = struct.unpack_from("<24sBBHIII", data, 64 + 40 * place)
        letter = {(1, 0): "B", (2, 0): "H", (4, 0): "I", (4, 1): "i"}[size, sort]
        found[name.rstrip(b"\0").decode()] = struct.unpack(f"<{count}{letter}", zlib.decompress(data[offset:offset + stored]))
    return found


day, stations = streams(f"{built}/service-day-{kind}.bin"), streams(f"{built}/stations.bin")
names = bytes(stations["names_utf8"])
name_of = lambda n: names[stations["name_offsets"][n]:stations["name_offsets"][n + 1]].decode()
ids = [line.split(",")[0] for line in open(f"{built}/trip-ids-{kind}.txt")][1:]
starts, total = [], 0
for count in day["trip_hops"]:
    starts.append(total)
    total += count
changes = dict(zip(day["mismatch_hop"], day["mismatch_station"]))
connection = duckdb.connect(database, read_only=True)
random.seed(7)
chosen, source = {}, dict((str(t), (file, original)) for t, file, original in connection.execute("SELECT t, file, source_id FROM trip_source").fetchall())
CLOCK = 3600                                                # our files are on the German clock, the published ones one hour behind
for name in files:
    trips = [n for n in range(len(ids)) if source[ids[n]][0] == name and not source[ids[n]][1].endswith("+") and "#" not in source[ids[n]][1]]
    chosen[name] = random.sample(trips, min(int(how_many), len(trips)))
good = bad = 0
for name, path in files.items():
    wanted = {source[ids[n]][1]: n for n in chosen[name]}
    archive = zipfile.ZipFile(path)
    table = lambda member: csv.DictReader(io.TextIOWrapper(archive.open(member), "utf-8-sig"))
    stops = {row["stop_id"]: row for row in table("stops.txt")}
    service = {row["trip_id"]: row["service_id"] for row in table("trips.txt") if row["trip_id"] in wanted}
    weekday = datetime.datetime.strptime(date, "%Y%m%d").strftime("%A").lower()
    runs = {row["service_id"] for row in table("calendar.txt") if row[weekday] == "1" and row["start_date"] <= date <= row["end_date"]} if "calendar.txt" in archive.namelist() else set()
    for row in table("calendar_dates.txt"):
        if row["date"] == date:
            (runs.add if row["exception_type"] == "1" else runs.discard)(row["service_id"])
    calls = {trip: [] for trip in wanted}
    # grep keeps this fast: only the lines with a wanted trip id are read by Python
    header = next(csv.reader(io.TextIOWrapper(archive.open("stop_times.txt"), "utf-8-sig")))
    lines = subprocess.run(["bash", "-c", 'unzip -p "$0" stop_times.txt | LC_ALL=C grep -F -f <(printf "%s\\n" "$@")', path, *wanted], capture_output=True, text=True).stdout
    for row in csv.DictReader(io.StringIO(lines), header):
        if row["trip_id"] in calls:
            calls[row["trip_id"]].append(row)
    clock = lambda text: CLOCK + sum(int(part) * factor for part, factor in zip(text.split(":"), (3600, 60, 1)))
    for trip, n in wanted.items():
        published = sorted(calls[trip], key=lambda row: int(row["stop_sequence"]))
        at, time, faults = day["trip_first_station"][n], day["trip_start_time"][n], []
        ours = [[at, None, time]]
        for hop in range(starts[n], starts[n] + day["trip_hops"][n]):
            departure = ours[-1][2] if hop == starts[n] else ours[-1][1] + day["hop_dwell"][hop]
            ours[-1][2] = departure
            ours.append([day["hop_arrival_station"][hop], departure + day["hop_ride"][hop], None])
        if service[trip] not in runs:
            faults.append("does not run on this day")
        # every call of ours must stand in the published trip, in order; calls that were merged into one station may be missing
        place = 0
        for station, arrival, departure in ours:
            began = False                                     # the arrival is found; the departure may belong to the next platform of the same station
            while place < len(published):
                row, stop = published[place], stops[published[place]["stop_id"]]
                place += 1
                metres = math.hypot(float(stop["stop_lat"]) - stations["latitude_e7"][station] / 1e7, (float(stop["stop_lon"]) - stations["longitude_e7"][station] / 1e7) * 0.6) * 111195
                if metres > 450:
                    began = False
                    continue
                began = began or arrival is None or clock(row["arrival_time"]) == arrival
                if began and (departure is None or clock(row["departure_time"]) == departure):
                    break
            else:
                faults.append(f"no call at {name_of(station)} {arrival} {departure}")
                break
        missing = len(published) - len(ours)
        good, bad = good + (not faults), bad + bool(faults)
        if faults or n in chosen[name][:2]:
            print(f"{name} {trip}: {name_of(ours[0][0])} {ours[0][2] // 3600:02d}:{ours[0][2] % 3600 // 60:02d} - {name_of(ours[-1][0])} {ours[-1][1] // 3600:02d}:{ours[-1][1] % 3600 // 60:02d}, {len(ours)} calls, {missing} merged:", "; ".join(faults) or "agrees")
print(f"{kind} {date}: {good} of {good + bad} trips agree call by call")
