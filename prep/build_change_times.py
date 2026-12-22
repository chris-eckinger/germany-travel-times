#!/usr/bin/env python3
"""Keeps the change times a country's feed gives (transfers.txt), by our station numbers. The site does not use them yet.

  build_change_times.py <timetable.zip> <feed.duckdb> <output file>

One row per pair of stations (the same one twice: a change at that station), sorted. Where several stops of a station
have different values, the smallest and the largest are kept. 65535 stands for "no number given" (a timed change).
Entries that hold only for certain lines or trips are left out and counted, and so are "no change possible" and in-seat ones.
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
timetable, database, output = sys.argv[1:4]
connection = duckdb.connect(database, read_only=True)
index_of = dict(connection.execute("SELECT stop_id, station_index FROM stop_station JOIN stations USING (station_id)").fetchall())
values, left_out = collections.defaultdict(set), collections.Counter()
with zipfile.ZipFile(timetable) as archive:
    if "transfers.txt" in archive.namelist():
        for row in csv.DictReader(io.TextIOWrapper(archive.open("transfers.txt"), "utf-8-sig")):
            start, end = index_of.get(row["from_stop_id"]), index_of.get(row["to_stop_id"])
            if any(row.get(field) for field in ("from_route_id", "to_route_id", "from_trip_id", "to_trip_id")):
                left_out["only for certain lines or trips"] += 1
            elif row.get("transfer_type") not in ("", "0", "1", "2", None):
                left_out[f"type {row['transfer_type']}"] += 1
            elif start is None or end is None:
                left_out["stop without service on our days"] += 1
            else:
                seconds = row.get("min_transfer_time")
                values[start, end].add(int(seconds) if seconds else NO_NUMBER)
pairs = sorted(values)
size = write_container(output, "change-times", {
    "station_from": np.array([pair[0] for pair in pairs], dtype="<i4"), "station_to": np.array([pair[1] for pair in pairs], dtype="<i4"),
    "smallest": np.array([min(values[pair]) for pair in pairs], dtype="<u2"), "largest": np.array([max(values[pair]) for pair in pairs], dtype="<u2")}, True)
print(f"change times: {len(pairs):,} pairs of stations, {sum(a == b for a, b in pairs):,} of them one station; "
      f"{sum(len(values[pair]) > 1 for pair in pairs):,} with different values; left out: {dict(left_out)}; {size:,} bytes")
