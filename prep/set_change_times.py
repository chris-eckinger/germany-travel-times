"""Adds the change times to a built stations file: change_row (one row number per station) and change_rows (four numbers per row).

Usage: python3 -I prep/set_change_times.py <country> <database_file> <folder of the stations file> [<change-times.bin>]

Run after build_stations.py and select_service_days.py (and, for a neighbouring country, build_change_times.py). Where the
country gives a change time for a station (the station to itself in change-times.bin, the largest one if its stops differ), that
holds. Otherwise the scheme in change_scheme.py does. A country can have at most 200 different rows.
Prints the stations with an extra, largest first: read them, a wrong size shows there (a closed station, a split one).
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import duckdb
import numpy as np

from change_scheme import BUS, LARGE_EXTRA, LARGEST_EXTRA, PARTS, TRAIN, mode_sql, own_row, row_of
from container import read_container, write_container

NO_NUMBER = 65535
country, database_file, folder = sys.argv[1:4]
own_file = sys.argv[4] if len(sys.argv) > 4 else None
connection = duckdb.connect(database_file, read_only=True)
connection.execute("PRAGMA memory_limit='4GB'")
connection.execute("PRAGMA threads=2")
header, streams = read_container(f"{folder}/stations.raw.bin")
station_count = len(streams["latitude_e7"])
sizes = connection.execute(
    f"""SELECT i.station_index, any_value(i.stop_name), count(DISTINCT s.stop_id), count(DISTINCT s.trip_id)
        FROM stop_times s JOIN service_day_trips d ON d.trip_id = s.trip_id AND d.kind = 'weekday'
        JOIN trips t ON t.trip_id = s.trip_id JOIN routes r USING(route_id)
        JOIN stop_station p ON p.stop_id = s.stop_id JOIN stations i USING(station_id)
        WHERE {mode_sql(country)} = {TRAIN} GROUP BY i.station_index""").fetchall()
# a country whose timetable names no platforms: the number counted from OpenStreetMap (count_platforms.py)
if connection.execute("SELECT count(*) FROM duckdb_tables() WHERE table_name = 'station_platforms'").fetchall()[0][0]:
    counted = dict(connection.execute("SELECT i.station_index, p.platforms FROM station_platforms p JOIN stations i USING(station_id)").fetchall())
    sizes = [(index, name, max(platforms, counted.get(index, 0)), trains) for index, name, platforms, trains in sizes]
station_rows = [row_of(0, 0)] * station_count
for index, name, platforms, trains in sizes:
    station_rows[index] = row_of(platforms, trains)
own = 0
if own_file:
    table = read_container(own_file)[1]
    for start, end, seconds in zip(table["station_from"].tolist(), table["station_to"].tolist(), table["largest"].tolist()):
        if start == end and seconds != NO_NUMBER:
            station_rows[start] = own_row(seconds)
            own += 1
rows = sorted(set(station_rows))
assert len(rows) <= 200, "too many different change times"
number_of = {row: number for number, row in enumerate(rows)}
streams["change_row"] = np.array([number_of[row] for row in station_rows], dtype="<u1")
streams["change_rows"] = np.array(rows, dtype="<i4").reshape(-1)
for name, packed in (("stations.bin", True), ("stations.raw.bin", False)):
    write_container(f"{folder}/{name}", "stations", streams, packed, station_count=station_count)
print(f"{country}: change times for {station_count:,} stations, {own:,} of them the country's own; {len(rows)} different rows")
for label, extra in (("largest", LARGEST_EXTRA), ("large", LARGE_EXTRA)):
    chosen = sorted((row for row in sizes if station_rows[row[0]][3] == extra), key=lambda row: -row[3])
    print(f"{label} ({len(chosen)}), trains and platforms: " + ", ".join(f"{name} {trains}/{platforms}" for _, name, platforms, trains in chosen))
