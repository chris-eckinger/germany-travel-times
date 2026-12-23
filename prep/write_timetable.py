"""Write a merged database as one timetable file, which build_country.sh then takes like any country's own.

Usage: python3 -I prep/write_timetable.py <database_file> <transfers.zip> <temporary_folder> <timetable.zip>

Run after merge_feeds.py and drop_double_trips.py. Trips stand under the four dates of countries.json, whatever date they were
taken from; feed_days.txt inside (not part of the standard) says which date that was, for every file, operator and kind of day.
The part of a trip_id before the first ":" is the key of its source in countries/<country>-feeds.json. Times are on Germany's
clock, which is why every operator has the time zone Europe/Berlin. route_type_original is the type in the source.
"""
import os
import shutil
import sys
import time
import zipfile

import duckdb

database_file, transfers_file, temporary_folder, output = sys.argv[1:5]
started = time.time()
connection = duckdb.connect(database_file, read_only=True)
connection.execute("PRAGMA memory_limit='7GB'")
connection.execute("PRAGMA threads=4")
connection.execute(f"PRAGMA temp_directory='{temporary_folder}'")


def clock(column):
    return f"printf('%02d:%02d:%02d', {column} // 3600, {column} // 60 % 60, {column} % 60)"


TABLES = {
    "agency": "SELECT agency_id, agency_name, 'https://example.org/' AS agency_url, 'Europe/Berlin' AS agency_timezone FROM agency WHERE agency_id IN (SELECT agency_id FROM used_routes) ORDER BY 1",
    "routes": "SELECT route_id, agency_id, route_short_name, route_long_name, route_type, route_type_original FROM used_routes ORDER BY 1",
    "trips": "SELECT route_id, service_id, trip_id, trip_short_name FROM trips ORDER BY route_id, trip_id",
    "stops": "SELECT stop_id, stop_name, stop_lat, stop_lon, CASE WHEN stop_id IN (SELECT parent_station FROM used_stops) THEN 1 ELSE 0 END AS location_type, parent_station FROM used_stops ORDER BY 1",
    "calendar_dates": "SELECT service_id, date, 1 AS exception_type FROM active ORDER BY 1, 2",
    "stop_times": f"""SELECT trip_id, {clock('arrival_seconds')} AS arrival_time, {clock('departure_seconds')} AS departure_time, stop_id, stop_sequence,
                      CASE WHEN can_board THEN 0 ELSE 1 END AS pickup_type, CASE WHEN can_alight THEN 0 ELSE 1 END AS drop_off_type
                      FROM stop_times JOIN trips USING (trip_id) ORDER BY route_id, trip_id, stop_sequence""",
    "feed_info": "SELECT feed_publisher_name, 'https://example.org/' AS feed_publisher_url, 'mul' AS feed_lang, feed_version FROM feed_info",
    "feed_days": "SELECT feed, agency_id, agency_name, kind, date, trips FROM feed_days ORDER BY 1, 2, 4",
}
connection.execute("CREATE TEMP TABLE used_routes AS SELECT * FROM routes WHERE route_id IN (SELECT route_id FROM trips)")
connection.execute("CREATE TEMP TABLE called AS SELECT DISTINCT stop_id FROM stop_times")
connection.execute("""CREATE TEMP TABLE used_stops AS SELECT * FROM stops WHERE stop_id IN (SELECT stop_id FROM called)
                      OR stop_id IN (SELECT parent_station FROM stops WHERE stop_id IN (SELECT stop_id FROM called))""")
folder = f"{temporary_folder}/timetable"
shutil.rmtree(folder, ignore_errors=True)
os.makedirs(folder)
with zipfile.ZipFile(output, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as archive:
    for name, query in TABLES.items():
        connection.execute(f"COPY ({query}) TO '{folder}/{name}.txt' (HEADER, DELIMITER ',', QUOTE '\"', FORCE_QUOTE *)")
        archive.write(f"{folder}/{name}.txt", f"{name}.txt")
        os.remove(f"{folder}/{name}.txt")
    with zipfile.ZipFile(transfers_file) as source:
        archive.writestr("transfers.txt", source.read("transfers.txt"))
print(f"{output}: {os.path.getsize(output) / 1e6:.1f} MB, {time.time() - started:.0f} s")
