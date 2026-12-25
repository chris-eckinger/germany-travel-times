"""Idea 55: python3 marathon_check.py <checkout with country-data/>: do the two routes of the picture hold in the finished day of Germany (trains only, 5 minutes for a change, an hour in each city)?"""
import sys, gzip, numpy as np
sys.path.insert(0, sys.argv[1] + "/prep"); from container import read_container
B = sys.argv[1] + "/country-data/germany/built/"; h, d = read_container(B + "service-day-weekday.bin"); s = read_container(B + "stations.bin")[1]; la, lo = s["latitude_e7"] / 1e7, s["longitude_e7"] / 1e7
print({k: h[k] for k in h if "date" in k}); F = [r.split("\t") for r in gzip.open(B + "trip-facts-weekday.tsv.gz", "rt", encoding="utf-8").read().rstrip("\n").split("\n")[1:]]
n = d["trip_hops"].astype(np.int64); at = np.r_[0, np.cumsum(n)]; ride, dwell = d["hop_ride"].astype(np.int64), d["hop_dwell"].astype(np.int64); ride[d["long_ride_hop"]] = d["long_ride_seconds"]; dwell[d["long_dwell_hop"]] = d["long_dwell_seconds"]; C = []
for t in np.flatnonzero(d["trip_mode"] == 2):
    u, now = int(d["trip_first_station"][t]), int(d["trip_start_time"][t])
    for j in range(at[t], at[t + 1]):
        go = now + (dwell[j] if j > at[t] else 0); now = go + ride[j]; v = int(d["hop_arrival_station"][j]); C.append((int(go), int(now), u, v, int(t), int(j - at[t]))); u = v
C.sort(); ticket = d["trip_deutschlandticket"]
P = {"Berlin": (52.525, 13.369), "Potsdam": (52.391, 13.067), "Bremen": (53.083, 8.814), "Hamburg": (53.553, 10.007), "Schwerin": (53.635, 11.407), "Hanover": (52.377, 9.741), "Magdeburg": (52.130, 11.627), "Kiel": (54.315, 10.132)}
near = lambda c, km: np.flatnonzero(np.hypot((la - P[c][0]) * 111.2, (lo - P[c][1]) * 68) < km)
for only, route, start in ((0, "Berlin Potsdam Magdeburg Hanover Bremen Hamburg Kiel", 6 * 3600 + 1200), (1, "Magdeburg Potsdam Berlin Schwerin Hamburg Kiel", 7 * 3600 + 600)):
    R = route.split(); now = start; print("D-Ticket only" if only else "all trains", R[0], f"{now // 3600}:{now // 60 % 60:02d}")
    for a, b in zip(R, R[1:]):
        go = now + 3600; best = {int(q): go for q in near(a, .4)}; back = {}; on = {}
        for dep, arr, u, v, t, j in C:
            if only and not ticket[t]: continue
            if t in on or best.get(u, 1e9) + (300 if u in back else 0) <= dep:
                if t not in on: on[t] = (u, dep)
                if arr < best.get(v, 1e9): best[v] = arr; back[v] = (t, *on[t], arr)
        q = min((int(q) for q in near(b, .4)), key=lambda q: best.get(q, 1e9)); now = best[q]; legs = []
        while q in back: t, u, dep, arr = back[q]; legs.append(f"{F[t][1]} {F[t][2]} {dep // 3600}:{dep // 60 % 60:02d}-{arr // 3600}:{arr // 60 % 60:02d}"); q = u
        print(f"  {b} {now // 3600}:{now // 60 % 60:02d}   {' + '.join(legs[::-1])}")
