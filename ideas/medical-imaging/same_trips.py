# same_trips.py FOLDER lat,lon ...: are trips near a point there twice? Counts trips that stop within 6 km, and those with the same stations and times as another one.
import sys, numpy as np
from departures_at import rd, t, la, lo, K, S
for q in sys.argv[2:]:
    y, x = map(float, q.split(',')); near = np.where(((la - y) * 111) ** 2 + ((lo - x) * 111 * np.cos(np.radians(y))) ** 2 < 36)[0]; st = set()
    for i in near: a, b = t['access_offsets'][i:i + 2]; st |= set(t['access_stations'][a:b][t['access_seconds'][a:b] < 900].tolist())
    st = np.array(sorted(st))
    for k in K:
        d = rd(k + '.bin', ['trip_first_station', 'trip_start_time', 'trip_hops', 'hop_arrival_station', 'hop_ride', 'trip_mode']); first = np.r_[0, np.cumsum(d['trip_hops'])]; trip = np.repeat(np.arange(len(first) - 1), d['trip_hops'])
        hit = np.unique(trip[np.isin(d['hop_arrival_station'], st)]); keys = [(d['trip_first_station'][i], d['trip_start_time'][i], d['hop_arrival_station'][first[i]:first[i + 1]].tobytes()) for i in hit]
        print(q, k, len(hit), 'trips', len(set(keys)), 'different', 'by hour', np.bincount((d['trip_start_time'][hit] // 3600).clip(0, 27), minlength=24)[4:24:3])
