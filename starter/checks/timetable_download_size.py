# How small can one kind of day be made for download? Trip-ordered, similar trips adjacent, small deltas, then standard compression.
import sys, time, zlib, lzma, numpy as np
path, label = sys.argv[1], sys.argv[2]
t0 = time.time()
table = np.fromfile(path, dtype=np.int32).reshape(-1, 6)
day = table[(table[:, 2] >= 0) & (table[:, 2] < 86400)]                      # connections departing on the day itself
dep_station, arr_station, dep_time, arr_time, trip, flags = (day[:, i].copy() for i in range(6)); del table, day
order = np.lexsort((dep_time, trip)); dep_station, arr_station, dep_time, arr_time, trip, flags = (a[order] for a in (dep_station, arr_station, dep_time, arr_time, trip, flags))
count = len(trip); starts = np.flatnonzero(np.r_[True, trip[1:] != trip[:-1]]); lengths = np.diff(np.r_[starts, count]); trips = len(starts)
position = np.arange(count) - np.repeat(starts, lengths)
# sort key that puts trips with the same stop sequence next to each other
sequence_key = np.add.reduceat(arr_station.astype(np.uint64) * (position.astype(np.uint64) * np.uint64(2654435761) + np.uint64(97)), starts)
trip_order = np.lexsort((dep_time[starts], sequence_key, lengths, dep_station[starts]))
row_order = np.concatenate([np.arange(starts[t], starts[t] + lengths[t]) for t in trip_order]) if trips < 50 else None
if row_order is None:                                                        # vectorised version of the line above
    new_starts = np.r_[0, np.cumsum(lengths[trip_order])[:-1]]
    row_order = np.repeat(starts[trip_order] - new_starts, lengths[trip_order]) + np.arange(count)
dep_station, arr_station, dep_time, arr_time, flags, position = (a[row_order] for a in (dep_station, arr_station, dep_time, arr_time, flags, position))
first = position == 0
previous_arrival_station = np.r_[0, arr_station[:-1]]; previous_arrival_time = np.r_[0, arr_time[:-1]]
continues = (~first) & (dep_station == previous_arrival_station)
dwell = np.where(first, 0, dep_time - previous_arrival_time)
streams = {
    "trip: first station": dep_station[first].astype(np.int32), "trip: start time": dep_time[first].astype(np.int32), "trip: number of hops": lengths[trip_order].astype(np.uint16),
    "hop: arrival station": arr_station.astype(np.int32), "hop: ride seconds": np.clip(arr_time - dep_time, 0, 65535).astype(np.uint16),
    "hop: dwell seconds": np.clip(dwell, -32768, 32767).astype(np.int16), "hop: flags": flags.astype(np.uint8),
    "hop: departure station where it is not the previous arrival": dep_station[(~first) & (~continues)].astype(np.int32),
}
raw_total = deflate_total = xz_total = 0
for name, data in streams.items():
    raw = data.tobytes(); deflated = len(zlib.compress(raw, 9)); xz = len(lzma.compress(raw, preset=6))
    raw_total += len(raw); deflate_total += deflated; xz_total += xz
    print(f"  {name:<62} raw {len(raw)/1e6:8.1f} MB   deflate {deflated/1e6:7.1f} MB   xz {xz/1e6:7.1f} MB")
print(f"{label}: {count:,} hops in {trips:,} trips | raw {raw_total/1e6:.0f} MB | deflate {deflate_total/1e6:.1f} MB ({deflate_total/count:.2f} bytes per hop) | xz {xz_total/1e6:.1f} MB ({xz_total/count:.2f} bytes per hop) | {time.time()-t0:.0f} s")
