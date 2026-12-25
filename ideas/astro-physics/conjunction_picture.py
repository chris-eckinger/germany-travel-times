"""Idea 59: python3 conjunction_picture.py <tsv of conjunction.py for Germany> <land.geojson.gz> <picture.jpg>: map of the stations inside Germany, and the list."""
import sys, csv, gzip, json, numpy as np, matplotlib; matplotlib.use("Agg"); import matplotlib.pyplot as plt; from matplotlib.path import Path
G = json.load(gzip.open(sys.argv[2])); P = []
for q in G.get("features", [G]):
    q = q.get("geometry", q); P += [np.array(p[0]) for p in ([q["coordinates"]] if q["type"] == "Polygon" else q["coordinates"])]
R = [r for r in csv.DictReader(open(sys.argv[1], encoding="utf-8"), delimiter="\t", quoting=csv.QUOTE_NONE)]; xy = np.array([(float(r["lon"]), float(r["lat"])) for r in R]); inside = np.any([Path(p).contains_points(xy) for p in P], 0); R = [r for r, i in zip(R, inside) if i]
F = lambda k, L=R: np.array([float(r[k]) for r in L]); v = F("ratio"); print(len(R), "stations in Germany; middle", np.median(v).round(2), "| under half", (v <= .5).sum(), "| no better than chance", (v >= 1).mean().round(2))
big = F("trains") > 400; print("stations with over 400 trains:", big.sum(), "middle", np.median(v[big]).round(2), "wait", np.median(F("wait")[big])); small = F("trains") <= 150; print("up to 150 trains: middle", np.median(v[small]).round(2), "wait", np.median(F("wait")[small]))
for r in [r for r in R if float(r["ways to change"]) >= 4 and float(r["trains"]) >= 40][:14]: print(r["name"], r["ways to change"], r["trains"], round(float(r["wait"])), round(float(r["by chance"])), r["ratio"], f'{float(r["within 15"]):.0%}')
f, ax = plt.subplots(figsize=(8.6, 10.6), dpi=130); f.subplots_adjust(.01, .08, .99, .92)
for p in P: ax.fill(p[:, 0], p[:, 1], color="#f3f2ee", ec="#bbb", lw=.5)
B = [(0, .5, "#0b5d3b", "under half as long as by chance"), (.5, .75, "#4fae7b", "a half to three quarters"), (.75, .95, "#b9d8c2", "a little shorter"), (.95, 9, "#c9b8a8", "as by chance, or longer")]
for a, b, col, lab in B[::-1]: m = (v > a) & (v <= b); ax.scatter(F("lon")[m], F("lat")[m], s=np.sqrt(F("trains")[m]) * (5 if a < .5 else 3), color=col, ec="white", lw=.4, label=lab, zorder=5 - a)
for n, dx, dy, t in (("Husum", 8, 4, "Husum"), ("Güstrow Bahnhof", 8, 3, "Güstrow"), ("Bergen Bahnhof", 8, 3, "Bergen (Rügen)"), ("Herzberg am Harz", 8, 3, "Herzberg am Harz"), ("Korbach Hauptbahnhof", 8, -4, "Korbach"), ("Fröttstädt", 8, -4, "Fröttstädt"), ("Osterburken, Bahnhof", 8, 2, "Osterburken"), ("Wittenberge, Bahnhof", 8, 3, "Wittenberge"), ("Mehltheuer, Bahnhof", 8, 3, "Mehltheuer")):
    r = next((r for r in R if r["name"] == n), None)
    if r: ax.annotate(f'{t} {float(r["wait"]):.0f} min', (float(r["lon"]), float(r["lat"])), (dx, dy), textcoords="offset points", fontsize=9.5, weight="bold", zorder=20)
ax.set(aspect=1.57, xlim=(3.5, 15.9), ylim=(47.2, 55.1)); ax.axis("off"); h = [plt.Line2D([], [], marker="o", ls="", ms=8, color=c, label=l) for _, _, c, l in B]; ax.legend(handles=h, title="Wait for the next train", loc="lower left", bbox_to_anchor=(-.01, .02), fontsize=9, frameon=False, alignment="left")
f.text(.03, .955, "Where the trains wait for each other", fontsize=17, weight="bold"); f.text(.03, .93, "Changing trains, any direction to any other: the average wait, change time included", fontsize=10.5)
f.text(.03, .02, "Trains of Thursday, 7 January 2027, 6 to 20 o'clock, without delays. Only stations where one has to change. Big dots: many trains.\nBuilding works change this during 2027, for example in Güstrow (February to July) and Hanover.\nTimetable: DELFI e.V., provided by gtfs.de, CC BY 4.0. Outline: as on the map's page.", fontsize=8.5, color="#444"); f.savefig(sys.argv[3], pil_kwargs=dict(quality=85))
