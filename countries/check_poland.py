"""Compares trips of the finished service days with the timetable files as published, without the code that built them.

  python3 -I countries/check_poland.py <sources.json> <folder with the files> <built folder> [<trips per file and kind of day>]

Reads the files with the standard library only, and unpacks the finished day by the layout in prep/README.md. For every source
it draws trips at random from the finished day and looks up the same trip in the published file: does it run on the date that
was chosen, and are all departure and arrival times and the positions of the stops (within 400 m) the same?
"""
import collections
import csv
import datetime
import gzip
import io
import json
import math
import os
import random
import struct
import sys
import zipfile
import zlib

import numpy as np

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "prep"))
from container import read_container

sources, folder, built = json.load(open(sys.argv[1], encoding="utf-8")), sys.argv[2], sys.argv[3]
each = int(sys.argv[4]) if len(sys.argv) > 4 else 5
random.seed(7)
csv.field_size_limit(1 << 24)
stations = read_container(f"{built}/stations.bin")[1]
place = lambda station: (stations["latitude_e7"][station] / 1e7, stations["longitude_e7"][station] / 1e7)
wanted = collections.defaultdict(list)
for kind in ("weekday", "friday", "saturday", "sunday"):
    day = read_container(f"{built}/service-day-{kind}.bin")[1]
    ids = [line.split("\t")[0] for line in gzip.open(f"{built}/trip-facts-{kind}.tsv.gz", "rt", encoding="utf-8")][1:]
    starts = np.r_[0, np.cumsum(day["trip_hops"].astype(int))]
    assert len(ids) == len(day["trip_hops"]) and not len(day["mismatch_hop"])
    of_source = collections.defaultdict(list)
    for number, trip in enumerate(ids):
        of_source[trip.split(":", 1)[0]].append(number)
    for source, numbers in of_source.items():
        for number in random.sample(numbers, min(each, len(numbers))):
            station, moment, calls = int(day["trip_first_station"][number]), int(day["trip_start_time"][number]), []
            for hop in range(starts[number], starts[number + 1]):
                leave = moment + int(day["hop_dwell"][hop])
                calls.append((station, leave, leave + int(day["hop_ride"][hop]), int(day["hop_arrival_station"][hop])))
                station, moment = calls[-1][3], calls[-1][2]
            wanted[source].append((kind, ids[number].split(":", 1)[1], calls))


def table(archive, name):
    found = [entry for entry in archive.namelist() if entry.rsplit("/", 1)[-1] == name + ".txt"]
    return csv.DictReader(io.TextIOWrapper(archive.open(found[0]), "utf-8-sig", newline=""), skipinitialspace=True) if found else []


def clock(text):
    parts = [int(part) for part in text.split(":")]
    return parts[0] * 3600 + parts[1] * 60 + parts[2]


good, bad, skipped = collections.Counter(), [], 0
for source in sources:
    if source["id"] not in wanted:
        continue
    archive = zipfile.ZipFile(f"{folder}/{source['file']}/gtfs.zip")
    ids = {trip.split("@")[0] for _, trip, _ in wanted[source["id"]]}
    service = {row["trip_id"].replace(",", ";"): row["service_id"] for row in table(archive, "trips") if row["trip_id"].replace(",", ";") in ids}
    stops = {row["stop_id"]: row for row in table(archive, "stops")}
    calendar = {row["service_id"]: row for row in table(archive, "calendar") if row["service_id"] in set(service.values())}
    changes = {(row["service_id"], row["date"]): row["exception_type"] for row in table(archive, "calendar_dates") if row["service_id"] in set(service.values())}
    events = collections.defaultdict(list)
    for row in table(archive, "stop_times"):
        trip = row["trip_id"].replace(",", ";")
        if trip in ids and row["departure_time"]:
            events[trip].append((clock(row["arrival_time"]), clock(row["departure_time"]), row["stop_id"]))
    for kind, trip, calls in wanted[source["id"]]:
        if "@" in trip:                                       # written out from a frequency: has no times of its own in the file
            skipped += 1
            continue
        date = source["days"][kind]
        weekday = datetime.datetime.strptime(date, "%Y%m%d").strftime("%A").lower()
        row = calendar.get(service[trip])
        runs = bool(row) and row["start_date"] <= date <= row["end_date"] and row[weekday] == "1"
        change = changes.get((service[trip], date))
        runs = change == "1" or runs and change != "2"
        departures, arrivals = collections.defaultdict(list), collections.defaultdict(list)
        for arrival, departure, stop in events[trip]:
            spot = (float(stops[stop]["stop_lat"]), float(stops[stop]["stop_lon"]))
            departures[departure].append(spot)
            arrivals[arrival].append(spot)
        near = lambda spots, station: any(math.hypot((spot[0] - place(station)[0]) * 111195, (spot[1] - place(station)[1]) * 111195 * math.cos(math.radians(spot[0]))) < 400 for spot in spots)
        wrong = [call for call in calls if not (near(departures[call[1]], call[0]) and near(arrivals[call[2]], call[3]))]
        if runs and not wrong:
            good[source["id"]] += 1
        else:
            bad.append((source["id"], kind, trip, "does not run that day" if not runs else f"{len(wrong)} of {len(calls)} rides differ, first {wrong[0]}"))
print(f"{sum(good.values()):,} trips of {len(good)} files are the same as published; {len(bad)} differ; {skipped} come from a frequency")
for entry in bad[:40]:
    print(" ", *entry)
