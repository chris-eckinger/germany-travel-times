"""Idea 67: reads the output of farther_sooner.js. How often can a card say "Cologne is N times as far and quicker to reach"?"""
import json, sys, math
D = json.load(open(sys.argv[1])); BIG = "Berlin Hamburg Munich Cologne Frankfurt Stuttgart Düsseldorf Leipzig Dortmund Essen Bremen Dresden Hanover Hannover Nuremberg Vienna Zurich Basel Prague Strasbourg Paris Amsterdam Brussels Mannheim Karlsruhe Freiburg Kassel Würzburg Augsburg Münster Aachen Bonn Mainz Kiel Rostock Erfurt Magdeburg Salzburg".split()
def name(n): return n.split(" am ")[0].split(" im ")[0]
bands = [(0, 60), (60, 90), (90, 120), (120, 180), (180, 1000)]
for place, d in D.items():
    a, o = d["near"]["home"]; km = lambda y, x: 111.2 * math.hypot(y - a, (x - o) * math.cos(math.radians(a)))
    cities = [(km(y, x), v, n) for n, y, x, v in d["far"] if v and name(n) in BIG]; got = {b: [0, 0, 0] for b in bands}; show = []
    for r in d["near"]["r"]:
        if not r[1] or r[1] >= 1440: continue
        b = next(b for b in bands if b[0] <= r[1] < b[1]); got[b][0] += 1; ok = [c for c in cities if c[1] <= r[1] - 3 and c[0] >= 2 * r[0]]
        if ok:
            c = max(ok); got[b][1] += 1; got[b][2] += c[0] >= 3 * r[0]; show.append((c[0] / r[0], f"{r[0]:.0f} km in {r[1]:.0f} min, {c[2]} {c[0]:.0f} km in {c[1]:.0f}"))
    print(f"{place:14} {len(cities)} known cities |", " | ".join(f"{b[0]}-{b[1]}: n {g[0]}, twice {100 * g[1] / max(1, g[0]):.0f}%, 3x {100 * g[2] / max(1, g[0]):.0f}%" for b, g in got.items())); show.sort(); print("     e.g.", "; ".join(x[1] for x in show[len(show) // 2::max(1, len(show) // 7)][:4]))
