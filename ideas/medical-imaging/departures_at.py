# departures_at.py FOLDER lat,lon km ... : vehicles stopping near a point, per kind of day (arrivals of hops by hour)
import sys, numpy as np, struct
S = sys.argv[1]
def rd(f, want):
    b = np.memmap(S + '/' + f, 'u1', 'r'); h = bytes(b[:8192]); o = {}
    for e in range(struct.unpack_from('<I', h, 12)[0]):
        at = 64 + 40 * e; nm = h[at:at + 24].rstrip(b'\0').decode(); c, off, size = struct.unpack_from('<III', h, at + 28)
        if nm in want: o[nm] = np.frombuffer(b, {1: 'u1', 2: '<u2', 4: '<i4'}[h[at + 24]], c, off)
    return o
t = rd('tiles.bin', ['latitude_e7', 'longitude_e7', 'access_offsets', 'access_stations', 'access_seconds']); la, lo = t['latitude_e7'] / 1e7, t['longitude_e7'] / 1e7
K = ['weekday', 'friday', 'saturday', 'sunday']; D = {k: rd(k + '.bin', ['trip_first_station', 'trip_hops', 'hop_arrival_station', 'trip_mode', 'trip_start_time', 'hop_ride', 'hop_dwell']) for k in K}
for q in sys.argv[2:]:
    y, x = map(float, q.split(',')); near = np.where((abs(la - y) * 111) ** 2 + (abs(lo - x) * 111 * np.cos(np.radians(y))) ** 2 < 6 ** 2)[0]; st = set()
    for i in near:
        a, b = t['access_offsets'][i:i + 2]; w = t['access_seconds'][a:b] if 'access_seconds' in t else None; st |= set(t['access_stations'][a:b][np.asarray(w) < 1500].tolist())
    print(q, len(near), 'tiles', len(st), 'stops', {k: (int(np.isin(D[k]['hop_arrival_station'], list(st)).sum()), int(np.isin(D[k]['trip_first_station'], list(st)).sum())) for k in K}, '(stops made, trips starting)')
