#!/usr/bin/env python3
"""Keeps the change times a country's feed gives (transfers.txt), by our station numbers. The site does not use them yet.

  build_change_times.py <timetable.zip> <feed.duckdb> <output file>       <name>=<zip>,<name>=<zip>,... for a country of several files

One row per pair of stations (the same one twice: a change at that station), sorted. Where several stops of a station
have different values, the smallest and the largest are kept. 65535 stands for "no number given" (a timed change).
Entries that hold only for certain lines or trips follow in streams of their own (special_...), with the feed's ids as text:
one line per entry, "from line<tab>to line<tab>from trip<tab>to trip". "No change possible" and in-seat entries are left out and counted.
"""
import collections
import csv
import io
import os
import sys
import zipfile

import duckdb
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from container import write_container

NO_NUMBER = 65535
IDS = ("from_route_id", "to_route_id", "from_trip_id", "to_trip_id")
timetable, database, output = sys.argv[1:4]
connection = duckdb.connect(database, read_only=True)
index_of = dict(connection.execute("SELECT stop_id, station_index FROM stop_station JOIN stations USING (station_id)").fetchall())
values, special, left_out = collections.defaultdict(set), [], collections.Counter()
feeds = [(name + ":", path) for name, path in (entry.split("=", 1) for entry in timetable.split(","))] if "=" in timetable else [("", timetable)]
for prefix, path in feeds:                              # the ids carry the same prefix as in load_feed.py
    with zipfile.ZipFile(path) as archive:
        if "transfers.txt" not in archive.namelist():
            continue
        for row in csv.DictReader(io.TextIOWrapper(archive.open("transfers.txt"), "utf-8-sig")):
            start, end = index_of.get(prefix + row["from_stop_id"]), index_of.get(prefix + row["to_stop_id"])
            seconds = row.get("min_transfer_time")
            seconds = int(seconds) if seconds else NO_NUMBER
            if row.get("transfer_type") not in ("", "0", "1", "2", None):
                left_out[f"type {row['transfer_type']}"] += 1
            elif seconds == 0 and start == end:                 # no time given, not a change without a walk (Chapois, border points)
                left_out["0 seconds inside one station"] += 1
            elif start is None or end is None:
                left_out["stop without service on our days"] += 1
            elif any(row.get(field) for field in IDS):
                special.append((start, end, seconds, "\t".join(row.get(field) or "" for field in IDS)))
            else:
                values[start, end].add(seconds)
special.sort()
pairs = sorted(values)
size = write_container(output, "change-times", {
    "station_from": np.array([pair[0] for pair in pairs], dtype="<i4"), "station_to": np.array([pair[1] for pair in pairs], dtype="<i4"),
    "smallest": np.array([min(values[pair]) for pair in pairs], dtype="<u2"), "largest": np.array([max(values[pair]) for pair in pairs], dtype="<u2"),
    "special_from": np.array([entry[0] for entry in special], dtype="<i4"), "special_to": np.array([entry[1] for entry in special], dtype="<i4"),
    "special_seconds": np.array([entry[2] for entry in special], dtype="<u2"),
    "special_ids_utf8": np.frombuffer("\n".join(entry[3] for entry in special).encode(), dtype="<u1")}, True)
print(f"change times: {len(pairs):,} pairs of stations, {sum(a == b for a, b in pairs):,} of them one station; "
      f"{sum(len(values[pair]) > 1 for pair in pairs):,} with different values; {len(special):,} entries for certain lines or trips; left out: {dict(left_out)}; {size:,} bytes")
