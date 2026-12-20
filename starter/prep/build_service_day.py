# One service day (all trips that start on the chosen date, with their own clock times, which can run past 24:00),
# packed for download: trips with the same stop sequence next to each other, small differences, then deflate.
import sys, json, time, zlib, base64, duckdb, numpy as np
raw, dbpath, tmpdir, date, workdir, sitedir = sys.argv[1:7]
t0 = time.time()
con = duckdb.connect(dbpath); con.execute("PRAGMA memory_limit='5GB'"); con.execute("PRAGMA threads=2"); con.execute(f"PRAGMA temp_directory='{tmpdir}'")
con.execute(f"CREATE OR REPLACE TEMP TABLE service_trips AS SELECT row_number() OVER () - 1 AS trip_index, t.trip_id FROM active a JOIN trips t USING(service_id) WHERE a.date = '{date}'")
result = con.execute(f"""
WITH events AS (
  SELECT d.trip_index, st.stop_sequence::INTEGER AS stop_sequence, g.station_index,
         split_part(st.arrival_time,':',1)::INTEGER*3600 + split_part(st.arrival_time,':',2)::INTEGER*60 + split_part(st.arrival_time,':',3)::INTEGER AS arrival_seconds,
         split_part(st.departure_time,':',1)::INTEGER*3600 + split_part(st.departure_time,':',2)::INTEGER*60 + split_part(st.departure_time,':',3)::INTEGER AS departure_seconds,
         coalesce(st.pickup_type,'0') <> '1' AS can_board, coalesce(st.drop_off_type,'0') <> '1' AS can_alight
  FROM read_csv('{raw}/stop_times.txt', header=true, all_varchar=true) st JOIN service_trips d USING(trip_id) JOIN stop_station ss USING(stop_id) JOIN global_stations g USING(station_id)),
hops AS (SELECT trip_index, stop_sequence, station_index AS departure_station, departure_seconds, can_board,
                lead(station_index) OVER w AS arrival_station, lead(arrival_seconds) OVER w AS arrival_seconds, lead(can_alight) OVER w AS can_alight
         FROM events WINDOW w AS (PARTITION BY trip_index ORDER BY stop_sequence))
SELECT trip_index, departure_station, arrival_station, departure_seconds, arrival_seconds, (can_board::INTEGER + 2*can_alight::INTEGER) AS flags
FROM hops WHERE arrival_station IS NOT NULL AND arrival_seconds >= departure_seconds AND departure_station <> arrival_station AND departure_seconds >= 0 AND departure_seconds < 259200
ORDER BY trip_index, stop_sequence""").fetchnumpy()
trip = result["trip_index"].astype(np.int64); dep_station = result["departure_station"].astype(np.int32); arr_station = result["arrival_station"].astype(np.int32)
dep_time = result["departure_seconds"].astype(np.int32); arr_time = result["arrival_seconds"].astype(np.int32); flags = result["flags"].astype(np.uint8); del result
count = len(trip); starts = np.flatnonzero(np.r_[True, trip[1:] != trip[:-1]]); lengths = np.diff(np.r_[starts, count]); trips = len(starts)
print(f"{count:,} hops in {trips:,} trips | latest departure {dep_time.max()/3600:.1f} h | longest ride {(arr_time-dep_time).max()/3600:.1f} h | most hops in a trip {lengths.max()} | {time.time()-t0:.0f} s", flush=True)
# trips with the same stop sequence next to each other
position = np.arange(count) - np.repeat(starts, lengths)
sequence_key = np.add.reduceat(arr_station.astype(np.uint64) * (position.astype(np.uint64) * np.uint64(2654435761) + np.uint64(97)), starts)
trip_order = np.lexsort((dep_time[starts], sequence_key, lengths, dep_station[starts]))
new_starts = np.r_[0, np.cumsum(lengths[trip_order])[:-1]]
row_order = np.repeat(starts[trip_order] - new_starts, lengths[trip_order]) + np.arange(count)
dep_station, arr_station, dep_time, arr_time, flags, position = (a[row_order] for a in (dep_station, arr_station, dep_time, arr_time, flags, position))
first = position == 0
previous_arrival_station = np.r_[0, arr_station[:-1]]; previous_arrival_time = np.r_[0, arr_time[:-1]]
dwell = np.where(first, 0, dep_time - previous_arrival_time); ride = arr_time - dep_time
mismatch = np.flatnonzero((~first) & (dep_station != previous_arrival_station))
print(f"dwell range {dwell.min()} .. {dwell.max()} s | hops whose departure station is not the previous arrival: {len(mismatch):,}")
assert ride.max() < 65536 and 0 <= dwell.min() and dwell.max() < 65536 and dep_time.max() < 2**18 and trips < 2**20 and lengths.max() < 65536
streams = {
    "trip_first_station": dep_station[first].astype("<i4"), "trip_start_time": dep_time[first].astype("<i4"), "trip_hops": lengths[trip_order].astype("<u2"),
    "hop_arrival_station": arr_station.astype("<i4"), "hop_ride": ride.astype("<u2"), "hop_dwell": dwell.astype("<u2"), "hop_flags": flags.astype("<u1"),
    "mismatch_hop": mismatch.astype("<i4"), "mismatch_station": dep_station[mismatch].astype("<i4"),
}
package = {"date": date, "hops": int(count), "trips": int(trips), "streams": {}}; packed_total = 0
for name, data in streams.items():
    packed = zlib.compress(data.tobytes(), 9); packed_total += len(packed)
    package["streams"][name] = {"type": data.dtype.str, "count": int(len(data)), "deflate_base64": base64.b64encode(packed).decode()}
    print(f"  {name:<22} {len(data):>11,} values  raw {data.nbytes/1e6:7.1f} MB  packed {len(packed)/1e6:6.2f} MB")
json.dump(package, open(f"{sitedir}/timetable-weekday.json", "w"), separators=(",", ":"))
# the same day in plain arrays for checking the unpacking
np.savez(f"{workdir}/service_day_check.npz", dep_station=dep_station, arr_station=arr_station, dep_time=dep_time, ride=ride, flags=flags)
print(f"packed total {packed_total/1e6:.1f} MB | {time.time()-t0:.0f} s")
