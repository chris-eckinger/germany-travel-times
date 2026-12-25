"""Idea 56, effect: python3 destripe_effect.py <checkout> <residents.npz> [<checkout with repaired days>]. With the third: before and after the repair. Without it: The named quick lines of Germany drive at the pace of the others; how much later are the homes around some towns reached?
A small search of its own (not the engine): leave the town's station at every full hour from 6 to 20 o'clock, trips within 60 km, 2 minutes for a change, walks in straight lines times 1.3 at 4.8 km/h: up to 600 m between stops, up to 2.5 km home, or all the way on foot."""
import sys, tempfile, numpy as np
R, PEOPLE, *MORE = sys.argv[1:]; sys.argv = ["x", R]; import destripe as S
with tempfile.TemporaryDirectory() as d: D = S.C.load(d, R, {"stations": "country-data/germany/built/stations.bin", "weekday": "country-data/germany/built/service-day-weekday.bin"}, "germany", "weekday")
names, num = S.lines("germany", D); o, k, m, _ = S.solve(*S.table(D, num)[:3]); bad = np.zeros(len(names), bool); bad[np.flatnonzero((k >= S.PAIRS) & (m >= S.MINUTES) & (o <= S.LOW))] = True
own, t, s, la, lo = D["own"], D["time"].astype(np.int64), D["station"], D["la"], D["lo"]; first = np.flatnonzero(np.r_[True, own[1:] != own[:-1]]); t0 = t[first][own if own.max() + 1 == len(first) else np.cumsum(np.r_[False, own[1:] != own[:-1]])]
f = np.where(bad[num[own]], 1 / np.r_[o, np.ones(len(names) - len(o))][num[own]], 1); slow = t0 + np.round((t - t0) * f / 60).astype(np.int64) * 60; slow = np.where(bad[num[own]], slow, t)
if len(MORE):
    S.C.ROOT = MORE[0]
    with tempfile.TemporaryDirectory() as d: N = S.C.load(d, ".", {"stations": "country-data/germany/built/stations.bin", "weekday": "country-data/germany/built/service-day-weekday.bin"}, "germany", "weekday")
    assert (N["own"] == own).all(); slow = N["time"].astype(np.int64); bad = np.isin(np.arange(len(names)), num[own[slow != t]])
z = np.load(PEOPLE); g = z["de"] & (z["pop"] > 0); hy, hx, w = z["lat"][g], z["lon"][g], z["pop"][g]; PACE = 1.3 / 1.3333
P = {"Parchim": (53.426, 11.848), "Ludwigslust": (53.330, 11.497), "Schwerin": (53.635, 11.407), "Hagenow": (53.431, 11.193), "Bad König": (49.741, 9.007), "Salzwedel": (52.855, 11.153), "Korbach": (51.277, 8.873), "Landsberg": (48.050, 10.879), "Neunburg vorm Wald": (49.347, 12.388), "Nordhorn": (52.432, 7.070), "Stade": (53.601, 9.477)}
for town, (y, x) in P.items():
    c = np.cos(np.radians(y)) * 111200; X, Y = (lo - x) * c, (la - y) * 111200; inside = np.hypot(X, Y) < 60000; e = np.flatnonzero((own[1:] == own[:-1]) & inside[s[:-1]] & inside[s[1:]]); used, idx = np.unique(np.r_[s[e], s[e + 1]], return_inverse=True); u, v = idx[:len(e)], idx[len(e):]; n = len(used); ux, uy = X[used], Y[used]
    cell = {}; [cell.setdefault((int(a // 600), int(b // 600)), []).append(i) for i, (a, b) in enumerate(zip(ux, uy))]
    foot = [[(j, int(np.hypot(ux[i] - ux[j], uy[i] - uy[j]) * PACE)) for p in (-1, 0, 1) for q in (-1, 0, 1) for j in cell.get((int(ux[i] // 600) + p, int(uy[i] // 600) + q), []) if j != i and np.hypot(ux[i] - ux[j], uy[i] - uy[j]) < 600] for i in range(n)]
    HX, HY = (hx - x) * c, (hy - y) * 111200; h = np.flatnonzero(np.hypot(HX, HY) < 40000); h = h[np.random.default_rng(56).permutation(len(h))[:6000]]; dist = np.hypot(HX[h][:, None] - ux, HY[h][:, None] - uy); walk = np.where(dist < 2500, dist * PACE, 1e9); direct = np.hypot(HX[h], HY[h]) * PACE; res = []
    for T in (t, slow):
        order = np.lexsort((T[e + 1], T[e])); C = list(zip(T[e][order].tolist(), T[e + 1][order].tolist(), u[order].tolist(), v[order].tolist(), own[e][order].tolist())); out = []
        for hour in range(6, 21):
            go = hour * 3600; best = np.where(np.hypot(ux, uy) < 1500, go + np.hypot(ux, uy) * PACE, 1e9).tolist(); ready = list(best); on = set()
            for dep, arr, i, j, trip in C:
                if dep < go: continue
                if trip in on or ready[i] <= dep:
                    on.add(trip)
                    if arr < best[j]:
                        best[j] = arr; ready[j] = min(ready[j], arr + 120)
                        for q, sec in foot[j]:
                            if arr + sec < best[q]: best[q] = arr + sec; ready[q] = min(ready[q], arr + sec + 120)
            out.append(np.minimum(np.minimum((np.array(best)[None] + walk).min(1) - go, direct), 86400) / 60)
        res.append(np.array(out))
    both = res[1] - res[0]; v2 = np.median(both, 0); p = w[h]; share = lambda q: p[q].sum() / p.sum()
    print(f"from {town}: {w[np.hypot(HX, HY) < 40000].sum():.0f} residents within 40 km ({len(h)} homes drawn, trips of named lines there: {len(np.unique(own[e][bad[num[own[e]]]]))}); shown too quick, middle of the 15 starts: 1 min or more {share(v2 >= 1):.1%}, 5 or more {share(v2 >= 5):.1%}, 10 or more {share(v2 >= 10):.1%}; at one start or more by 10 or more {share(both.max(0) >= 10):.1%}; middle travel time {np.median(res[0]):.0f} min")
