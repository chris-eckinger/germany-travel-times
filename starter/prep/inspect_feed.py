import sys, duckdb
raw = sys.argv[1]
con = duckdb.connect(sys.argv[2])
con.execute("PRAGMA memory_limit='5GB'"); con.execute("PRAGMA threads=2"); con.execute(f"PRAGMA temp_directory='{sys.argv[3]}'")
for name in ["calendar","calendar_dates","trips","routes","stops"]:
    con.execute(f"CREATE OR REPLACE TABLE {name} AS SELECT * FROM read_csv('{raw}/{name}.txt', header=true, all_varchar=true)")
print(con.execute("SELECT min(start_date), max(end_date) FROM calendar").fetchall())
print(con.execute("SELECT min(date), max(date), count(*) FROM calendar_dates").fetchall())
# active trips per date in window
con.execute("""
CREATE OR REPLACE TABLE dates AS
SELECT strftime(d, '%Y%m%d') AS date, dayofweek(d) AS dow FROM generate_series(DATE '2026-12-14', DATE '2027-01-17', INTERVAL 1 DAY) t(d)
""")
con.execute("""
CREATE OR REPLACE TABLE active AS
WITH base AS (
  SELECT d.date, c.service_id FROM dates d JOIN calendar c
    ON d.date BETWEEN c.start_date AND c.end_date
   AND ((d.dow=1 AND c.monday='1') OR (d.dow=2 AND c.tuesday='1') OR (d.dow=3 AND c.wednesday='1') OR (d.dow=4 AND c.thursday='1')
     OR (d.dow=5 AND c.friday='1') OR (d.dow=6 AND c.saturday='1') OR (d.dow=0 AND c.sunday='1'))
), minus AS (SELECT date, service_id FROM calendar_dates WHERE exception_type='2'),
plus AS (SELECT date, service_id FROM calendar_dates WHERE exception_type='1')
SELECT * FROM base WHERE (date, service_id) NOT IN (SELECT date, service_id FROM minus)
UNION SELECT * FROM plus WHERE date IN (SELECT date FROM dates)
""")
rows = con.execute("""
SELECT a.date, any_value(d.dow) dow, count(DISTINCT a.service_id) services, count(*) trips
FROM active a JOIN trips t USING(service_id) JOIN dates d USING(date) GROUP BY a.date ORDER BY a.date
""").fetchall()
names = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"]
for r in rows: print(r[0], names[r[1]], "services", r[2], "trips", r[3])
print("route types:", con.execute("SELECT route_type, count(*) FROM routes GROUP BY 1 ORDER BY 2 DESC").fetchall())
print("stops by location_type:", con.execute("SELECT coalesce(location_type,''), count(*) FROM stops GROUP BY 1 ORDER BY 2 DESC").fetchall())
print("stops with parent:", con.execute("SELECT count(*) FROM stops WHERE parent_station IS NOT NULL AND parent_station<>''").fetchall())
print("bbox:", con.execute("SELECT min(stop_lat::DOUBLE), max(stop_lat::DOUBLE), min(stop_lon::DOUBLE), max(stop_lon::DOUBLE) FROM stops").fetchall())
