"""Idea 70: a paper ring to stand around you: every city in its true direction, higher when it takes longer. python3 ring.py <output of farther_sooner.js> <place in it> <out without ending>
One A4 sheet, two strips, printed at 100%. Turn the printed side inwards and glue; hold N to the north."""
import json, sys, math
import matplotlib; matplotlib.use("Agg"); import matplotlib.pyplot as plt
D, place, out = json.load(open(sys.argv[1]))[sys.argv[2]], sys.argv[2], sys.argv[3]; a, o = D["near"]["home"]; TOP = 6
BIG = "Berlin Hamburg Frankfurt Freiburg Munich Cologne Stuttgart Leipzig Dortmund Bremen Dresden Hanover Nuremberg Vienna Zurich Basel Prague Strasbourg Paris Amsterdam Brussels Mannheim Karlsruhe Kassel Würzburg Münster Erfurt Magdeburg Salzburg Kiel Rostock Aachen Saarbrücken Göttingen Brunswick Braunschweig Osnabrück Bielefeld Fulda Halle Jena Trier Regensburg".split()
def bearing(y, x): f, g, d = math.radians(a), math.radians(y), math.radians(x - o); return math.degrees(math.atan2(math.sin(d) * math.cos(g), math.cos(f) * math.sin(g) - math.sin(f) * math.cos(g) * math.cos(d))) % 360
T = [(n.split(" am ")[0].split(" im ")[0], bearing(y, x), v / 60) for n, y, x, v in D["far"] if v and v < TOP * 60 and math.hypot(y - a, x - o) > .05]; T.sort(key=lambda t: (t[0] not in BIG, t[2]))
W, H = 270, 78; F = plt.figure(figsize=(297 / 25.4, 210 / 25.4), facecolor="white"); count = 0
for part in (0, 1):
    ax = F.add_axes([10 / 297, (112 - 88 * part) / 210, W / 297, H / 210]); lo = 180 * part - 60; ax.set_xlim(lo, lo + 180); ax.set_ylim(0, TOP)
    for h in range(TOP): ax.axhspan(h, h + 1, color=("#ffffff", "#f1f0ec")[h % 2], lw=0); ax.text(lo + .7, h + .93, f"{h + 1} h", fontsize=6, color="#52514e", va="top")
    for d in range(lo, lo + 181, 15): ax.axvline(d, color="#d5d4cc", lw=.4)
    for n, d in (("N", 0), ("NE", 45), ("E", 90), ("SE", 135), ("S", 180), ("SW", 225), ("W", 270), ("NW", 315 - 360), ("NW", 315)):
        if lo <= d < lo + 180: ax.text(d + (4.5 if d == lo else 0), .06, n, ha="center", va="bottom", fontsize=13, weight="bold", color="#0b0b0b")
    boxes = [(lo - 1, -1, lo + 180, .62)]
    for n, d, h in T:
        d = (d - lo) % 360 + lo  # the seam lies in the north-west and the south-east, not in the north
        if not lo + 1 < d < lo + 179: continue
        size = 8.5 if n in BIG else 6.3; w = len(n) * size * .215 * 180 / W + 2.4; t = size * .4 * TOP / H; done = False
        for left in ((0, 1) if d + w < lo + 179 else (1,)):
            x0, x1 = (d - w, d + 1) if left else (d - 1, d + w); box = (x0, h - t * .6, x1, h + t * .6)
            if x0 < lo + 3 or box[3] > TOP or any(box[0] < q[2] and box[2] > q[0] and box[1] < q[3] and box[3] > q[1] for q in boxes): continue
            boxes.append(box); ax.plot(d, h, "o", ms=4.5 if n in BIG else 2.6, color="#2a78d6", mew=0); ax.text(d + (-1.5 if left else 1.5), h, n, ha="right" if left else "left", va="center", fontsize=size, weight="bold" if n in BIG else "normal", color="#0b0b0b"); count += 1; break
    ax.set_xticks([]); ax.set_yticks([])
    F.add_artist(plt.Rectangle((280 / 297, (112 - 88 * part) / 210), 9 / 297, H / 210, fill=False, ls="--", lw=.6, ec="#898781")); F.text(284.5 / 297, (112 - 88 * part + H / 2) / 210, "glue", rotation=90, ha="center", va="center", fontsize=7, color="#898781")
F.text(10 / 297, 198 / 210, f"What lies around {place.replace(' Hbf', '')}, by train and bus", fontsize=15, weight="bold", color="#0b0b0b")
F.text(10 / 297, 192.5 / 210, "Cut out both strips, glue them to a ring with the print inside, turn N to the north. Look in any direction: the higher a city stands, the longer the trip (door to door, average by day, Mon–Thu).", fontsize=7.6, color="#52514e")
F.text(10 / 297, 12 / 210, "Timetables: see the source list on the page; Germany: DELFI e.V., provided by gtfs.de, CC BY 4.0. City names: OpenStreetMap contributors. Print at 100 %, ring about 17 cm across.", fontsize=6.5, color="#52514e")
F.savefig(out + ".pdf"); F.savefig(out + ".png", dpi=150); print(count, "names")
