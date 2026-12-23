"""Take out trips that a country's files hold more than once. Run after merge_feeds.py.

Usage: python3 -I prep/drop_double_trips.py <database_file> <temporary_folder>

Two trips are the same when they run on the same kind of day, are both trains (or trams, or both buses, or both ships), and
the stops of one are found in the other at the same places (150 m; trains 400 m) and times:
  - within one operator only when all stops and times are equal;
  - between two operators or two files when at least 80 % of the stops agree within two minutes (one minute for trips of up to three stops).
The shorter one goes; if each holds the other, the one of the later file in countries/<country>-feeds.json (or the later id) goes.
Nothing a traveller can use gets lost: a trip with a stop that the other one lacks stays, and where one of the two lets people get on or off, the kept one does
(Renfe's long-distance file forbids it at suburban stops at which the same train is open in the suburban file).
Afterwards every trip has a service of its own set of days. Table doubles keeps every pair, for checking.
"""
import sys
import time

import duckdb

database_file, temporary_folder = sys.argv[1:3]
started = time.time()
connection = duckdb.connect(database_file)
run = connection.execute
run("PRAGMA memory_limit='9GB'")
run("PRAGMA threads=4")
run(f"PRAGMA temp_directory='{temporary_folder}'")
run("PRAGMA preserve_insertion_order=false")

run("""CREATE OR REPLACE TEMP TABLE trip AS
SELECT row_number() OVER (ORDER BY o.priority, t.trip_id)::INTEGER AS n, t.trip_id, r.agency_id, split_part(t.trip_id, ':', 1) AS feed,
       CASE WHEN r.route_type IN ('0', '1', '2', '5', '6', '7') THEN 1 WHEN r.route_type = '4' THEN 2 ELSE 3 END AS sort, d.days
FROM trips t JOIN routes r USING (route_id) JOIN feed_order o ON o.feed = split_part(t.trip_id, ':', 1)
JOIN (SELECT service_id, bit_or(CASE date WHEN '20270107' THEN 1 WHEN '20270108' THEN 2 WHEN '20270102' THEN 4 WHEN '20270103' THEN 8 END)::INTEGER AS days
      FROM active GROUP BY service_id) d USING (service_id)""")
run("""CREATE OR REPLACE TEMP TABLE event AS
SELECT t.n, row_number() OVER (PARTITION BY t.n ORDER BY e.stop_sequence)::INTEGER AS place, count(*) OVER (PARTITION BY t.n)::INTEGER AS stops,
       s.stop_id, s.stop_lat::DOUBLE AS lat, s.stop_lon::DOUBLE AS lon, e.departure_seconds AS dep, e.arrival_seconds AS arr,
       floor(s.stop_lat::DOUBLE / 0.004)::INTEGER AS cy, floor(s.stop_lon::DOUBLE / 0.005)::INTEGER AS cx, t.sort, t.days, t.agency_id
FROM stop_times e JOIN trip t USING (trip_id) JOIN stops s USING (stop_id)""")
print("trips", run("SELECT count(*) FROM trip").fetchone()[0], "stop events", run("SELECT count(*) FROM event").fetchone()[0], round(time.time() - started), "s", flush=True)

# within one operator: everything equal
run("""CREATE OR REPLACE TEMP TABLE same AS WITH mark AS (
  SELECT n, any_value(agency_id) AS agency_id, any_value(days) AS days, hash(list((stop_id, arr, dep) ORDER BY place)) AS mark FROM event GROUP BY n)
SELECT b.n AS gone, a.n AS kept, a.days & b.days AS days, 1.0 AS share FROM mark a JOIN mark b USING (agency_id, mark) WHERE a.n < b.n AND a.days & b.days > 0""")

# between operators: at least two of the first, middle and last stop of the one are found in the other
run("""CREATE OR REPLACE TEMP TABLE probe AS SELECT DISTINCT n, place, lat, lon, dep, sort, days, agency_id, cy + dy AS cy, cx + dx AS cx, floor((dep + dt) / 240)::INTEGER AS bucket
FROM event, (SELECT unnest([-1, 0, 1]) AS dy), (SELECT unnest([-1, 0, 1]) AS dx), (SELECT unnest([-120, 120]) AS dt)
WHERE place IN (1, stops, (stops + 1) // 2)""")
run("""CREATE OR REPLACE TEMP TABLE pair AS SELECT a, b FROM (
  SELECT DISTINCT p.n AS a, e.n AS b, p.place FROM probe p JOIN event e ON p.cy = e.cy AND p.cx = e.cx AND p.bucket = floor(e.dep / 240)::INTEGER AND p.sort = e.sort
  WHERE p.agency_id <> e.agency_id AND p.days & e.days > 0 AND abs(p.dep - e.dep) <= 120
    AND abs(p.lat - e.lat) * 111200 <= CASE WHEN p.sort = 1 THEN 400 ELSE 150 END AND abs(p.lon - e.lon) * 85000 <= CASE WHEN p.sort = 1 THEN 400 ELSE 150 END)
GROUP BY a, b HAVING count(*) >= 2""")
print("pairs to compare", run("SELECT count(*) FROM pair").fetchone()[0], round(time.time() - started), "s", flush=True)
run("""CREATE OR REPLACE TEMP TABLE inside AS SELECT p.a, p.b, count(DISTINCT x.place) AS found, any_value(x.stops) AS stops, any_value(x.days & y.days) AS days
FROM pair p JOIN event x ON x.n = p.a JOIN event y ON y.n = p.b
WHERE abs(x.dep - y.dep) <= CASE WHEN x.stops <= 3 THEN 60 ELSE 120 END
  AND sqrt(pow((x.lat - y.lat) * 111200, 2) + pow((x.lon - y.lon) * 85000, 2)) <= CASE WHEN x.sort = 1 THEN 400 ELSE 150 END
GROUP BY p.a, p.b HAVING count(DISTINCT x.place) >= 0.8 * any_value(x.stops) AND count(DISTINCT x.place) >= 2""")
run("""CREATE OR REPLACE TEMP TABLE gone AS SELECT * FROM same UNION ALL
SELECT i.a, i.b, i.days, i.found / i.stops FROM inside i WHERE NOT EXISTS (SELECT 1 FROM inside j WHERE j.a = i.b AND j.b = i.a) OR i.b < i.a""")
# a call of the trip that goes is held by the kept one when it calls within 10 minutes at the same place
run("""CREATE OR REPLACE TEMP TABLE held AS SELECT g.gone, g.kept, x.place, y.stop_id, y.dep, y.arr
FROM (SELECT DISTINCT gone, kept FROM gone) g JOIN event x ON x.n = g.gone LEFT JOIN event y ON y.n = g.kept AND abs(x.dep - y.dep) <= 600
  AND sqrt(pow((x.lat - y.lat) * 111200, 2) + pow((x.lon - y.lon) * 85000, 2)) <= CASE WHEN x.sort = 1 THEN 400 ELSE 150 END""")
run("CREATE OR REPLACE TEMP TABLE lacking AS SELECT DISTINCT gone, kept FROM held WHERE stop_id IS NULL")
print("double trips kept because the other one lacks a stop:", run("SELECT count(DISTINCT gone) FROM lacking").fetchone()[0])
run("DELETE FROM gone WHERE (gone, kept) IN (SELECT gone, kept FROM lacking)")
run("""CREATE OR REPLACE TEMP TABLE opened AS SELECT k.trip_id, h.stop_id, h.dep, bool_or(c.can_board) AS board, bool_or(c.can_alight) AS alight
FROM held h JOIN gone USING (gone, kept) JOIN trip g ON g.n = h.gone JOIN trip k ON k.n = h.kept JOIN event x ON x.n = h.gone AND x.place = h.place
JOIN stop_times c ON c.trip_id = g.trip_id AND c.stop_id = x.stop_id AND c.departure_seconds = x.dep GROUP BY ALL""")
print("stops opened at the kept trips:", run("""UPDATE stop_times e SET can_board = e.can_board OR o.board, can_alight = e.can_alight OR o.alight FROM opened o
WHERE o.trip_id = e.trip_id AND o.stop_id = e.stop_id AND o.dep = e.departure_seconds AND ((o.board AND NOT e.can_board) OR (o.alight AND NOT e.can_alight))""").fetchone()[0])
run("""CREATE OR REPLACE TABLE doubles AS SELECT g.trip_id AS gone, k.trip_id AS kept, x.days, x.share FROM gone x JOIN trip g ON g.n = x.gone JOIN trip k ON k.n = x.kept""")
run("CREATE OR REPLACE TEMP TABLE left_days AS SELECT t.trip_id, t.days & ~coalesce((SELECT bit_or(days) FROM doubles d WHERE d.gone = t.trip_id), 0) AS days FROM trip t")
print("pairs of files or operators with the most double trips (gone, kept, trips):")
for row in run("""SELECT g.agency_id, k.agency_id, count(DISTINCT gone) FROM doubles d JOIN trip g ON g.trip_id = d.gone JOIN trip k ON k.trip_id = d.kept GROUP BY 1, 2 ORDER BY 3 DESC LIMIT 40""").fetchall():
    print("  ", *row)
for bit, kind in ((1, "weekday"), (2, "friday"), (4, "saturday"), (8, "sunday")):
    print(kind, *run(f"SELECT count(*) FILTER (WHERE t.days & {bit} > 0), count(*) FILTER (WHERE l.days & {bit} > 0) FROM trip t JOIN left_days l USING (trip_id)").fetchone(), "trips before and after")
run("DELETE FROM trips WHERE trip_id NOT IN (SELECT trip_id FROM left_days WHERE days > 0)")
run("DELETE FROM stop_times WHERE trip_id NOT IN (SELECT trip_id FROM trips)")
run("UPDATE trips SET service_id = 'days-' || l.days FROM left_days l WHERE l.trip_id = trips.trip_id")
run("DELETE FROM active")
run("""INSERT INTO active SELECT date, service_id FROM (SELECT DISTINCT service_id, split_part(service_id, '-', 2)::INTEGER AS days FROM trips),
  (VALUES (1, '20270107'), (2, '20270108'), (4, '20270102'), (8, '20270103')) v(bit, date) WHERE days & bit > 0""")
print("done in", round(time.time() - started), "s")
