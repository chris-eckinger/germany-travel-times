"""Moves the four kinds of day from Eastern European Time to the German clock: every trip one hour earlier.

  python3 -I countries/finland-baltics/german_clock.py <database file>      after select_service_days.py and drop_doubles.py, once

A trip that starts before 01:00 local time starts on the day before in Germany. It moves by +24 hours - 1 hour into the
table of the kind of day before: Saturday's into Friday, Sunday's into Saturday. The table Monday to Thursday stands for four
days: its early trips stay in it (Tuesday to Thursday) and also go into Sunday (Monday's). Friday's early trips belong to the
night after a Thursday; there the table Monday to Thursday already has its own, so they are left out.
A moved trip gets a new id, the old one with "@next" behind it, because the kind of day before may have the same trip itself.
"""
import sys

import duckdb

db = duckdb.connect(sys.argv[1])
db.execute("PRAGMA memory_limit='5GB'")
db.execute("PRAGMA threads=3")
assert "clock" not in {row[0] for row in db.execute("SHOW TABLES").fetchall()}, "the clock is already changed"
db.execute("CREATE TEMP TABLE early AS SELECT kind, trip_id FROM service_day_hops GROUP BY ALL HAVING min(departure_seconds) < 3600")
db.execute("CREATE TEMP TABLE target (kind VARCHAR, goes_to VARCHAR)")
db.execute("INSERT INTO target VALUES ('saturday', 'friday'), ('sunday', 'saturday'), ('weekday', 'weekday'), ('weekday', 'sunday')")
hops = "departure_station_id, arrival_station_id"
db.execute(f"""CREATE TEMP TABLE moved_hops AS SELECT t.goes_to AS kind, h.trip_id || '@next' AS trip_id, h.stop_sequence, {hops},
    h.departure_seconds + 82800 AS departure_seconds, h.arrival_seconds + 82800 AS arrival_seconds, h.flags, h.route_type
    FROM service_day_hops h JOIN early USING(kind, trip_id) JOIN target t USING(kind)""")
db.execute("""CREATE TEMP TABLE moved_trips AS SELECT t.goes_to AS kind, d.trip_id || '@next' AS trip_id, d.route_type, d.agency_id, d.filled
    FROM service_day_trips d JOIN early USING(kind, trip_id) JOIN target t USING(kind)""")
db.execute("DELETE FROM service_day_hops WHERE (kind, trip_id) IN (SELECT kind, trip_id FROM early)")
db.execute("DELETE FROM service_day_trips WHERE (kind, trip_id) IN (SELECT kind, trip_id FROM early)")
db.execute("UPDATE service_day_hops SET departure_seconds = departure_seconds - 3600, arrival_seconds = arrival_seconds - 3600")
db.execute("INSERT INTO service_day_hops BY NAME SELECT * FROM moved_hops")
db.execute("INSERT INTO service_day_trips BY NAME SELECT * FROM moved_trips")
new = "(SELECT DISTINCT trip_id AS new_id, left(trip_id, -5) AS old_id FROM moved_trips)"
db.execute(f"INSERT INTO trips BY NAME SELECT t.* REPLACE (n.new_id AS trip_id) FROM trips t JOIN {new} n ON n.old_id = t.trip_id")
db.execute(f"INSERT INTO trip_source BY NAME SELECT t.* REPLACE (n.new_id AS trip_id) FROM trip_source t JOIN {new} n ON n.old_id = t.trip_id")
db.execute(f"INSERT INTO stop_times BY NAME SELECT t.* REPLACE (n.new_id AS trip_id, arrival_seconds + 86400 AS arrival_seconds, departure_seconds + 86400 AS departure_seconds) FROM stop_times t JOIN {new} n ON n.old_id = t.trip_id")
db.execute("CREATE TABLE clock AS SELECT 'Europe/Berlin' AS zone")
print("trips that start before 01:00 local time:", dict(db.execute("SELECT kind, count(*) FROM early GROUP BY 1").fetchall()),
      "| added a day earlier to:", dict(db.execute("SELECT kind, count(*) FROM moved_trips GROUP BY 1").fetchall()))
assert db.execute("SELECT min(departure_seconds) FROM service_day_hops").fetchone()[0] >= 0
