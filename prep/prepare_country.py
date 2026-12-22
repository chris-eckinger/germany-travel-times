"""Make the feed of a neighbouring country fit for the scripts written for the German one. Run after load_feed.py.

Usage: python3 -I prep/prepare_country.py <country> <database_file>

  1. Stop events where no one may board or alight, inside a trip, are taken out (border points, passing times).
  2. Extended route types (three and four digits, as in Sweden) become the basic ones the later scripts know:
     1xx train, 4xx to 6xx underground, 2xx, 7xx and 8xx bus and coach, 9xx tram, 10xx and 12xx ferry, 13xx cable car, 14xx funicular,
     15xx taxi run to a timetable, usually to be booked: kept as a bus.
  3. Platforms are merged into stations, where the feed itself does not: stops with the same name that lie within
     platforms_metres of each other (train_platforms_metres if a train stops at both), as given in countries.json.
     The merged station gets the stop id of its first member, and the middle of all of them as its position.
"""
import math
import os
import sys
from collections import defaultdict

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import duckdb

from country_settings import country_settings

country, database_file = sys.argv[1:3]
settings = country_settings(country)
connection = duckdb.connect(database_file)
connection.execute("PRAGMA memory_limit='4GB'")
connection.execute("PRAGMA threads=1")
if "parent_station" not in [row[0] for row in connection.execute("DESCRIBE stops").fetchall()]:
    connection.execute("ALTER TABLE stops ADD COLUMN parent_station VARCHAR")

passed = connection.execute(
    """CREATE OR REPLACE TEMP TABLE passed AS SELECT s.trip_id, s.stop_sequence FROM stop_times s
       JOIN (SELECT trip_id, min(stop_sequence) AS first, max(stop_sequence) AS last FROM stop_times GROUP BY trip_id) e USING(trip_id)
       WHERE NOT s.can_board AND NOT s.can_alight AND s.stop_sequence > e.first AND s.stop_sequence < e.last""")
count = connection.execute("SELECT count(*) FROM passed").fetchone()[0]
connection.execute("DELETE FROM stop_times WHERE (trip_id, stop_sequence) IN (SELECT trip_id, stop_sequence FROM passed)")
print(f"{country}: {count:,} stop events without boarding and alighting taken out")

BASIC_TYPES = {"1__": 2, "2__": 3, "4__": 1, "5__": 1, "6__": 1, "7__": 3, "8__": 3, "9__": 0, "10__": 4, "12__": 4, "13__": 6, "14__": 7, "15__": 3}
if "route_type_original" not in [row[0] for row in connection.execute("DESCRIBE routes").fetchall()]:
    connection.execute("ALTER TABLE routes ADD COLUMN route_type_original VARCHAR")
    connection.execute("UPDATE routes SET route_type_original = route_type")       # for the file trip-facts-<kind>.tsv.gz
for extended, basic in BASIC_TYPES.items():
    connection.execute(f"UPDATE routes SET route_type = '{basic}' WHERE route_type LIKE '{extended}'")
print(f"{country}: route types", dict(connection.execute("SELECT route_type, count(*) FROM routes GROUP BY 1 ORDER BY 1").fetchall()))

limit, train_limit = settings["platforms_metres"], settings["train_platforms_metres"]
if limit or train_limit:
    trains = {row[0] for row in connection.execute(
        "SELECT DISTINCT stop_id FROM stop_times JOIN trips USING(trip_id) JOIN routes USING(route_id) WHERE route_type = '2' OR route_type LIKE '1__'").fetchall()}
    groups = defaultdict(list)
    for stop, name, latitude, longitude, parent in connection.execute(
            "SELECT stop_id, stop_name, stop_lat::DOUBLE, stop_lon::DOUBLE, parent_station FROM stops ORDER BY stop_id").fetchall():
        if not parent:
            groups[" ".join((name or "").lower().split())].append((stop, latitude, longitude))
    merged = []
    for name, members in groups.items():
        parent = list(range(len(members)))

        def root(member):
            while parent[member] != member:
                parent[member] = member = parent[parent[member]]
            return member

        for first in range(len(members)):
            for second in range(first):
                a, b = members[first], members[second]
                metres = math.hypot((a[1] - b[1]) * 111195, (a[2] - b[2]) * 111195 * math.cos(math.radians(a[1])))
                if metres <= (train_limit if a[0] in trains and b[0] in trains else limit):
                    parent[root(first)] = root(second)
        stations = defaultdict(list)
        for member in range(len(members)):
            stations[root(member)].append(members[member])
        for station in stations.values():
            if len(station) > 1:
                middle = [sum(member[axis] for member in station) / len(station) for axis in (1, 2)]
                merged += [(member[0], station[0][0], *middle) for member in station]
    connection.execute("CREATE OR REPLACE TEMP TABLE merged (stop_id VARCHAR, station_id VARCHAR, latitude DOUBLE, longitude DOUBLE)")
    for first in range(0, len(merged), 5000):
        piece = merged[first:first + 5000]
        connection.execute("INSERT INTO merged SELECT unnest(?), unnest(?), unnest(?), unnest(?)", [list(column) for column in zip(*piece)])
    connection.execute("""UPDATE stops SET parent_station = CASE WHEN m.station_id = stops.stop_id THEN NULL ELSE m.station_id END,
        stop_lat = CASE WHEN m.station_id = stops.stop_id THEN m.latitude::VARCHAR ELSE stop_lat END,
        stop_lon = CASE WHEN m.station_id = stops.stop_id THEN m.longitude::VARCHAR ELSE stop_lon END
        FROM merged m WHERE m.stop_id = stops.stop_id""")
    print(f"{country}: {len(merged):,} stops merged into {len({row[1] for row in merged}):,} stations")
