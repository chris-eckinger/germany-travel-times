"""Make the feed of a neighbouring country fit for the scripts written for the German one. Run after load_feed.py.

Usage: python3 -I prep/prepare_country.py <country> <database_file>

  1. Stop events where no one may board or alight, inside a trip, are taken out (border points, passing times).
  2. Platforms are merged into stations, where the feed itself does not: stops with the same name that lie within
     platforms_metres of each other (train_platforms_metres if a train stops at both), as given in countries.json.
     The merged station gets the stop id of its first member, and the middle of all of them as its position.
  3. Extended route types (Sweden: 700 = bus, 401 = underground ...) become the basic ones. Taxis that run to a timetable count as buses, flights are
     left out. The feed's own number stays in route_type_original.
  4. Replacement buses that a feed lists under a railway line become buses, where the feed says what kind of place each stop is
     (stops.vehicle_type, Norway): more than half of their stops are not railway stops.
  5. A trip that is under way for more than three days (the coastal steamer) is cut every 72 hours; the later part counts as a
     trip of its own that starts three days later. select_service_days.py drops everything a trip does after 72 hours.
  6. add_hours in countries.json puts a country with another clock on Germany's (Iceland in winter: 1). Only for hours ahead of the feed's.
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

hours = settings.get("add_hours", 0)
if hours:
    connection.execute(f"UPDATE stop_times SET arrival_seconds = arrival_seconds + {hours * 3600}, departure_seconds = departure_seconds + {hours * 3600}")
    print(f"{country}: {hours} hour(s) added to every time (German clock)")

passed = connection.execute(
    """CREATE OR REPLACE TEMP TABLE passed AS SELECT s.trip_id, s.stop_sequence FROM stop_times s
       JOIN (SELECT trip_id, min(stop_sequence) AS first, max(stop_sequence) AS last FROM stop_times GROUP BY trip_id) e USING(trip_id)
       WHERE NOT s.can_board AND NOT s.can_alight AND s.stop_sequence > e.first AND s.stop_sequence < e.last""")
count = connection.execute("SELECT count(*) FROM passed").fetchone()[0]
connection.execute("DELETE FROM stop_times WHERE (trip_id, stop_sequence) IN (SELECT trip_id, stop_sequence FROM passed)")
print(f"{country}: {count:,} stop events without boarding and alighting taken out")

connection.execute("ALTER TABLE routes ADD COLUMN IF NOT EXISTS route_type_original VARCHAR")
connection.execute("UPDATE routes SET route_type_original = coalesce(route_type_original, route_type)")
connection.execute("DELETE FROM trips WHERE route_id IN (SELECT route_id FROM routes WHERE route_type LIKE '11__')")      # flights
connection.execute("DELETE FROM routes WHERE route_type LIKE '11__'")
connection.execute("""UPDATE routes SET route_type = CASE
    WHEN route_type LIKE '1__' THEN '2' WHEN route_type LIKE '2__' OR route_type LIKE '7__' OR route_type LIKE '8__' OR route_type LIKE '15__' THEN '3'
    WHEN route_type LIKE '4__' OR route_type LIKE '5__' OR route_type LIKE '6__' THEN '1' WHEN route_type LIKE '9__' THEN '0'
    WHEN route_type LIKE '10__' OR route_type LIKE '12__' THEN '4' WHEN route_type LIKE '13__' THEN '6' WHEN route_type LIKE '14__' THEN '7' ELSE route_type END""")
unknown = connection.execute("SELECT route_type, count(*) FROM routes WHERE route_type::INTEGER NOT IN (0, 1, 2, 3, 4, 5, 6, 7, 11, 12) GROUP BY 1").fetchall()
assert not unknown, f"route types without a rule: {unknown}"

if "vehicle_type" in [row[0] for row in connection.execute("DESCRIBE stops").fetchall()]:
    connection.execute("""CREATE OR REPLACE TEMP TABLE replacement AS SELECT trip_id FROM stop_times JOIN stops USING(stop_id) JOIN trips USING(trip_id) JOIN routes USING(route_id)
        WHERE route_type = '2' GROUP BY trip_id HAVING count(*) FILTER (WHERE vehicle_type = '3') * 2 > count(*)""")
    connection.execute("""INSERT INTO routes BY NAME SELECT * REPLACE (route_id || ':bus' AS route_id, '3' AS route_type) FROM routes
        WHERE route_id IN (SELECT route_id FROM trips WHERE trip_id IN (SELECT trip_id FROM replacement)) AND route_id || ':bus' NOT IN (SELECT route_id FROM routes)""")
    connection.execute("UPDATE trips SET route_id = route_id || ':bus' WHERE trip_id IN (SELECT trip_id FROM replacement)")
    print(f"{country}: {connection.execute('SELECT count(*) FROM replacement').fetchone()[0]:,} replacement buses taken off railway lines")

cut = 0
for days in range(3, 30, 3):
    # what is left after 72 hours, as a trip that starts three days later than the one before it
    longer = connection.execute(f"""SELECT DISTINCT trip_id FROM stop_times WHERE departure_seconds >= {72 * 3600}
        AND (trip_id LIKE '%#{days - 3}' OR {days == 3})""").fetchall()
    if not longer:
        break
    cut += len(longer)
    connection.execute("CREATE OR REPLACE TEMP TABLE longer (trip_id VARCHAR)")
    connection.executemany("INSERT INTO longer VALUES (?)", longer)
    new_name = lambda column: f"regexp_replace({column}, '#[0-9]+$', '') || '#{days}'"
    connection.execute(f"""INSERT INTO active SELECT DISTINCT strftime(strptime(date, '%Y%m%d') + INTERVAL 3 DAY, '%Y%m%d'), {new_name('service_id')} FROM active
        WHERE service_id IN (SELECT service_id FROM trips WHERE trip_id IN (SELECT trip_id FROM longer))""")
    connection.execute(f"""INSERT INTO trips BY NAME SELECT * REPLACE ({new_name('trip_id')} AS trip_id, {new_name('service_id')} AS service_id) FROM trips
        WHERE trip_id IN (SELECT trip_id FROM longer)""")
    connection.execute(f"""INSERT INTO stop_times BY NAME SELECT * REPLACE ({new_name('trip_id')} AS trip_id, greatest(arrival_seconds - {72 * 3600}, 0) AS arrival_seconds,
        departure_seconds - {72 * 3600} AS departure_seconds) FROM stop_times WHERE departure_seconds >= {72 * 3600} AND trip_id IN (SELECT trip_id FROM longer)""")
    connection.execute(f"""DELETE FROM stop_times s USING (SELECT trip_id, min(stop_sequence) AS first_late FROM stop_times WHERE departure_seconds >= {72 * 3600} GROUP BY trip_id) l
        WHERE s.trip_id = l.trip_id AND s.stop_sequence > l.first_late AND s.trip_id IN (SELECT trip_id FROM longer)""")
print(f"{country}: {cut:,} parts of trips beyond 72 hours made trips of their own")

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
    # platforms whose own station was merged into another one follow it
    connection.execute("UPDATE stops SET parent_station = m.station_id FROM merged m WHERE m.stop_id = stops.parent_station AND m.station_id <> m.stop_id")
    print(f"{country}: {len(merged):,} stops merged into {len({row[1] for row in merged}):,} stations")
