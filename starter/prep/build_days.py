# Build one connection table per day type on a shared station numbering, so results can be compared between days.
import sys, time, duckdb, numpy as np
from scipy.spatial import cKDTree
raw, dbpath, tmpdir, outdir = sys.argv[1:5]
DAY_TYPES = [  # label, previous day (late-night overlay), the day itself, next day
    ("tue", "20261214", "20261215", "20261216"), ("wed", "20261215", "20261216", "20261217"),
    ("fri", "20261217", "20261218", "20261219"), ("sat", "20261218", "20261219", "20261220"),
    ("sun", "20261219", "20261220", "20261221"), ("holiday_tue", "20270104", "20270105", "20270106"),
]
con = duckdb.connect(dbpath)
con.execute("PRAGMA memory_limit='5GB'"); con.execute("PRAGMA threads=2"); con.execute(f"PRAGMA temp_directory='{tmpdir}'"); con.execute("PRAGMA preserve_insertion_order=false")
t0 = time.time()
con.execute("CREATE OR REPLACE TABLE stop_station AS SELECT s.stop_id, coalesce(nullif(s.parent_station,''), s.stop_id) AS station_id FROM stops s")
con.execute("""CREATE OR REPLACE TABLE global_stations AS
SELECT row_number() OVER (ORDER BY g.station_id) - 1 AS station_index, g.station_id, s.stop_name, s.stop_lat::DOUBLE AS latitude, s.stop_lon::DOUBLE AS longitude
FROM (SELECT DISTINCT station_id FROM stop_station) g JOIN stops s ON s.stop_id = g.station_id""")
stations = con.execute("SELECT latitude, longitude, stop_name FROM global_stations ORDER BY station_index").fetchall()
coordinates = np.array([[s[0], s[1]] for s in stations], dtype=np.float64); coordinates.tofile(f"{outdir}/station_coordinates.bin")
open(f"{outdir}/station_names.txt", "w", encoding="utf-8").write("\n".join((s[2] or "").replace("\n", " ") for s in stations) + "\n")
x_metres = coordinates[:, 1] * 111320.0 * np.cos(np.radians(coordinates[:, 0])); y_metres = coordinates[:, 0] * 110574.0
points = np.column_stack([x_metres, y_metres]); points.astype(np.float32).tofile(f"{outdir}/station_xy.bin")
pairs = cKDTree(points).query_pairs(400.0, output_type="ndarray")
walk_seconds = np.ceil(np.hypot(*(points[pairs[:, 0]] - points[pairs[:, 1]]).T) * 1.25 / (4.8 / 3.6)).astype(np.int32)
source = np.concatenate([pairs[:, 0], pairs[:, 1]]); target = np.concatenate([pairs[:, 1], pairs[:, 0]]); seconds = np.concatenate([walk_seconds, walk_seconds])
order = np.argsort(source, kind="stable"); offsets = np.zeros(len(points) + 1, dtype=np.int64); np.add.at(offsets, source + 1, 1)
np.cumsum(offsets).astype(np.int32).tofile(f"{outdir}/footpath_offsets.bin"); target[order].astype(np.int32).tofile(f"{outdir}/footpath_targets.bin"); seconds[order].astype(np.int32).tofile(f"{outdir}/footpath_seconds.bin")
print("global stations", len(stations), "footpath pairs", len(pairs), round(time.time() - t0), "s", flush=True)
for label, previous_day, day, next_day in DAY_TYPES:
    con.execute(f"""CREATE OR REPLACE TABLE day_trips AS
    SELECT row_number() OVER () - 1 AS trip_index, t.trip_id,
           CASE a.date WHEN '{previous_day}' THEN -86400 WHEN '{day}' THEN 0 ELSE 86400 END AS shift_seconds
    FROM active a JOIN trips t USING(service_id) WHERE a.date IN ('{previous_day}','{day}','{next_day}')""")
    con.execute(f"""CREATE OR REPLACE TABLE events AS
    SELECT d.trip_index, st.stop_sequence::INTEGER AS stop_sequence, g.station_index,
           (split_part(st.arrival_time,':',1)::INTEGER*3600 + split_part(st.arrival_time,':',2)::INTEGER*60 + split_part(st.arrival_time,':',3)::INTEGER) + d.shift_seconds AS arrival_seconds,
           (split_part(st.departure_time,':',1)::INTEGER*3600 + split_part(st.departure_time,':',2)::INTEGER*60 + split_part(st.departure_time,':',3)::INTEGER) + d.shift_seconds AS departure_seconds,
           coalesce(st.pickup_type,'0') <> '1' AS can_board, coalesce(st.drop_off_type,'0') <> '1' AS can_alight
    FROM read_csv('{raw}/stop_times.txt', header=true, all_varchar=true) st
    JOIN day_trips d USING(trip_id) JOIN stop_station ss USING(stop_id) JOIN global_stations g USING(station_id)""")
    result = con.execute("""
    WITH hops AS (SELECT trip_index, station_index AS departure_index, departure_seconds, can_board,
                         lead(station_index) OVER w AS arrival_index, lead(arrival_seconds) OVER w AS arrival_seconds, lead(can_alight) OVER w AS can_alight
                  FROM events WINDOW w AS (PARTITION BY trip_index ORDER BY stop_sequence))
    SELECT departure_index, arrival_index, departure_seconds, arrival_seconds, trip_index, (can_board::INTEGER + 2*can_alight::INTEGER) AS flags
    FROM hops WHERE arrival_index IS NOT NULL AND departure_seconds >= 0 AND departure_seconds < 2*86400 AND arrival_seconds >= departure_seconds AND departure_index <> arrival_index
    ORDER BY departure_seconds DESC, arrival_seconds DESC""").fetchnumpy()
    count = len(result["departure_index"]); packed = np.empty((count, 6), dtype=np.int32)
    for column, name in enumerate(["departure_index", "arrival_index", "departure_seconds", "arrival_seconds", "trip_index", "flags"]): packed[:, column] = result[name]
    packed.tofile(f"{outdir}/connections_{label}.bin")
    print(label, "connections", count, "of which departing on the day itself", int((packed[:, 2] < 86400).sum()), "| trips", int(packed[:, 4].max()) + 1, "|", round(time.time() - t0), "s", flush=True)
    del result, packed
