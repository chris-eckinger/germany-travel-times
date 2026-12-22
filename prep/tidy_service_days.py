"""Take double trips out of the four kinds of day. Run after select_service_days.py.

Usage: python3 -I prep/tidy_service_days.py <country> <database_file>

A trip is left out when another trip of the same kind of transport makes each of its hops, from the same station to the
same station at the same times, and boarding and alighting are allowed wherever the trip left out allows them. So no
connection is lost. Of two equal trips the one with the smaller trip id stays.
Trips that look alike but are not contained in this way stay, and are counted. Trips that run only abroad stay (countries/BRIEF.md).
"""
import sys

import duckdb

country, database_file = sys.argv[1:3]
connection = duckdb.connect(database_file)
connection.execute("PRAGMA memory_limit='4GB'")
connection.execute("PRAGMA threads=2")


def leave_out(table, reason):
    for kind, operator, count in connection.execute(f"""SELECT kind, coalesce(agency_name, ''), count(*) AS n FROM {table} JOIN service_day_trips USING(kind, trip_id)
            LEFT JOIN agency USING(agency_id) GROUP BY ALL ORDER BY kind, n DESC""").fetchall():
        print(f"  {reason} | {kind:<8} | {count:>5,} | {operator}")
    for name in ("service_day_hops", "service_day_trips"):
        connection.execute(f"DELETE FROM {name} WHERE (kind, trip_id) IN (SELECT kind, trip_id FROM {table})")


connection.execute("""CREATE OR REPLACE TEMP TABLE contained AS
    WITH size AS (SELECT kind, trip_id, count(*) AS hops FROM service_day_hops GROUP BY ALL),
    pairs AS (SELECT a.kind, a.trip_id, b.trip_id AS other, count(*) AS agreeing FROM service_day_hops a JOIN service_day_hops b
        ON a.kind = b.kind AND a.route_type = b.route_type AND a.departure_station_id = b.departure_station_id AND a.arrival_station_id = b.arrival_station_id
        AND a.departure_seconds = b.departure_seconds AND a.arrival_seconds = b.arrival_seconds AND a.trip_id <> b.trip_id AND (a.flags & ~b.flags) = 0 GROUP BY ALL),
    whole AS (SELECT p.kind, p.trip_id, p.other, p.agreeing, s.hops AS own, o.hops AS other_hops FROM pairs p JOIN size s USING(kind, trip_id) JOIN size o ON o.kind = p.kind AND o.trip_id = p.other
        WHERE p.agreeing = s.hops)
    SELECT DISTINCT kind, trip_id FROM whole w WHERE other_hops > own OR other < trip_id
        OR NOT EXISTS (SELECT 1 FROM whole v WHERE v.kind = w.kind AND v.trip_id = w.other AND v.other = w.trip_id)""")
print(f"{country}:")
leave_out("contained", "double")

for kind, count in connection.execute("""WITH ends AS (SELECT kind, trip_id, route_type, arg_min(departure_station_id, stop_sequence) AS origin, min(departure_seconds) AS start,
        arg_max(arrival_station_id, stop_sequence) AS target, max(arrival_seconds) AS finish FROM service_day_hops GROUP BY ALL)
        SELECT kind, sum(n - 1) FROM (SELECT kind, count(*) AS n FROM ends GROUP BY kind, route_type, origin, start, target, finish HAVING count(*) > 1) GROUP BY kind ORDER BY kind""").fetchall():
    print(f"  same ends and times but other stops on the way, kept | {kind:<8} | {int(count):>5,}")
for kind, trips, hops in connection.execute("SELECT kind, count(DISTINCT trip_id), count(*) FROM service_day_hops GROUP BY kind ORDER BY kind").fetchall():
    print(f"  {kind:<8} {trips:>9,} trips {hops:>11,} hops")
