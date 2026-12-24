"""Idea 58: python3 symmetry_picture.py <out.npz of symmetry.py> <picture.png>"""
import sys, numpy as np, matplotlib; matplotlib.use("Agg"); import matplotlib.pyplot as plt
r = np.load(sys.argv[1]); N = "belgium netherlands france south-tyrol-trentino sweden slovakia finland luxembourg norway denmark czechia germany latvia ireland spain great-britain".split(); show = {"south-tyrol-trentino": "South Tyrol, Trentino", "great-britain": "Great Britain"}
f, ax = plt.subplots(figsize=(9, 9.6), dpi=130); f.subplots_adjust(.2, .13, .93, .9); x = np.arange(-60, 60) / 4
for i, c in enumerate(N):
    h = r[c]; s = sum(w * np.roll(h, k) for k, w in zip(range(-2, 3), (.125, .25, .25, .25, .125))); y = np.roll(s, 60) / 8; b = -i; col = "#2f6db5" if s.max() > 5 else "#a9a79f"  # quarter minutes 0 to 30, turned so that the full hour stands in the middle
    ax.fill_between(x, b, b + y, color=col, alpha=.75, lw=0, zorder=i); ax.plot(x, b + y, color="white", lw=.8, zorder=i); ax.text(-15.5, b + .08, show.get(c, c.capitalize()), ha="right", fontsize=11)
ax.axvline(0, color="#444", lw=.8, ls=":", zorder=99); ax.set(xlim=(-15, 14.75), ylim=(-len(N) + .7, 2.4), xticks=[-15, -10, -5, 0, 5, 10, 14.75], yticks=[]); ax.set_xticklabels(["quarter to\n(and :15)", ":50", ":55", "full hour\n(and :30)", ":05", ":10", "quarter past\n(and :45)"]); [ax.spines[k].set_visible(False) for k in ("top", "left", "right")]
f.text(.03, .94, "Europe's trains keep the same beat", fontsize=17, weight="bold"); f.text(.03, .915, "At which minute do trains of the two directions mirror each other? The higher, the more often.", fontsize=10.5)
f.text(.03, .015, "Trains on a weekday in January 2027, 6 to 20 o'clock, minutes that are kept in at least five hours. Every country is scaled to chance (1 = no beat).\nThe half hour looks the same as the full hour. Timetables: sources and licences of the countries as on the map's page.", fontsize=8.5, color="#444"); f.savefig(sys.argv[2])
