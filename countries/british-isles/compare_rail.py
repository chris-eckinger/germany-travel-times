"""Compares two rail timetables (GTFS) train by train on one date. For checking read_network_rail.py; only on one's own machine.

  python3 -I countries/british-isles/compare_rail.py <first.zip> <second.zip> <date> [<operators to leave out, e.g. LT,TW>]

Trip ids of both start with the train's UID. Calls are compared by timing point and by public arrival and departure to the minute.
"""
import csv
import datetime
import io
import sys
import zipfile
from collections import Counter

date, left_out = sys.argv[3], set(sys.argv[4].split(",")) if len(sys.argv) > 4 else set()
weekday = datetime.datetime.strptime(date, "%Y%m%d").strftime("%A").lower()


def read(path):
    with zipfile.ZipFile(path) as archive:
        def rows(table):
            return csv.DictReader(io.TextIOWrapper(archive.open(f"{table}.txt"), "utf-8-sig")) if f"{table}.txt" in archive.namelist() else ()
        active = {row["service_id"] for row in rows("calendar") if row["start_date"] <= date <= row["end_date"] and row[weekday] == "1"}
        for row in rows("calendar_dates"):
            if row["date"] == date:
                (active.add if row["exception_type"] == "1" else active.discard)(row["service_id"])
        platform = {row["stop_id"]: row["platform_code"] for row in rows("stops")}
        uid = {row["trip_id"]: (row["trip_id"][:6], row["route_id"][:2]) for row in rows("trips") if row["service_id"] in active and row["route_id"][:2] not in left_out}
        calls = {trip: [] for trip in uid}
        for row in rows("stop_times"):
            if row["trip_id"] in calls:
                stop = row["stop_id"]
                calls[row["trip_id"]].append((int(row["stop_sequence"]), stop[4:].removesuffix(platform[stop]), row["arrival_time"][:5], row["departure_time"][:5], platform[stop], row["pickup_type"] != "1", row["drop_off_type"] != "1"))
    trains = {}
    for trip, (name, operator) in uid.items():
        assert name not in trains, f"{name} runs twice on {date}"
        trains[name] = (operator, [call[1:] for call in sorted(calls[trip])])
    return trains


first, second = read(sys.argv[1]), read(sys.argv[2])
both = first.keys() & second.keys()
print(f"{date}: {len(first):,} and {len(second):,} trains, {len(both):,} in both")
for text, missing, source in (("only in the first", first.keys() - second.keys(), first), ("only in the second", second.keys() - first.keys(), second)):
    print(f"{text}: {len(missing):,} {Counter(source[name][0] for name in missing).most_common(12)} {sorted(missing)[:5]}")
for text, columns in (("the same points", slice(0, 1)), ("and the same times", slice(0, 3)), ("and the same platforms", slice(0, 4)), ("and the same boarding rights", slice(0, 6))):
    other = [name for name in both if [call[columns] for call in first[name][1]] != [call[columns] for call in second[name][1]]]
    print(f"{text}: {len(both) - len(other):,}; different, for example: {sorted(other)[:5]}")
