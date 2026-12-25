"""Idea 68: reads the output of well.js. Is the extra time of a home, against the main station of its city, the same for every far destination?"""
import json, sys
import numpy as np
D = json.load(open(sys.argv[1])); P = {"Hamburg Hbf": (53.55, 10.0), "Berlin Hbf": (52.52, 13.37), "Köln Hbf": (50.94, 6.96), "München Hbf": (48.14, 11.56), "Stuttgart Hbf": (48.78, 9.18), "Leipzig Hbf": (51.34, 12.38), "Bremen Hbf": (53.08, 8.81), "Nürnberg Hbf": (49.45, 11.08), "Dresden Hbf": (51.04, 13.73), "Mannheim Hbf": (49.48, 8.47), "Münster Hbf": (51.96, 7.63), "Freiburg Hbf": (48.0, 7.84)}
M = {"Göttingen": (51.5366, 9.9266), "Frankfurt": (50.1071, 8.6632), "Bamberg": (49.9007, 10.8993), "Erfurt": (50.9726, 11.0381), "Kassel": (51.3182, 9.4897), "Regensburg": (49.0117, 12.0995)}
def wq(v, w, q): o = np.argsort(v); c = np.cumsum(w[o]); return v[o][np.searchsorted(c, np.array(q) * c[-1])]
for m, (a, o) in M.items():
    use = [s for s in D if 111.2 * np.hypot(P[s][0] - a, (P[s][1] - o) * np.cos(np.radians(a))) > 100]; R = [np.array(D[s][m]) for s in use]; assert all((r[:, :3] == R[0][:, :3]).all() for r in R)
    x, y, w = R[0][:, :3].T; V = np.array([r[:, 3] for r in R]); E = V - V[:, :1]; depth = E.mean(0); km = np.hypot(x, y); w = w * (km <= 30)
    off = np.abs(E - (E.sum(0) - E) / (len(use) - 1)); near = off <= 10; quarter = [np.average(near[:, (depth >= lo) & (depth < hi)].mean(0), weights=w[(depth >= lo) & (depth < hi)] + 1e-9) for lo, hi in ((0, 30), (30, 60), (60, 999))]
    print(f"{m:11} {len(use)} cities, homes {len(w)-1}: extra 10/50/90% of residents {np.round(wq(depth, w, [.1, .5, .9]))} | one city guessed from the others: off in the middle {wq(np.median(off, 0), w, [.5])[0]:.0f}, 90% of cities x homes within {wq(off.ravel(), np.tile(w, len(use)), [.9])[0]:.0f} min; within 10 min: all {np.average(near.mean(0), weights=w):.0%}, by extra <30/30-60/>60: {' '.join(f'{q:.0%}' for q in quarter)}")
    ring = (km > 8) & (km < 14) & (w > 0); i = np.flatnonzero(ring); lo, hi = i[np.argsort(depth[i])[[len(i) // 20, -len(i) // 20]]]
    print(f"     8-14 km away: 10/90% {np.round(wq(depth[ring], w[ring], [.1, .9]))}; km explains {np.corrcoef(km, depth)[0, 1] ** 2:.0%}")
# Is it simply the time from the main station to the home? Second file: well.js with the main stations themselves as starts
if len(sys.argv) > 2:
    N = json.load(open(sys.argv[2])); keep = {}
    for s in N:
        m = next(m for m in M if s.startswith(m)); use = [c for c in D if 111.2 * np.hypot(P[c][0] - M[m][0], (P[c][1] - M[m][1]) * np.cos(np.radians(M[m][0]))) > 100]
        V = np.array([[r[3] for r in D[c][m]] for c in use]); mine = {(q[0], q[1]): q for q in N[s][m]}; r = np.array([mine.get((q[0], q[1]), [q[0], q[1], 0, 0]) for q in D[use[0]][m]]); depth = (V - V[:, :1]).mean(0); own = r[:, 3]; w = r[:, 2].copy(); w[0] = 0; d = depth - own; keep[s] = (r, depth, own)
        print(f"{s:20} start at {N[s]['name']}: far trips' extra minus time from the station: 10/50/90% {np.round(wq(d, w, [.1, .5, .9]))}, together r = {np.corrcoef(depth[1:], own[1:])[0, 1]:.2f}")
        ok = r[1:, 3] > 0; a, b = depth[1:][ok], own[1:][ok]; ww = w[1:][ok]; print(f"{'':20} within 10 min of each other: {np.average(abs(a - b) <= 10, weights=ww):.0%} of residents; far city guessed as station + own time: within 10 min {np.average((abs(V[:, 1:][:, ok] - V[:, :1] - b) <= 10).mean(0), weights=ww):.0%}")
