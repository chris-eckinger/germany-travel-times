"""Idea 62: python3 fringe_twins.py <checkout with country-data/> <country A> <country B>: trips of both files that call at three or more shared places, always the same minutes apart (+-2). Unlike fringe.py, hourly lines at one stop cannot fool it as easily."""
import sys, collections, numpy as np
R, a, b = sys.argv[1:4]; sys.path.insert(0, R + "/prep"); from container import read_container
def load(c):
    p = f"{R}/country-data/{c}/built/"; s, d = read_container(p + "stations.bin")[1], read_container(p + "service-day-weekday.bin")[1]; n = d["trip_hops"].astype(int); first = np.concatenate([[0], np.cumsum(n)[:-1]]); trip = np.repeat(np.arange(len(n)), n)
    run = np.concatenate([[0], np.cumsum(d["hop_ride"].astype(np.int64) + d["hop_dwell"])]); t = d["trip_start_time"][trip] + run[1:] - run[first][trip] - d["hop_dwell"]
    o, raw = s["name_offsets"], s["names_utf8"].tobytes(); return s["latitude_e7"] / 1e7, s["longitude_e7"] / 1e7, trip, d["hop_arrival_station"], t // 60, lambda k: raw[o[k]:o[k + 1]].decode()[:32]
A, B = load(a), load(b); near = collections.defaultdict(list); grid = collections.defaultdict(list)
for j in np.unique(B[3]): grid[(int(B[0][j] * 200), int(B[1][j] * 200))].append(j)
for u in np.unique(A[3]):
    y, x = int(A[0][u] * 200), int(A[1][u] * 200); near[u] = [j for p in (-1, 0, 1) for q in (-1, 0, 1) for j in grid.get((y + p, x + q), ()) if np.hypot(A[0][u] - B[0][j], (A[1][u] - B[1][j]) * .63) < .0036]
near = {u: v for u, v in near.items() if v}; calls = collections.defaultdict(list); want = {j for v in near.values() for j in v}
for i in np.flatnonzero(np.isin(B[3], list(want))): calls[B[3][i]].append((B[4][i], B[2][i]))
hits = collections.defaultdict(set)
for i in np.flatnonzero(np.isin(A[3], list(near))):
    for j in near[A[3][i]]:
        for t, q in calls[j]:
            x = t - A[4][i]
            if abs(x) <= 90: hits[(A[2][i], q)].add((int(A[3][i]), int(x)))
C = collections.Counter(); show = collections.defaultdict(list)
for (p, q), v in hits.items():
    x = np.array([m for _, m in v]); places = {u for u, _ in v}; mid = int(np.median(x)); ok = {u for u, m in v if abs(m - mid) <= 2}; far = max((np.hypot(A[0][u] - A[0][w], (A[1][u] - A[1][w]) * .63) * 111 for u in ok for w in ok), default=0)
    if len(ok) >= 3 and far > 60: C[mid] += 1; show[mid].append((len(ok), p, q, sorted(ok)))
print(a, b, "trips on both, by minutes apart (B minus A):", C.most_common(8))
for m, _ in C.most_common(4):
    for k, p, q, ok in sorted(show[m], reverse=True)[:3]: print(f"  {m:+d}: {k} places:", ", ".join(f"{A[5](u)} {int(A[4][(A[2] == p) & (A[3] == u)][0]) // 60:02d}:{int(A[4][(A[2] == p) & (A[3] == u)][0]) % 60:02d}" for u in sorted(ok, key=lambda u: A[4][(A[2] == p) & (A[3] == u)][0])[:5]))
