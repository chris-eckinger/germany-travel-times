"""Make the feed of a neighbouring country fit for the scripts written for the German one. Run after load_feed.py.

Usage: python3 -I prep/prepare_country.py <country> <database_file>

  0. Extended route types (109 suburban train, 700 bus ...) become the basic ones 0 to 7, which all later steps expect; the
     feed's own number stays in route_type_original. Flights are taken out.
  1. Stop events where no one may board or alight, inside a trip, are taken out (border points, passing times).
  2. Platforms are merged into stations, where the feed itself does not: stops with the same name that lie within
     platforms_metres of each other (train_platforms_metres if a train stops at both), as given in countries.json.
     With platforms_of only stops whose id begins with that text (one operator of several) are merged.
     The merged station gets the stop id of its first member, and the middle of all of them as its position
     (of those with trains, if there are any).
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
connection.execute(f"PRAGMA memory_limit='{os.environ.get('PREP_MEMORY', '4GB')}'")
connection.execute("PRAGMA threads=1")
if "parent_station" not in [row[0] for row in connection.execute("DESCRIBE stops").fetchall()]:
    connection.execute("ALTER TABLE stops ADD COLUMN parent_station VARCHAR")

if "route_type_original" not in [row[0] for row in connection.execute("DESCRIBE routes").fetchall()]:
    connection.execute("ALTER TABLE routes ADD COLUMN route_type_original VARCHAR")
    connection.execute("UPDATE routes SET route_type_original = route_type")
connection.execute("""UPDATE routes SET route_type = CASE
        WHEN n < 100 THEN route_type_original WHEN n BETWEEN 100 AND 199 THEN '2' WHEN n BETWEEN 200 AND 299 OR n BETWEEN 700 AND 899 THEN '3'
        WHEN n = 405 THEN '12' WHEN n BETWEEN 400 AND 699 THEN '1' WHEN n BETWEEN 900 AND 999 THEN '0' WHEN n BETWEEN 1000 AND 1099 OR n = 1200 THEN '4'
        WHEN n BETWEEN 1300 AND 1399 THEN '6' WHEN n BETWEEN 1400 AND 1499 THEN '7' ELSE '3' END
    FROM (SELECT route_id AS id, route_type_original::INTEGER AS n FROM routes) WHERE id = route_id AND route_type = route_type_original""")      # load_sources.py has converted already
flights = "SELECT trip_id FROM trips JOIN routes USING(route_id) WHERE route_type_original::INTEGER BETWEEN 1100 AND 1199"
print(f"{country}: {connection.execute(f'SELECT count(*) FROM ({flights})').fetchone()[0]:,} flights taken out")
connection.execute(f"DELETE FROM stop_times WHERE trip_id IN ({flights})")
connection.execute(f"DELETE FROM trips WHERE trip_id IN ({flights})")

passed = connection.execute(
    """CREATE OR REPLACE TEMP TABLE passed AS SELECT s.trip_id, s.stop_sequence FROM stop_times s
       JOIN (SELECT trip_id, min(stop_sequence) AS first, max(stop_sequence) AS last FROM stop_times GROUP BY trip_id) e USING(trip_id)
       WHERE NOT s.can_board AND NOT s.can_alight AND s.stop_sequence > e.first AND s.stop_sequence < e.last""")
count = connection.execute("SELECT count(*) FROM passed").fetchone()[0]
connection.execute("DELETE FROM stop_times WHERE (trip_id, stop_sequence) IN (SELECT trip_id, stop_sequence FROM passed)")
print(f"{country}: {count:,} stop events without boarding and alighting taken out")

only = settings.get("platforms_of", "")
limit, train_limit = settings["platforms_metres"], settings["train_platforms_metres"]
if limit or train_limit:
    trains = {row[0] for row in connection.execute(
        "SELECT DISTINCT stop_id FROM stop_times JOIN trips USING(trip_id) JOIN routes USING(route_id) WHERE route_type = '2' OR route_type LIKE '1__'").fetchall()}
    # stations with a platform of their own that a train stops at
    with_trains = trains | {parent for stop, parent in connection.execute("SELECT stop_id, parent_station FROM stops WHERE coalesce(parent_station, '') <> ''").fetchall() if stop in trains}
    groups = defaultdict(list)
    for stop, name, latitude, longitude, parent in connection.execute(
            "SELECT stop_id, stop_name, stop_lat::DOUBLE, stop_lon::DOUBLE, parent_station FROM stops ORDER BY stop_id").fetchall():
        if not parent and stop.startswith(only):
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
                # a train station stands where its trains do, not between them and the stops of trams and buses (Poznań Główny: 226 m)
                counted = [member for member in station if member[0] in with_trains] or station
                middle = [sum(member[axis] for member in counted) / len(counted) for axis in (1, 2)]
                merged += [(member[0], station[0][0], *middle) for member in station]
    connection.execute("CREATE OR REPLACE TEMP TABLE merged (stop_id VARCHAR, station_id VARCHAR, latitude DOUBLE, longitude DOUBLE)")
    for first in range(0, len(merged), 5000):
        piece = merged[first:first + 5000]
        connection.execute("INSERT INTO merged SELECT unnest(?), unnest(?), unnest(?), unnest(?)", [list(column) for column in zip(*piece)])
    connection.execute("""UPDATE stops SET parent_station = CASE WHEN m.station_id = stops.stop_id THEN NULL ELSE m.station_id END,
        stop_lat = CASE WHEN m.station_id = stops.stop_id THEN m.latitude::VARCHAR ELSE stop_lat END,
        stop_lon = CASE WHEN m.station_id = stops.stop_id THEN m.longitude::VARCHAR ELSE stop_lon END
        FROM merged m WHERE m.stop_id = stops.stop_id""")
    # platforms whose own station was merged into another one follow it
    connection.execute("UPDATE stops SET parent_station = m.station_id FROM merged m WHERE m.stop_id = stops.parent_station AND m.station_id <> m.stop_id")
    print(f"{country}: {len(merged):,} stops merged into {len({row[1] for row in merged}):,} stations")

# A station far from its own platforms has a wrong position (Hergenrath: 1 km). The middle one of its platforms counts then.
if settings.get("positions_from_platforms"):
    children = defaultdict(list)
    for parent, latitude, longitude in connection.execute("SELECT parent_station, stop_lat::DOUBLE, stop_lon::DOUBLE FROM stops WHERE coalesce(parent_station, '') <> '' AND parent_station <> stop_id").fetchall():
        children[parent].append((latitude, longitude))
    for stop, name, latitude, longitude in connection.execute("SELECT stop_id, stop_name, stop_lat::DOUBLE, stop_lon::DOUBLE FROM stops WHERE coalesce(parent_station, '') = '' ORDER BY stop_id").fetchall():
        platforms = children.get(stop, ())
        if len(platforms) < 2:
            continue
        middle = [sorted(place[axis] for place in platforms)[len(platforms) // 2] for axis in (0, 1)]
        metres = lambda a, b: math.hypot((a[0] - b[0]) * 111195, (a[1] - b[1]) * 111195 * math.cos(math.radians(a[0])))
        if metres(middle, (latitude, longitude)) > 300 and sum(metres(middle, place) <= 150 for place in platforms) * 3 >= len(platforms) * 2:
            connection.execute("UPDATE stops SET stop_lat = ?, stop_lon = ? WHERE stop_id = ?", [str(middle[0]), str(middle[1]), stop])
            print(f"{country}: {name} moved by {metres(middle, (latitude, longitude)):.0f} m to its platforms")
