"""Idea 61: python3 web_picture.py <npz of web.py> <land.geojson.gz> <picture.jpg>. The web: the links with which all towns hang together at the least time (minimum spanning tree), and the time at which groups join."""
import sys, json, gzip, numpy as np, matplotlib; matplotlib.use("Agg"); import matplotlib.pyplot as plt; from matplotlib.collections import LineCollection
z = np.load(sys.argv[1]); D = (z["minutes"] + z["minutes"].T) / 2; name, at, city = z["name"], z["at"], z["city"]; N = len(D)
def tree(D):
    inside = np.zeros(N, bool); inside[0] = True; best = D[0].copy(); frm = np.zeros(N, int); E = []
    for _ in range(N - 1): j = np.argmin(np.where(inside, np.inf, best)); E.append((best[j], frm[j], j)); inside[j] = True; b = D[j] < best; best[b] = D[j][b]; frm[b] = j
    return sorted(E)
E = tree(D); up = np.arange(N); size = np.ones(N, int); lead = [None] * N
def root(i):
    while up[i] != i: up[i] = up[up[i]]; i = up[i]
    return i
members = {i: [i] for i in range(N)}; big = lambda m: name[min(m, key=lambda i: (not city[i], D[i].mean()))]; log = []; share = []
for w, a, b in E:
    a, b = root(a), root(b); A, B = members[a], members[b]
    if len(A) < len(B): a, b, A, B = b, a, B, A
    if len(B) >= 15: log.append((w, len(A), big(A), len(B), big(B)))
    up[b] = a; members[a] = A + B; del members[b]; share.append((w, max(map(len, members.values())), len(members)))
print("last joins of groups of 15 or more:"); [print(f"  {w:4.0f} min: {n} towns around {a} + {m} around {b}") for w, n, a, m, b in log[-22:]]
for t in (20, 30, 40, 45, 50, 60, 75, 90): k = [s for s in share if s[0] <= t][-1]; print(f"within {t}: largest group {k[1]} of {N}, groups {k[2]}")
print("last links:", [(f"{w:.0f}", str(name[a]), str(name[b])) for w, a, b in E[-14:]]); L = np.array([w for w, _, _ in E]); print("middle link", np.median(L)); deg = np.bincount([i for e in E for i in e[1:]], minlength=N); print("most links:", [(str(name[i]), int(deg[i])) for i in np.argsort(-deg)[:15]])
f, ax = plt.subplots(figsize=(9, 11.4), dpi=130); f.subplots_adjust(.01, .06, .99, .92)
G = json.load(gzip.open(sys.argv[2]))
for g in G.get("features", [G]):
    g = g.get("geometry", g)
    for p in ([g["coordinates"]] if g["type"] == "Polygon" else g["coordinates"]): p = np.array(p[0]); ax.fill(p[:, 0], p[:, 1], color="#101423", ec="#39405c", lw=.6)
C = [(0, 30, "#fff3c4", 2.4, "up to 30 min"), (30, 45, "#ffc75f", 1.7, "30 to 45"), (45, 60, "#e2734d", 1.3, "45 to 60"), (60, 90, "#a24a83", 1.1, "1 to 1½ h"), (90, 9999, "#6b7bd6", 1, "longer")]
for a, b, c, w, l in C[::-1]: ax.add_collection(LineCollection([at[[i, j]][:, ::-1] for q, i, j in E if a < q <= b], colors=c, lw=w, label=l, capstyle="round"))
ax.scatter(at[:, 1], at[:, 0], s=2, color="#cfd4ea", zorder=3); ax.scatter(at[city, 1], at[city, 0], s=9, color="white", zorder=4)
for n in ("Berlin", "Hamburg", "Munich", "Cologne", "Frankfurt", "Leipzig", "Hanover", "Hannover", "Nuremberg", "Stuttgart", "Rostock", "Bremen", "Kassel", "Dresden", "Erfurt", "Münster", "Freiburg im Breisgau", "Saarbrücken", "Kiel"):
    for i in np.flatnonzero(name == n)[:1]: ax.annotate(n.split(" im ")[0], at[i][::-1], (4, 4), textcoords="offset points", color="white", fontsize=10, weight="bold", zorder=9, path_effects=[__import__("matplotlib.patheffects", fromlist=["x"]).withStroke(linewidth=2.5, foreground="#101423")])
ax.set(aspect=1.57, xlim=(5.6, 15.3), ylim=(47.2, 55.1)); ax.axis("off"); ax.legend(loc="lower right", frameon=True, facecolor="#101423", labelcolor="white", title="By bus and train", title_fontsize=10, fontsize=10).get_title().set_color("white")
f.text(.03, .955, "How Germany's towns hang together", fontsize=18, weight="bold"); f.text(.03, .932, f"Every town is tied to the web by its quickest link: {N:,} towns, {N - 1:,} links, no loops", fontsize=11)
f.text(.03, .015, "Average time both ways, setting out between 6 and 22 o'clock, waiting included. Weekday in January 2027. Suburbs close to a large city are left out; where bus timetables are missing, links are too long.\nTimetable: DELFI e.V., provided by gtfs.de, CC BY 4.0. Towns: OpenStreetMap contributors.", fontsize=8.5, color="#444"); f.savefig(sys.argv[3], pil_kwargs=dict(quality=85))
