"""Idea 68, picture: python3 well_picture.py <w.json> <towns.json> <out.png>. How deep does each home lie in the well of its city?"""
import json, sys
import numpy as np, matplotlib; matplotlib.use("Agg"); import matplotlib.pyplot as plt
D = json.load(open(sys.argv[1])); T = json.load(open(sys.argv[2])); M = {"Göttingen": (51.5366, 9.9266), "Frankfurt": (50.1071, 8.6632)}; towns = []
for kind in ("cities", "towns"):
    a = o = 0
    for i, n in enumerate(T[kind]["names"]): a += T[kind]["steps"][2 * i]; o += T[kind]["steps"][2 * i + 1]; towns.append((n, a / 1000, o / 1000))
F, axes = plt.subplots(1, 2, figsize=(12, 6.2), dpi=130, sharey=True, facecolor="#fcfcfb")
for ax, (m, (a, o)) in zip(axes, M.items()):
    use = [s for s in D if not (m == "Frankfurt" and s.startswith("Mannheim"))]; V = np.array([[r[3] for r in D[s][m]] for s in use]); R = np.array(D[use[0]][m]); d = (V - V[:, :1]).mean(0); km = np.hypot(R[:, 0], R[:, 1])
    ax.scatter(km[1:], d[1:], s=np.clip(R[1:, 2] / 25, 3, 60), color="#2a78d6", alpha=.4, lw=0); ax.set_facecolor("#fcfcfb"); placed = []
    for n, y, x in towns:
        X, Y = (x - o) * 111.2 * np.cos(np.radians(a)), (y - a) * 111.2; e = np.hypot(X, Y)
        if e > 30 or e < 4: continue
        j = 1 + np.argmin(np.hypot(R[1:, 0] - X, R[1:, 1] - Y)); q = (km[j], d[j])
        if any(abs(q[0] - p[0]) < 7.5 and abs(q[1] - p[1]) < 8 for p in placed) or q[1] > 118: continue
        placed.append(q); right = q[0] > 23; ax.plot(*q, "o", ms=7, color="#0b0b0b", mec="#fcfcfb", mew=1.5); ax.annotate(n, q, xytext=(-8 if right else 8, 0), textcoords="offset points", ha="right" if right else "left", va="center", fontsize=9.5, color="#0b0b0b", bbox=dict(fc="#fcfcfb", ec="none", alpha=.8, pad=1))
    ax.set_xlim(0, 30.5); ax.set_ylim(125, -4); ax.set_title(m, loc="left", fontsize=13, color="#0b0b0b"); ax.set_xlabel("km from the main station, as the crow flies", color="#52514e"); ax.grid(color="#e1e0d9", lw=.7); ax.set_axisbelow(True); ax.tick_params(length=0, colors="#52514e", labelleft=True)
    for s in ax.spines.values(): s.set_visible(False)
axes[0].set_ylabel("extra minutes on a far trip, on average", color="#52514e")
F.suptitle("How deep does your home sit? What it adds to a far trip", x=.06, ha="left", fontsize=15, color="#0b0b0b")
F.text(.06, .012, "One dot: homes in one tile, larger with more residents. Extra time against the main station, average over trips from 11 or 12 far German cities, Mon–Thu by day. Homes over 125 min not shown.\nTimetable data: DELFI e.V., provided by gtfs.de, CC BY 4.0 · residents: Zensus 2022 · town names: OpenStreetMap contributors", fontsize=8, color="#52514e")
F.subplots_adjust(left=.06, right=.985, top=.87, bottom=.16, wspace=.09); F.savefig(sys.argv[3])
