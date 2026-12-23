"""Takes out trips that stand twice on one kind of day: the same stations at the same times with the same kind of vehicle.

  python3 -I countries/finland-baltics/drop_doubles.py <database file>          after prep/select_service_days.py

Of two such trips the one of the file named first in sources.json stays. Trips that differ in one stop or minute both stay:
they make no journey faster than one of the files says.
"""
import json
import os
import sys

import duckdb

db = duckdb.connect(sys.argv[1])
db.execute("PRAGMA memory_limit='5GB'")
db.execute("PRAGMA threads=3")
country = db.execute("SELECT feed_publisher_name FROM feed_info").fetchone()[0]
order = [source["key"] for source in json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "sources.json"), encoding="utf-8"))[country]["sources"]]
db.execute("CREATE OR REPLACE TEMP TABLE file_order (source VARCHAR, place INTEGER)")
db.executemany("INSERT INTO file_order VALUES (?, ?)", list(zip(order, range(len(order)))))
db.execute("""CREATE OR REPLACE TEMP TABLE doubles AS SELECT * FROM (
    SELECT kind, trip_id, source, first_value(source) OVER same AS kept, row_number() OVER same AS number FROM (
        SELECT h.kind, h.trip_id, any_value(h.route_type) AS vehicle, list((departure_station_id, arrival_station_id, departure_seconds, arrival_seconds, flags) ORDER BY stop_sequence) AS course
        FROM service_day_hops h GROUP BY ALL) JOIN trip_source USING(trip_id) JOIN file_order USING(source)
    WINDOW same AS (PARTITION BY kind, vehicle, course ORDER BY place, trip_id)) WHERE number > 1""")
for row in db.execute("SELECT source, kept, count(*) FILTER (WHERE kind = 'weekday'), count(*) FROM doubles GROUP BY ALL ORDER BY ALL").fetchall():
    print("doubles taken out: %s, already in %s: %d on Mon-Thu, %d in all" % row)
for table in ("service_day_hops", "service_day_trips"):
    db.execute(f"DELETE FROM {table} WHERE (kind, trip_id) IN (SELECT kind, trip_id FROM doubles)")
