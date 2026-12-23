"""Splits the joined timetable of the full version into the Paris region and everything else, for two files side by side.

  python3 -I prep/france_paris_apart.py <timetable.zip> <number of the Paris file> <output folder>

Every id starts with the number of its file, so nothing has to be guessed. Doubles were removed before: together the two files
hold every trip once. A change between the two is not given here; the ordinary walk between stations covers it.
Written: paris.zip and rest.zip. Neither may be published before the owner has decided (countries/france.md, "For the owner").
"""
import os
import sys
import tempfile
import zipfile

import duckdb

timetable, paris, output = sys.argv[1:4]
os.makedirs(output, exist_ok=True)
with tempfile.TemporaryDirectory(dir=output) as folder:
    zipfile.ZipFile(timetable).extractall(folder)
    connection = duckdb.connect(f"{folder}/split.duckdb")
    connection.execute("PRAGMA memory_limit='3GB'; PRAGMA threads=2")
    for name in ("agency", "routes", "trips", "calendar_dates", "stops", "stop_times", "transfers"):
        connection.execute(f"""CREATE VIEW {name} AS SELECT * FROM read_csv('{folder}/{name}.txt', header=true, all_varchar=true, delim=',', quote='"', escape='"', comment='')""")
    for part, chosen in (("paris", f"trip_id LIKE '{paris}:%'"), ("rest", f"trip_id NOT LIKE '{paris}:%'")):
        connection.execute(f"""CREATE OR REPLACE TABLE own_trips AS SELECT * FROM trips WHERE {chosen};
            CREATE OR REPLACE TABLE used AS SELECT DISTINCT stop_id FROM stop_times WHERE {chosen};
            CREATE OR REPLACE TABLE own_stops AS SELECT * FROM stops WHERE stop_id IN (SELECT stop_id FROM used)
              OR stop_id IN (SELECT parent_station FROM stops WHERE stop_id IN (SELECT stop_id FROM used))""")
        queries = {"agency": "SELECT * FROM agency WHERE agency_id IN (SELECT agency_id FROM routes WHERE route_id IN (SELECT route_id FROM own_trips))",
                   "routes": "SELECT * FROM routes WHERE route_id IN (SELECT route_id FROM own_trips)", "trips": "SELECT * FROM own_trips",
                   "calendar_dates": "SELECT * FROM calendar_dates WHERE service_id IN (SELECT service_id FROM own_trips)", "stops": "SELECT * FROM own_stops",
                   "stop_times": f"SELECT * FROM stop_times WHERE {chosen}",
                   "transfers": "SELECT * FROM transfers WHERE from_stop_id IN (SELECT stop_id FROM own_stops) AND to_stop_id IN (SELECT stop_id FROM own_stops)"}
        with zipfile.ZipFile(f"{output}/{part}.zip", "w", zipfile.ZIP_BZIP2, compresslevel=9) as archive:
            for name, query in queries.items():
                path = f"{folder}/{part}-{name}.txt"
                connection.execute(f"COPY ({query}) TO '{path}' (HEADER, DELIMITER ',', FORCE_QUOTE *)")
                archive.write(path, f"{name}.txt")
                os.remove(path)
        print(part, f"{connection.execute('SELECT count(*) FROM own_trips').fetchone()[0]:,} trips, {connection.execute('SELECT count(*) FROM own_stops').fetchone()[0]:,} stops, {os.path.getsize(f'{output}/{part}.zip'):,} bytes")
