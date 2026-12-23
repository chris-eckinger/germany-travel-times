"""Stops that a timetable puts into the wrong place: vehicles seem to jump, and the map gets too fast around them.

  python3 -I checks/wrong_stations.py <feed.duckdb> [<kilometres to the parent station, default 5>] [<km/h between two stops, default 400>]

1. Stops whose parent station lies far away. "Rheinfelden (CH) Bahnhof SBB" in the German file belongs to "Stein am Rhein Bahnhof", 81 km off, so
   buses at Rheinfelden count as buses at Stein. Repair: such a stop is a station of its own (prep/build_stations.py).
2. Pairs of stops one after the other that no vehicle can cover in the time given (straight line, a minute added as times are full minutes).
   Mostly one of the two has a wrong position. Per pair: distance, shortest time, trips in the whole file. A name that shows up in
   several pairs is the wrong one.
Exit code 1 if a far parent station is found. Reads the database only. Germany: about a minute.
"""
import collections
import sys

import duckdb

database, parent_kilometres, speed = sys.argv[1], float((sys.argv[2:3] or [5])[0]), float((sys.argv[3:4] or [400])[0])
connection = duckdb.connect(database, read_only=True)
connection.execute("PRAGMA memory_limit='5GB'; PRAGMA threads=2")
KILOMETRES = """2 * 6371 * asin(sqrt(pow(sin(radians({0}.stop_lat::DOUBLE - {1}.stop_lat::DOUBLE) / 2), 2)
    + cos(radians({0}.stop_lat::DOUBLE)) * cos(radians({1}.stop_lat::DOUBLE)) * pow(sin(radians({0}.stop_lon::DOUBLE - {1}.stop_lon::DOUBLE) / 2), 2)))"""
far = connection.execute(f"""SELECT * FROM (SELECT {KILOMETRES.format('s', 'p')} AS km, s.stop_id, s.stop_name, p.stop_id, p.stop_name FROM stops s JOIN stops p ON s.parent_station = p.stop_id)
    WHERE km > ? ORDER BY km DESC""", [parent_kilometres]).fetchall()
print(f"{len(far)} stops more than {parent_kilometres:g} km from their parent station")
for kilometres, stop, name, parent, parent_name in far:
    print(f"  {kilometres:6.1f} km: {stop} {name} -> {parent} {parent_name}")
# every pair of stops once, with its shortest time
pairs = connection.execute(f"""WITH rides AS (SELECT stop_id AS a, lead(stop_id) OVER trip AS b, lead(arrival_seconds) OVER trip - departure_seconds AS seconds
        FROM stop_times WINDOW trip AS (PARTITION BY trip_id ORDER BY stop_sequence)),
    shortest AS (SELECT a, b, min(seconds) AS seconds, count(*) AS trips FROM rides WHERE b IS NOT NULL GROUP BY a, b)
    SELECT * FROM (SELECT {KILOMETRES.format('s', 'p')} AS km, seconds, trips, s.stop_name, p.stop_name FROM shortest JOIN stops s ON s.stop_id = a JOIN stops p ON p.stop_id = b)
    WHERE km > 3 AND km / (seconds + 60) * 3600 > ? ORDER BY km DESC""", [speed]).fetchall()
often = collections.Counter(name for pair in pairs for name in set(pair[3:]))
print(f"{len(pairs)} pairs of stops faster than {speed:g} km/h, {sum(pair[2] for pair in pairs):,} rides in the whole file")
for kilometres, seconds, trips, start, end in pairs[:40]:
    print(f"  {kilometres:6.1f} km in {seconds / 60:.0f} min, {trips} trips: {start} -> {end}")
print("in most pairs: " + ", ".join(f"{name} ({count})" for name, count in often.most_common(15) if count > 1))
sys.exit(1 if far else 0)
