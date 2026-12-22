"""Turns country-data/france/joining back into the database that link_countries.py reads.

  python3 -I prep/france_unpack.py <joining folder> <feed.duckdb>

Afterwards run the step "days" of build_france.sh: it adds the tables of the chosen days and the station numbers.
"""
import sys

import duckdb

folder, target = sys.argv[1:3]
connection = duckdb.connect(target)
read = lambda name: f"read_parquet('{folder}/{name}.parquet')"
connection.execute(f"""PRAGMA memory_limit='5GB'; PRAGMA threads=2;
    CREATE TABLE stops AS SELECT * EXCLUDE number FROM {read('stops')}; CREATE TABLE routes AS SELECT * FROM {read('routes')}; CREATE TABLE agency AS SELECT * FROM {read('agency')};
    CREATE TABLE trips AS SELECT trip_id, route_id, trip_id AS service_id FROM {read('trips')};
    CREATE TABLE active AS SELECT a.date, t.trip_id AS service_id FROM {read('active')} a JOIN {read('trips')} t ON t.number=a.trip;
    CREATE TABLE feed_info AS SELECT 'france' AS feed_version, 'countries/france.md' AS feed_publisher_name;
    CREATE TABLE stop_times AS WITH e AS (SELECT *, sum(ride+dwell) OVER (PARTITION BY trip ORDER BY place) AS departure FROM {read('stop_times')})
      SELECT t.trip_id, s.stop_id, e.place::INTEGER AS stop_sequence, (departure-dwell)::INTEGER AS arrival_seconds, departure::INTEGER AS departure_seconds, can_board, can_alight FROM e JOIN {read('trips')} t ON t.number=e.trip JOIN {read('stops')} s ON s.number=e.stop""")
print({name: connection.execute(f"SELECT count(*) FROM {name}").fetchone()[0] for name in ("trips", "stops", "stop_times", "active")})
