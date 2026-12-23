"""Writes the merged timetable as an ordinary GTFS file, then moves the database to the German clock.

  python3 -I countries/british-isles/write_timetable.py <feed.duckdb> <timetable.zip> <time zone> <publisher> <address>

Run once, after remove_copies.py. The zip file keeps the published local times (agency_timezone says which), every platform with its
parent_station, and in trips.txt the columns source_file and source_trip_id. Only the four chosen days are in it.
The database, from which the files of the site are built, gets one hour more on every time: Great Britain and Ireland are one hour
behind Germany all year, because all of them change their clocks at the same moment.
"""
import os
import sys
import zipfile

import duckdb

database, output, zone, publisher, address = sys.argv[1:6]
connection = duckdb.connect(database)
connection.execute("SET memory_limit='6GB'; SET threads=4")
connection.execute(f"SET temp_directory='{database}.tmp'")
if connection.execute("SELECT count(*) FROM information_schema.tables WHERE table_name = 'german_clock'").fetchone()[0]:
    sys.exit("this database is on the German clock already")
clock = lambda column: f"printf('%02d:%02d:%02d', {column} // 3600, {column} // 60 % 60, {column} % 60)"
quote = lambda text: "'" + text.replace("'", "''") + "'"
used = "SELECT stop_id FROM stop_times UNION SELECT parent_station FROM stops WHERE stop_id IN (SELECT stop_id FROM stop_times)"
tables = {
    "agency": f"SELECT agency_id, any_value(agency_name) AS agency_name, {quote(address)} AS agency_url, {quote(zone)} AS agency_timezone FROM agency WHERE agency_id IN (SELECT agency_id FROM routes JOIN trips USING (route_id)) GROUP BY 1 ORDER BY 1",
    "routes": "SELECT route_id, agency_id, route_short_name, route_long_name, route_type, route_type_original FROM routes WHERE route_id IN (SELECT route_id FROM trips) ORDER BY 1",
    "stops": f"SELECT stop_id, stop_name, stop_lat, stop_lon, CASE WHEN stop_id IN (SELECT parent_station FROM stops) THEN 1 ELSE 0 END AS location_type, parent_station, platform_code FROM stops WHERE stop_id IN ({used}) ORDER BY 1",
    "trips": "SELECT trips.route_id, service_id, trip_id, trip_headsign, trip_short_name, file AS source_file, source_id AS source_trip_id FROM trips JOIN trip_source ON t = trip_id::INTEGER ORDER BY t",
    "calendar_dates": "SELECT service_id, date, 1 AS exception_type FROM active WHERE service_id IN (SELECT service_id FROM trips) ORDER BY 1, 2",
    "stop_times": f"""SELECT trip_id, {clock('arrival_seconds')} AS arrival_time, {clock('departure_seconds')} AS departure_time, stop_id, stop_sequence,
                      CASE WHEN can_board THEN 0 ELSE 1 END AS pickup_type, CASE WHEN can_alight THEN 0 ELSE 1 END AS drop_off_type FROM stop_times ORDER BY trip_id::INTEGER, stop_sequence""",
    "feed_info": f"SELECT {quote(publisher)} AS feed_publisher_name, {quote(address)} AS feed_publisher_url, 'en' AS feed_lang, (SELECT min(date) FROM active) AS feed_start_date, (SELECT max(date) FROM active) AS feed_end_date, feed_version FROM feed_info",
}
with zipfile.ZipFile(output, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as archive:
    for name, query in tables.items():
        path = f"{output}.{name}"
        rows = connection.execute(f"COPY ({query}) TO '{path}' (FORMAT csv, HEADER, DELIMITER ',')").fetchone()[0]
        archive.write(path, f"{name}.txt")
        os.remove(path)
        print(f"{name}.txt: {rows:,} rows")
connection.execute("UPDATE stop_times SET arrival_seconds = arrival_seconds + 3600, departure_seconds = departure_seconds + 3600")
connection.execute("CREATE TABLE german_clock AS SELECT 3600 AS added_seconds")
earliest = connection.execute("SELECT min(departure_seconds) FROM stop_times").fetchone()[0]
print(f"{output}: {os.path.getsize(output):,} bytes; database moved by +1 hour, earliest departure now {earliest // 3600}:{earliest // 60 % 60:02d}")
