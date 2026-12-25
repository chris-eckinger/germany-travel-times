"""Idea 71: a living map for a group. python3 living_map.py <output of living_map.js> <meeting place in it> <out without ending>. Picture and a table: everybody's direction and steps, first by kilometres, then by travel time."""
import json, sys, math
import numpy as np, matplotlib; matplotlib.use("Agg"); import matplotlib.pyplot as plt
D = json.load(open(sys.argv[1]))[sys.argv[2]]; a, o = D["near"]["home"]; P = []
for n, y, x, v in D["far"]:
    X, Y = (x - o) * 111.2 * math.cos(math.radians((a + y) / 2)), (y - a) * 111.2; km = math.hypot(X, Y)
    n = n.split()[-1] if n.endswith(" München") else n  # two groups in one city: one label
    if km > 3 and v and n not in [q[0] for q in P]: P.append((n.split(" (")[0] if n != "Frankfurt (Oder)" else n, math.degrees(math.atan2(X, Y)) % 360, km, v))
km, mi = np.array([p[2] for p in P]), np.array([p[3] for p in P]); MIN = 30; PER = round(np.median(km) / np.median(mi) * MIN / 5) * 5  # km for one step, so that half the people hardly move
name = sys.argv[2].replace(" Hbf", ""); R = [(p[0], p[1], p[2] / PER, p[3] / MIN) for p in P]; move = sorted(R, key=lambda r: r[3] - r[2]); far = {r[0] for r in move[:4] + move[-6:]}
way = lambda d: "N NNE NE ENE E ESE SE SSE S SSW SW WSW W WNW NW NNW".split()[int(d / 22.5 + .5) % 16]
open(sys.argv[3] + ".md", "w").write(f"# Living map: everybody meets in {name}\n\nOne step is {PER} km in the first round, {MIN} minutes in the second. Times from the meeting place, door to door, average by day, Monday to Thursday, to the main station of each city. Indoors, take shoe lengths instead of steps. Germany's timetable: DELFI e.V., provided by gtfs.de, CC BY 4.0.\n\n| From | Direction | 1st round: steps by km | 2nd round: steps by time |\n|---|---|---|---|\n" + "".join(f"| {n} | {way(d)} | {k:.0f} | {t:.0f} |\n" for n, d, k, t in sorted(R)))
F, ax = plt.subplots(figsize=(8.6, 9.2), dpi=130, facecolor="#fcfcfb"); ax.set_facecolor("#fcfcfb"); top = max(max(r[2], r[3]) for r in R) + .8
for h in range(1, int(top * MIN / 60) + 1): ax.add_patch(plt.Circle((0, 0), h * 60 / MIN, fill=False, ec="#d5d4cc", lw=.8)); ax.text(0, -h * 60 / MIN, f"{h} h", ha="center", va="center", fontsize=8, color="#898781", bbox=dict(fc="#fcfcfb", ec="none", pad=1))
for n, d, k, t in R:
    s, c = math.sin(math.radians(d)), math.cos(math.radians(d)); ax.annotate("", (t * s, t * c), (k * s, k * c), arrowprops=dict(arrowstyle="-", color="#86b6ef", lw=1.4)); ax.plot(k * s, k * c, "o", ms=5, mfc="#fcfcfb", mec="#898781"); ax.plot(t * s, t * c, "o", ms=7, color="#2a78d6", mec="#fcfcfb")
    if n in far: ax.text(t * s + (.25 if s >= 0 else -.25), t * c, n, ha="left" if s >= 0 else "right", va="center", fontsize=9.5, color="#0b0b0b")
ax.plot(0, 0, "o", ms=9, color="#0b0b0b"); ax.set_aspect("equal"); ax.set_xlim(-top - 1.5, top + 1.5); ax.set_ylim(-top, top); ax.axis("off")
F.text(.06, .955, f"Everybody meets in {name}: where do you stand?", fontsize=15, color="#0b0b0b"); F.text(.06, .925, f"○ first round, by kilometres (one step = {PER} km)    ● second round, by travel time (one step = {MIN} min)", fontsize=9.5, color="#52514e"); F.text(.06, .03, "Average by day, Mon–Thu, door to door. Timetable data: DELFI e.V., provided by gtfs.de, CC BY 4.0", fontsize=8, color="#52514e"); F.subplots_adjust(.03, .05, .97, .91); F.savefig(sys.argv[3] + ".png")
d = np.array([r[3] - r[2] for r in R]); print(name, len(R), "cities; one step", PER, "km; radius", round(max(r[3] for r in R), 1), "steps; move by 2 steps or more:", int((abs(d) >= 2).sum()), "| inwards", [(r[0], round(r[3] - r[2], 1)) for r in move[:4]], "outwards", [(r[0], round(r[3] - r[2], 1)) for r in move[-6:]])
