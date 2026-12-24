"""Idea 57: python3 eclipse_picture.py <out.npz of eclipse_trains.py> <grid.npy> <circumstances of the grid.npy> <land.geojson> <picture.jpg>"""
import sys, json, numpy as np, matplotlib; matplotlib.use("Agg"); import matplotlib.pyplot as plt
r, g, c = np.load(sys.argv[1]), np.load(sys.argv[2]), np.load(sys.argv[3]); a, b = np.unique(g[:, 0]), np.unique(g[:, 1]); D = c[:, 1].reshape(len(a), len(b))
f, ax = plt.subplots(figsize=(9.6, 10.2), dpi=130); f.subplots_adjust(0.01, .12, .99, .92)
G = json.load(open(sys.argv[4])); G = G.get("features", [G])
for q in G:
    q = q.get("geometry", q)
    for p in ([q["coordinates"]] if q["type"] == "Polygon" else q["coordinates"]): z = np.array(p[0]); ax.fill(z[:, 0], z[:, 1], color="#f0efea", ec="#bbb", lw=.5, zorder=0)
ax.contourf(b, a, D, [.5, 1e4], colors=["#2b2b44"], alpha=.22, zorder=1); k = ax.contour(b, a, D, [.5, 60, 120, 180, 240, 300], colors="#2b2b44", linewidths=[1.6, .6, .6, .6, .6, .6], zorder=2); ax.clabel(k, [180, 240], fmt=lambda v: f"{v / 60:.0f} min", fontsize=9, manual=[(-2.6, 36.58), (-2.6, 36.38)])
L, dur = r["L1"], r["dur"]; no = L <= 0; yes = (L > 0) & (dur == 0); ax.plot(r["lo"][no], r["la"][no], ".", ms=1.2, color="#c4c2ba", zorder=3)
bins = [0, 6, 7, 8, 9, 11]; col = ["#5b2a86", "#2f6db5", "#1f9e89", "#e0a100", "#d9541e"]; lab = ["before 6", "6 to 7", "7 to 8", "8 to 9", "after 9"]
for u, v, q, w in zip(bins, bins[1:], col, lab): m = yes & (L >= u * 3600) & (L < v * 3600); ax.plot(r["lo"][m], r["la"][m], "o", ms=6, color=q, mec="white", mew=.5, label=w, zorder=5)
for n, y, x, t, dx, dy in (("Madrid", 40.407, -3.691, "7:20", 14, 14), ("Toledo", 39.862, -4.011, "6:25", -58, -17), ("Córdoba", 37.888, -4.789, "9:07", -40, 12), ("Seville", 37.392, -5.975, "8:27", -60, 18), ("Granada", 37.184, -3.609, "7:36", 10, 0), ("Jaén", 37.774, -3.79, "5:00", 10, -8)): ax.annotate(f"{n} {t}", (x, y), (dx, dy), textcoords="offset points", fontsize=11, weight="bold", zorder=9)
for n, y, x, t, dx, dy in (("Málaga", 36.711, -4.432, "1:53 min", 8, -15), ("Cádiz", 36.528, -6.288, "2:56 min", -104, -4), ("Algeciras", 36.135, -5.45, "4:27 min", 10, -3)): ax.plot(x, y, "k*", ms=9, zorder=8); ax.annotate(f"{n} {t}", (x, y), (dx, dy), textcoords="offset points", fontsize=10.5, zorder=9)
ax.set(xlim=(-8.2, -.8), ylim=(35.5, 41.3), aspect=1.27); ax.axis("off"); h = ax.legend(title="Last train that morning", loc="upper left", fontsize=10, title_fontsize=10); h.set_zorder(10)
f.text(.02, .96, "Under the Moon's shadow by train on the same morning?\nSouthern Spain, total eclipse of 2 August 2027", linespacing=1.4, va="center", fontsize=15, weight="bold")
f.text(.02, .02, sys.argv[6], fontsize=8.5, color="#444"); f.savefig(sys.argv[5], pil_kwargs=dict(quality=85))
