import sys, time, duckdb, numpy as np
raw, dbpath, tmpdir, outdir = sys.argv[1:5]
TUESDAY, MONDAY, WEDNESDAY = "20261215", "20261214", "20261216"
con = duckdb.connect(dbpath)
con.execute("PRAGMA memory_limit='5GB'"); con.execute("PRAGMA threads=2"); con.execute(f"PRAGMA temp_directory='{tmpdir}'")
con.execute("PRAGMA preserve_insertion_order=false")
t0 = time.time()
# trips per service day with a time shift in seconds and a dense trip index
con.execute(f"""
CREATE OR REPLACE TABLE day_trips AS
SELECT row_number() OVER () - 1 AS trip_index, t.trip_id, a.date,
       CASE a.date WHEN '{MONDAY}' THEN -86400 WHEN '{TUESDAY}' THEN 0 ELSE 86400 END AS shift_seconds
FROM active a JOIN trips t USING(service_id)
WHERE a.date IN ('{MONDAY}','{TUESDAY}','{WEDNESDAY}')
""")
print("day_trips", con.execute("SELECT date, count(*) FROM day_trips GROUP BY 1 ORDER BY 1").fetchall())
# station = parent station if present, else the stop itself
con.execute("""
CREATE OR REPLACE TABLE stop_station AS
SELECT s.stop_id, coalesce(nullif(s.parent_station,''), s.stop_id) AS station_id FROM stops s
""")
con.execute(f"""
CREATE OR REPLACE TABLE events AS
SELECT d.trip_index, st.stop_sequence::INTEGER AS stop_sequence, ss.station_id,
       (split_part(st.arrival_time,':',1)::INTEGER*3600 + split_part(st.arrival_time,':',2)::INTEGER*60 + split_part(st.arrival_time,':',3)::INTEGER) + d.shift_seconds AS arrival_seconds,
       (split_part(st.departure_time,':',1)::INTEGER*3600 + split_part(st.departure_time,':',2)::INTEGER*60 + split_part(st.departure_time,':',3)::INTEGER) + d.shift_seconds AS departure_seconds,
       coalesce(st.pickup_type,'0') <> '1' AS can_board, coalesce(st.drop_off_type,'0') <> '1' AS can_alight
FROM read_csv('{raw}/stop_times.txt', header=true, all_varchar=true) st
JOIN day_trips d USING(trip_id) JOIN stop_station ss USING(stop_id)
""")
print("events", con.execute("SELECT count(*) FROM events").fetchone(), round(time.time()-t0), "s")
con.execute("""
CREATE OR REPLACE TABLE connections_raw AS
SELECT trip_index, station_id AS departure_station, departure_seconds, can_board,
       lead(station_id) OVER w AS arrival_station, lead(arrival_seconds) OVER w AS arrival_seconds, lead(can_alight) OVER w AS can_alight
FROM events WINDOW w AS (PARTITION BY trip_index ORDER BY stop_sequence)
""")
# keep departures from Tuesday 00:00 up to Wednesday 24:00
con.execute("""
CREATE OR REPLACE TABLE connections AS
SELECT * FROM connections_raw
WHERE arrival_station IS NOT NULL AND departure_seconds >= 0 AND departure_seconds < 2*86400
  AND arrival_seconds >= departure_seconds AND departure_station <> arrival_station
""")
con.execute("DROP TABLE connections_raw")
print("connections", con.execute("SELECT count(*), count(DISTINCT trip_index) FROM connections").fetchone(), round(time.time()-t0), "s")
print("tuesday departures only", con.execute("SELECT count(*) FROM connections WHERE departure_seconds < 86400").fetchone())
con.execute("""
CREATE OR REPLACE TABLE stations AS
WITH used AS (SELECT departure_station AS station_id FROM connections UNION SELECT arrival_station FROM connections)
SELECT row_number() OVER (ORDER BY u.station_id) - 1 AS station_index, u.station_id, s.stop_name,
       s.stop_lat::DOUBLE AS latitude, s.stop_lon::DOUBLE AS longitude
FROM used u JOIN stops s ON s.stop_id = u.station_id
""")
print("stations used", con.execute("SELECT count(*) FROM stations").fetchone())
con.execute("""
CREATE OR REPLACE TABLE trip_dense AS SELECT trip_index, row_number() OVER (ORDER BY trip_index) - 1 AS dense_trip FROM (SELECT DISTINCT trip_index FROM connections)
""")
result = con.execute("""
SELECT a.station_index AS departure_index, b.station_index AS arrival_index, c.departure_seconds, c.arrival_seconds, t.dense_trip,
       (c.can_board::INTEGER + 2*c.can_alight::INTEGER) AS flags
FROM connections c JOIN stations a ON a.station_id = c.departure_station JOIN stations b ON b.station_id = c.arrival_station
JOIN trip_dense t USING(trip_index)
ORDER BY c.departure_seconds DESC, c.arrival_seconds DESC
""").fetchnumpy()
count = len(result["departure_index"])
packed = np.empty((count, 6), dtype=np.int32)
for column, name in enumerate(["departure_index","arrival_index","departure_seconds","arrival_seconds","dense_trip","flags"]):
    packed[:, column] = result[name]
packed.tofile(f"{outdir}/connections.bin")
stations = con.execute("SELECT station_index, latitude, longitude, stop_name FROM stations ORDER BY station_index").fetchall()
np.array([[s[1], s[2]] for s in stations], dtype=np.float64).tofile(f"{outdir}/station_coordinates.bin")
with open(f"{outdir}/station_names.txt", "w", encoding="utf-8") as handle:
    for s in stations: handle.write((s[3] or "").replace("\n"," ") + "\n")
trip_count = int(packed[:,4].max()) + 1
print("written", count, "connections,", len(stations), "stations,", trip_count, "trips;", round(time.time()-t0), "s")
print("median connection minutes", float(np.median((packed[:,3]-packed[:,2])/60.0)))
