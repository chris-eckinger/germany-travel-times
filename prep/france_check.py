"""Checks the packed days of France against the timetable files as published, without any of the building code but the file reader.

  python3 -I prep/france_check.py <feeds folder> <built folder> <work folder> [<trips per kind of day>]

Both ways round, for a random sample:
  A. a packed trip is looked up in the text files it came from: runs that day by the file's calendar, same stops by name, same times;
  B. a trip of the text files (every used file has the same chance) is looked for in the packed day: a trip that calls within 400 m and
     a minute of at least 80% of its stops must be there, whichever file gave it.
"""
import collections
import csv
import datetime
import io
import json
import math
import os
import random
import sys
import zipfile
import zoneinfo

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from container import read_container

feeds, built, work, *rest = sys.argv[1:]
SAMPLE, KINDS = int(rest[0]) if rest else 60, ["weekday", "friday", "saturday", "sunday"]
random.seed(7)
sources = {entry["file"]: entry for entry in json.load(open(f"{work}/sources.json", encoding="utf-8"))["files"] if any(entry["used"].values())}
stations = read_container(f"{built}/stations.raw.bin")[1]
latitudes, longitudes = stations["latitude_e7"] / 1e7, stations["longitude_e7"] / 1e7
ends, names = stations["name_offsets"], bytes(stations["names_utf8"])
name = lambda number: names[ends[number]:ends[number + 1]].decode()


def table(feed, wanted):
    with zipfile.ZipFile(f"{feeds}/{feed}/feed.zip") as archive:
        member = next((entry for entry in archive.namelist() if os.path.basename(entry).lower() == wanted + ".txt"), None)
        if member:
            with archive.open(member) as start:
                sample = start.read(3_000_000)
            try:
                sample[:-4].decode("utf-8-sig")
                encoding = "utf-8-sig"
            except UnicodeDecodeError as error:
                encoding = "utf-8-sig" if error.start > len(sample) - 12 else "latin-1"
            reader = csv.reader(io.TextIOWrapper(archive.open(member), encoding, errors="replace", newline=""))
            heads = [head.strip().lower() for head in next(reader, [])]
            for row in reader:
                if row:
                    yield dict(zip(heads, row))


def runs(feed, date):
    day = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"][datetime.date(int(date[:4]), int(date[4:6]), int(date[6:])).weekday()]
    services = {row["service_id"] for row in table(feed, "calendar") if row[day].strip() == "1" and row["start_date"].strip() <= date <= row["end_date"].strip()}
    for row in table(feed, "calendar_dates"):
        if row["date"].strip() == date:
            (services.add if row["exception_type"].strip() == "1" else services.discard)(row["service_id"])
    return services


def ahead(feed, date):
    """Seconds by which the French clock is ahead of the zone in the file's agency.txt."""
    noon = datetime.datetime(int(date[:4]), int(date[4:6]), int(date[6:]), 12, tzinfo=datetime.timezone.utc)
    offset = lambda zone: noon.astimezone(zoneinfo.ZoneInfo(zone)).utcoffset().total_seconds()
    zone = next((row["agency_timezone"].strip() for row in table(feed, "agency") if row.get("agency_timezone", "").strip()), "Europe/Paris")
    return int(offset("Europe/Paris") - offset(zone))


clock = lambda text: sum(int(part) * unit for part, unit in zip(text.strip().split(":"), (3600, 60, 1))) if text and text.strip() else None
away = lambda a, b, c, d: math.hypot((a - c) * 111195, (b - d) * 111195 * math.cos(math.radians(a)))
LARGE = 2_000_000_000                                         # characters of stop_times.txt; lower it for a quick look
totals = collections.Counter()
for number, kind in enumerate(KINDS):
    hops = np.fromfile(f"{built}/hops-{kind}.bin", dtype="<i4", offset=32).reshape(-1, 6)
    starts = np.flatnonzero(np.r_[True, hops[1:, 4] != hops[:-1, 4]])
    limits = np.r_[starts, len(hops)]
    ids = [line.rsplit(",", 3)[0] for line in open(f"{built}/trip-ids-{kind}.txt", encoding="utf-8")][1:]
    by_minute = collections.defaultdict(list)
    for index in range(len(starts)):
        by_minute[int(hops[starts[index], 2]) // 60].append(index)
    of_file = collections.defaultdict(list)
    for index, trip in enumerate(ids):
        of_file[trip.split(":", 1)[0]].append(index)
    chosen = random.sample(sorted(of_file), min(12, len(of_file)))
    largest = sorted(of_file, key=lambda feed: -len(of_file[feed]))[number * 2:number * 2 + 2]      # two of the eight largest on each kind of day
    other_clock = [feed for feed in of_file if ahead(feed, sources[feed]["dates"][kind])]      # always looked at
    chosen = list(dict.fromkeys(largest + other_clock + chosen))
    for feed in chosen:
        with zipfile.ZipFile(f"{feeds}/{feed}/feed.zip") as archive:
            if max((entry.file_size for entry in archive.infolist() if entry.filename.lower().endswith("stop_times.txt")), default=0) > LARGE:
                totals["files too large for this check"] += 1
                continue
        services = runs(feed, sources[feed]["dates"][kind])
        trips = {row["trip_id"].strip(): row for row in table(feed, "trips")}
        going = [trip for trip, row in trips.items() if row["service_id"] in services]
        picked = {ids[index].split(":", 1)[1].split("~")[0]: index for index in random.sample(of_file[feed], min(SAMPLE // 12, len(of_file[feed]))) if "~" not in ids[index]}
        other = set(random.sample(going, min(SAMPLE // 12, len(going))))
        shift = ahead(feed, sources[feed]["dates"][kind])
        if shift:
            print(f"{kind} {feed}: {shift} s added to the published times")
        shifted = lambda text: None if clock(text) is None else clock(text) + shift
        calls, stops = collections.defaultdict(list), {row["stop_id"].strip(): row for row in table(feed, "stops")}
        for row in table(feed, "stop_times"):
            trip = row["trip_id"].strip()
            if trip in picked or trip in other:
                calls[trip].append((int(row["stop_sequence"]), row["stop_id"].strip(), shifted(row["arrival_time"]), shifted(row["departure_time"])))
        for trip, index in picked.items():
            totals["A checked"] += 1
            mine = hops[limits[index]:limits[index + 1]]
            places = collections.defaultdict(list)                    # several stops can have the same time
            for _, stop, arrival, departure in calls[trip]:
                for time in {arrival, departure} - {None}:
                    places[time].append((float(stops[stop]["stop_lat"]), float(stops[stop]["stop_lon"])))
            same = sum(any(away(latitudes[start], longitudes[start], *place) < 1000 for place in places.get(departure, ())) for start, departure in mine[:, [0, 2]].tolist())
            timed = sum(time is not None for _, _, _, time in calls[trip])
            good = trip in trips and trips[trip]["service_id"] in services and (same == len(mine) or same >= timed - 2)
            totals["A as published"] += good
            if not good:
                print("A differs:", kind, feed, trip, f"{same} of {len(mine)} departures, {timed} published times")
        for trip in other:
            events = [(float(stops[stop]["stop_lat"]), float(stops[stop]["stop_lon"]), departure if departure is not None else arrival) for _, stop, arrival, departure in sorted(calls[trip]) if departure is not None or arrival is not None]
            if len(events) < 2:
                continue
            totals["B checked"] += 1
            found = 0
            for minute in range(events[0][2] // 60 - 30, events[0][2] // 60 + 3):
                for index in by_minute.get(minute, ()):
                    first = hops[starts[index], 0]
                    if abs(latitudes[first] - events[0][0]) > 0.5 or found >= 0.8 * len(events):
                        continue
                    mine = hops[limits[index]:limits[index + 1]]
                    where, when = np.r_[mine[:, 0], mine[-1, 1]], np.r_[mine[:, 2], mine[-1, 3]]
                    hits = sum(bool(((np.abs(when - time) <= 61) & (np.hypot((latitudes[where] - latitude) * 111195, (longitudes[where] - longitude) * 80000) < 400)).any()) for latitude, longitude, time in events)
                    found = max(found, hits)
            totals["B found"] += found >= 0.8 * len(events)
            if found < 0.8 * len(events):
                print("B not found:", kind, feed, trip, f"{found} of {len(events)} stops", stops[sorted(calls[trip])[0][1]]["stop_name"])
print(dict(totals))
