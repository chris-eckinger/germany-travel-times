# there_and_back.py BUILT-FOLDER ...: bus stops that probably stand in the wrong place, found the way weather services find a wrong reading: compare with the neighbours before and after.
# A stop B between A and C is suspect when going A-B-C needs more than 100 km/h, A-C directly less than 60 km/h, and the way by B is more than 2 km longer; on at least 80% of its calls.
# One minute is added, as times are full minutes. Trips on which more than half of the rides take no time (lists of an area) are left out. A suspect is not a proof: times rounded or set wrongly look the same.
# With --test it moves 1,000 random stops (5% at most) by 1.5, 3, 6 and 12 km and counts how many are found, beside a simple limit of 150 km/h between two stops from 3 km on.
import sys, os, gzip, numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'medical-imaging'))
from legs_by_day import read
test = '--test' in sys.argv
for b in (x for x in sys.argv[1:] if x != '--test'):
    p = read(b + '/stations.bin', ['latitude_e7', 'longitude_e7']); LA, LO = p['latitude_e7'] / 1e7, p['longitude_e7'] / 1e7; n = len(LA)
    d = read(b + '/service-day-weekday.bin', ['trip_first_station', 'trip_hops', 'hop_arrival_station', 'hop_ride', 'hop_dwell']); h = d['trip_hops'].astype(int)
    to = d['hop_arrival_station'].astype(int); fr = np.r_[0, to[:-1]]; fr[np.cumsum(h) - h] = d['trip_first_station']; ride = d['hop_ride'].astype(float); T = np.repeat(np.arange(len(h)), h)
    F = [l.rstrip('\n').split('\t') for l in gzip.open(b + '/trip-facts-weekday.tsv.gz', 'rt', encoding='utf-8')][1:]
    bus = (np.array([f[4] == '3' or f[5][:1] == '7' and len(f[5]) == 3 for f in F]) & (np.bincount(T, ride == 0, len(h)) <= .5 * h))[T]
    k = np.flatnonzero((T[:-1] == T[1:]) & bus[:-1]); A, B, C = fr[k], to[k], to[k + 1]; m = (A != C) & (A != B) & (B != C); k, A, B, C = k[m], A[m], B[m], C[m]
    t, calls = (ride[k] + ride[k + 1] + d['hop_dwell'][k] + 60) / 3600, np.bincount(B, minlength=n)
    def run(la, lo):
        D = lambda i, j: np.hypot((la[i] - la[j]) * 111.2, (lo[i] - lo[j]) * 111.2 * np.cos(np.radians(la[i])))
        ab, bc, ac = D(A, B), D(B, C), D(A, C); bad = (ab + bc - ac > 2) & (np.minimum(ab, bc) > 1) & ((ab + bc) / t > 100) & (ac / t < 60)
        fast = (D(fr, to) > 3) & (D(fr, to) / ((ride + 60) / 3600) > 150) & bus
        return np.bincount(B[bad], minlength=n) >= np.maximum(1, .8 * calls), np.bincount(fr[fast], minlength=n) + np.bincount(to[fast], minlength=n) > 0, ab, bc, ac
    bad, _, ab, bc, ac = run(LA, LO); u = np.flatnonzero(calls); s = np.flatnonzero(bad); s = s[np.argsort(-calls[s])]
    print(f'== {b.split("/")[-2]}: {len(u)} stops, {len(s)} suspect')
    for i in s:
        m = np.flatnonzero(B == i); m = m[np.argmax(((ab + bc) / t)[m])]; f = F[T[k[m]]]
        print(f'  {LA[i]:.4f},{LO[i]:.4f}  {calls[i]} calls; {ab[m]:.1f} + {bc[m]:.1f} km, direct {ac[m]:.1f} km, {t[m] * 60 - 1:.0f} min; line {f[1]} {f[3]}')
    if test:
        rng = np.random.default_rng(1)
        for km in (1.5, 3, 6, 12):
            q, w = rng.choice(u, min(1000, len(u) // 20), False), rng.uniform(0, 2 * np.pi, min(1000, len(u) // 20)); la, lo = LA.copy(), LO.copy()
            la[q] += km * np.sin(w) / 111.2; lo[q] += km * np.cos(w) / 111.2 / np.cos(np.radians(LA[q])); x, y, *_ = run(la, lo); print(f'  moved {km} km: found {x[q].mean():.0%}, by the simple limit {y[q].mean():.0%}, by one of the two {(x | y)[q].mean():.0%}')
