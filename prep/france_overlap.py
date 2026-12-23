"""Measures how far the timetable files say the same, per operator inside each file.

  python3 -I prep/france_overlap.py <loaded feeds folder> <index.json> <output.json> [<sample per group>]

For a sample of the trips of every (file, operator) on one day it looks for a trip in every other file that calls near
the same places (350 m) at the same times (1 minute) for at least 70% of the sampled trip's stops. A file without service
on the main day (7 January 2027) is compared on 17 December 2026. Output: per group its trips and, for every other group that
knows any of them, the share known there.
"""
import json
import os
import sys

import duckdb

loaded, index_path, output, *rest = sys.argv[1:]
SAMPLE = int(rest[0]) if rest else 150
index = {entry["resource"]: entry for entry in json.load(open(index_path))}
connection = duckdb.connect()
connection.execute("PRAGMA memory_limit='6GB'; PRAGMA threads=3; SET preserve_insertion_order=false; SET temp_directory='data/france/work/tmp'")
connection.execute("CREATE TABLE groups (g INTEGER, feed VARCHAR, operator VARCHAR); CREATE TABLE events (g INTEGER, t BIGINT, x INTEGER, y INTEGER, m INTEGER, day INTEGER)")
for feed in sorted(os.listdir(loaded)):
    folder = f"{loaded}/{feed}"
    if not os.path.exists(f"{folder}/counts.json"):
        continue
    counts = json.load(open(f"{folder}/counts.json"))["trips_by_date"]
    for day, date in enumerate(("20270107", "20261217")):
        if not counts.get(date) or (day == 1 and counts.get("20270107")):
            continue
        connection.execute(f"""CREATE OR REPLACE TEMP TABLE chosen AS SELECT t.trip_id, coalesce(r.operator,'') AS operator, hash('{feed}'||t.trip_id)::HUGEINT % 9000000000000000000 AS t FROM '{folder}/trips.parquet' t JOIN '{folder}/active.parquet' a USING(service_id) LEFT JOIN '{folder}/routes.parquet' r USING(route_id) WHERE a.date='{date}'""")
        connection.execute(f"INSERT INTO groups SELECT (SELECT coalesce(max(g),0) FROM groups) + row_number() OVER (), '{feed}', operator FROM (SELECT DISTINCT operator FROM chosen)")
        connection.execute(f"""INSERT INTO events SELECT g.g, c.t, (try_cast(s.stop_lon AS DOUBLE)*76500)::INTEGER, (try_cast(s.stop_lat AS DOUBLE)*111195)::INTEGER, e.departure//60, {day}
            FROM '{folder}/times.parquet' e JOIN chosen c USING(trip_id) JOIN '{folder}/stops.parquet' s USING(stop_id) JOIN groups g ON g.feed='{feed}' AND g.operator=c.operator
            WHERE try_cast(s.stop_lat AS DOUBLE) BETWEEN 41 AND 51.5 AND try_cast(s.stop_lon AS DOUBLE) BETWEEN -5.5 AND 10""")
print("events", connection.execute("SELECT count(*) FROM events").fetchone()[0], flush=True)
connection.execute(f"""CREATE TABLE sizes AS SELECT g, count(DISTINCT t) AS trips, count(*) AS events, avg(y)/111195 AS latitude, avg(x)/76500 AS longitude FROM events GROUP BY g;
    CREATE TABLE sampled AS SELECT g, t FROM (SELECT g, t, row_number() OVER (PARTITION BY g ORDER BY t) AS nr FROM (SELECT DISTINCT g, t FROM events)) WHERE nr <= {SAMPLE};
    CREATE TABLE mine AS SELECT e.*, row_number() OVER () AS nr FROM events e SEMI JOIN sampled USING(t);
    CREATE TABLE lengths AS SELECT t, count(*) AS n FROM mine GROUP BY t;
    CREATE TABLE near AS SELECT nr, g, t, x, y, day, x//350+dx AS cx, y//350+dy AS cy, m+dm AS cm FROM mine, (SELECT unnest([-1,0,1]) AS dx), (SELECT unnest([-1,0,1]) AS dy), (SELECT unnest([-1,0,1]) AS dm);
    CREATE TABLE hits AS SELECT n.g, n.t, e.g AS other, e.t AS other_trip, count(DISTINCT n.nr) AS found FROM near n JOIN events e ON e.x//350=cx AND e.y//350=cy AND e.m=cm AND e.day=n.day AND e.g<>n.g WHERE (e.x-n.x)*(e.x-n.x)+(e.y-n.y)*(e.y-n.y) <= 350*350 GROUP BY ALL HAVING count(DISTINCT n.nr) >= 2""")
rows = connection.execute("""WITH best AS (SELECT g, t, other, max(found) AS found FROM hits GROUP BY ALL)
    SELECT g, other, count(*) FILTER (WHERE found >= 0.7*n) FROM best JOIN lengths USING(t) GROUP BY g, other""").fetchall()
names = {g: (feed, operator) for g, feed, operator in connection.execute("SELECT * FROM groups").fetchall()}
taken = dict(connection.execute("SELECT g, count(*) FROM sampled GROUP BY g").fetchall())
result = {}
for g, trips, events, latitude, longitude in connection.execute("SELECT * FROM sizes").fetchall():
    feed, operator = names[g]
    result[g] = {"feed": feed, "dataset": index.get(feed, {}).get("dataset"), "title": index.get(feed, {}).get("title"), "operator": operator, "trips": trips, "events": events, "at": [round(latitude, 2), round(longitude, 2)], "known": {}}
for g, other, found in rows:
    if found:
        result[g]["known"][other] = round(found / taken[g], 3)
json.dump(result, open(output, "w"), ensure_ascii=False)
print(len(result), "groups")
