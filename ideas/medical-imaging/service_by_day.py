# service_by_day.py FOLDER: stops made per area (about 10 km) and kind of day. Where the week has much less than the weekend, a timetable is probably missing.
import sys, numpy as np, struct
from departures_at import rd
S = sys.argv[1]; t = rd('tiles.bin', ['latitude_e7', 'longitude_e7', 'access_offsets', 'access_stations', 'access_seconds']); la, lo = t['latitude_e7'] / 1e7, t['longitude_e7'] / 1e7
tile = np.repeat(np.arange(len(la)), np.diff(t['access_offsets'])); order = np.argsort(-t['access_seconds'].astype(int)); st = t['access_stations'][order]; ns = 1000000
sla, slo = np.full(ns, np.nan), np.full(ns, np.nan); sla[st] = la[tile[order]]; slo[st] = lo[tile[order]]
K = ['weekday', 'friday', 'saturday', 'sunday']; C = []
for k in K: d = rd(k + '.bin', ['hop_arrival_station', 'trip_first_station']); C.append(np.bincount(d['hop_arrival_station'], minlength=ns) + np.bincount(d['trip_first_station'], minlength=ns))
C = np.array(C, 'f8'); ok = ~np.isnan(sla); cell = np.round(sla[ok] / .1).astype(int) * 100000 + np.round(slo[ok] / .16).astype(int) + 50000; u, inv = np.unique(cell, return_inverse=True)
A = np.array([np.bincount(inv, C[i][ok]) for i in range(4)]); y = np.bincount(inv, sla[ok]) / np.bincount(inv); x = np.bincount(inv, slo[ok]) / np.bincount(inv)
print(len(u), 'areas, stops made', dict(zip(K, A.sum(1))))
wd, we = A[0], np.maximum(A[2], A[3])
for label, bad in (('no service in the week, some at the weekend', (wd == 0) & (we >= 4)), ('week below 70% of the better weekend day, at least 100 stops made', (wd > 0) & (wd < .7 * we) & (we >= 100)), ('Friday below half of Monday-Thursday or the reverse', (np.minimum(A[0], A[1]) < .5 * np.maximum(A[0], A[1])) & (A[:2].max(0) >= 100)), ('nothing at the weekend at all, 200 or more in the week', (we == 0) & (wd >= 200))):
    i = np.where(bad)[0]; i = i[np.argsort(-A[:, i].max(0))]; print(f'\n{label}: {len(i)} areas'); [print(f'  {y[j]:.2f},{x[j]:.2f}', A[:, j].astype(int)) for j in i[:28]]
