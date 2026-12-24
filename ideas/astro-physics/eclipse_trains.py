"""Idea 57: python3 eclipse_trains.py <checkout with country-data/> points <points.npy>     writes Spain's stops (for eclipse.py)
           python3 eclipse_trains.py <checkout> search <circumstances.npy> <out.npz>      for every stop: the latest departure to be under the shadow in time, and with how many seconds of totality
Own small search: changes at the stop or within 800 m (4.5 km/h, detour 1.3), 5 minutes for a change. Only trips that start on the day itself."""
import sys, gzip, numpy as np
sys.path.insert(0, sys.argv[1] + "/prep"); from container import read_container
B = sys.argv[1] + "/country-data/spain/built/"; s = read_container(B + "stations.bin")[1]; la, lo = s["latitude_e7"] / 1e7, s["longitude_e7"] / 1e7
if sys.argv[2] == "points": np.save(sys.argv[3], np.c_[la, lo]); sys.exit()
o = s["name_offsets"]; raw = s["names_utf8"].tobytes(); name = [raw[o[i]:o[i + 1]].decode() for i in range(len(la))]
start, dur, cover = np.load(sys.argv[3]).T; start = np.where(np.isnan(start), 0, (start + 2) * 3600)  # Spanish summer time
F = [r.split("\t") for r in gzip.open(B + "trip-facts-weekday.tsv.gz", "rt", encoding="utf-8").read().rstrip("\n").split("\n")[1:]]
d = read_container(B + "service-day-weekday.bin")[1]; n = d["trip_hops"].astype(np.int64); at = np.r_[0, np.cumsum(n)]; ride, dwell = d["hop_ride"].astype(np.int64), d["hop_dwell"].astype(np.int64); ride[d["long_ride_hop"]] = d["long_ride_seconds"]; dwell[d["long_dwell_hop"]] = d["long_dwell_seconds"]
C = []
for t in range(len(n)):
    u, now = int(d["trip_first_station"][t]), int(d["trip_start_time"][t])
    if now > 11 * 3600: continue
    for j in range(at[t], at[t + 1]):
        go = now + (dwell[j] if j > at[t] else 0); now = go + ride[j]; v = int(d["hop_arrival_station"][j]); C.append((int(go), int(now), u, v, t)); u = v
        if now > 11 * 3600: break
C.sort(reverse=True)
x, y = lo * 111.2 * np.cos(np.radians(la)), la * 111.2; cell = {}
for i in range(len(la)): cell.setdefault((int(x[i] // .8), int(y[i] // .8)), []).append(i)
near = [[] for _ in la]
for i in range(len(la)):
    a, b = int(x[i] // .8), int(y[i] // .8)
    for q in (q for da in (-1, 0, 1) for db in (-1, 0, 1) for q in cell.get((a + da, b + db), ())):
        z = np.hypot(x[i] - x[q], y[i] - y[q])
        if z <= .8: near[i].append((q, int(z * 1.3 / 4.5 * 3600)))
def search(want):  # latest departure from every stop to stand at a stop with at least `want` seconds of totality, 5 minutes before it starts
    L = np.where(dur >= want, start - 300, -1e9); there = L > 0; B = L.copy(); how = {}; on = {}  # L: be at the stop by; B: be ready to board by
    for go, arr, u, v, t in C:
        if t in on or arr <= L[v]:
            if t not in on: on[t] = (v, arr)
            if go > B[u] and not there[u]:
                for q, w in near[u]:
                    e = go - w - 300
                    if e > L[q] and not there[q]: L[q] = e
                B[u] = go; how[u] = (t, *on[t], go)
    return B, how, there
def tell(i, how, there):
    out = []
    while not there[i] and len(out) < 9:
        c = [(how[q][3] - w, q) for q, w in near[i] if q in how] ; c = max(c)[1] if c else None
        if c is None: break
        t, v, arr, go = how[c]; out.append(f"{F[t][1]} {F[t][2]}".strip() + f" {name[c]} {go // 3600}:{go // 60 % 60:02d} > {name[v]} {arr // 3600}:{arr // 60 % 60:02d}"); r = [q for q, w in near[v] if there[q]]; i = r[0] if r else v
    return " | ".join(out)
if __name__ == "__main__":
    print("stops with totality", int((dur > 0).sum()), "of", len(dur), "| longest", name[int(np.argmax(dur))], round(dur.max())); R = {}
    P = {"Madrid": (40.407, -3.691), "Córdoba": (37.888, -4.789), "Seville": (37.392, -5.975), "Granada": (37.184, -3.609), "Zaragoza": (41.659, -.911), "Barcelona": (41.379, 2.140), "Valencia": (39.459, -.382), "Jaén": (37.774, -3.790), "Toledo": (39.862, -4.011), "Málaga": (36.711, -4.432), "Marbella": (36.516, -4.886), "Cádiz": (36.528, -6.288), "Jerez": (36.680, -6.126), "Almería": (36.835, -2.456)}
    for want in (1, 60, 120, 150, 180, 210, 240, 260):
        L, how, there = search(want); R[want] = L; print(f"-- at least {want // 60}:{want % 60:02d}: {int(there.sum())} stops lie there, {int((L > 0).sum())} reach it on the morning")
        for c, (a, b) in P.items():
            near_c = np.flatnonzero(np.hypot((la - a) * 111.2, (lo - b) * 88) < 1.2); i = near_c[np.argmax(L[near_c])] if len(near_c) else None
            if i is None or L[i] <= 0: print("  ", c, "-"); continue
            print("  ", c, "is there" if there[i] else f"{int(L[i]) // 3600}:{int(L[i]) // 60 % 60:02d}  " + tell(i, how, there))
    np.savez(sys.argv[4], la=la, lo=lo, dur=dur, start=start, cover=cover, **{f"L{k}": v for k, v in R.items()})
