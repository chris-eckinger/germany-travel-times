"""Idea 55, picture: python3 marathon_picture.py <residents.npz> <out.jpg>. The two routes are copied from the output of marathon.py (one hour in each, 6 to 22 o'clock, Monday to Thursday)."""
import sys, numpy as np, matplotlib; matplotlib.use("Agg"); import matplotlib.pyplot as plt
z = np.load(sys.argv[1]); g = z["de"] & (z["pop"] > 0); la, lo = z["lat"][g][::6], z["lon"][g][::6]
C = {"Stuttgart": (48.784, 9.182), "Munich": (48.140, 11.558), "Berlin": (52.525, 13.369), "Potsdam": (52.391, 13.067), "Bremen": (53.083, 8.814), "Hamburg": (53.553, 10.007), "Wiesbaden": (50.071, 8.243), "Schwerin": (53.635, 11.407), "Hanover": (52.377, 9.741), "Düsseldorf": (51.220, 6.794), "Mainz": (50.001, 8.259), "Saarbrücken": (49.241, 6.991), "Dresden": (51.040, 13.732), "Magdeburg": (52.130, 11.627), "Kiel": (54.315, 10.132), "Erfurt": (50.973, 11.038)}
R = [("All trains: 7 state capitals", "Berlin 06:20 Potsdam 07:50 Magdeburg 09:58 Hanover 12:28 Bremen 14:45 Hamburg 16:53 Kiel 19:21"), ("Only with the D-Ticket: 6", "Magdeburg 07:10 Potsdam 09:29 Berlin 10:56 Schwerin 15:07 Hamburg 17:38 Kiel 19:53")]
side = {"Berlin": (8, 7, "left"), "Potsdam": (8, -14, "left"), "Magdeburg": (0, -17, "center"), "Hanover": (0, -17, "center"), "Bremen": (-8, -4, "right"), "Hamburg": (-9, 2, "right"), "Kiel": (9, 2, "left"), "Schwerin": (9, 2, "left")}
fig, ax = plt.subplots(1, 2, figsize=(11, 7), facecolor="white")
for a, (title, route) in zip(ax, R):
    w = route.split(); stops = list(zip(w[::2], w[1::2])); a.scatter(lo, la, s=.25, c="#dcdcd6", linewidths=0, rasterized=True); on = {n for n, _ in stops}
    for n, (y, x) in C.items():
        if n not in on: a.plot(x, y, "o", ms=5, mfc="white", mec="#8a8a86"); a.annotate(n, (x, y), xytext=(6, -11 if n == "Mainz" else 4), textcoords="offset points", fontsize=9, color="#62625e")
    a.plot([C[n][1] for n, _ in stops], [C[n][0] for n, _ in stops], "-", color="#2166c4", lw=2.2); a.plot([C[n][1] for n, _ in stops], [C[n][0] for n, _ in stops], "o", ms=8, color="#2166c4", mec="white")
    for n, t in stops: dx, dy, h = side[n]; a.annotate(f"{n} {t}", (C[n][1], C[n][0]), xytext=(dx, dy), textcoords="offset points", ha=h, fontsize=10, weight="bold", color="#111")
    a.set_title(title, fontsize=14, loc="left", weight="bold"); a.set_aspect(1 / .63); a.axis("off")
fig.text(.02, .015, "One hour in every city, between 6 and 22 o'clock. The time is the arrival (first city: the start). Straight lines between the main stations.\nTrains of Thursday, 7 January 2027, without delays. The line from Berlin to Hanover is being rebuilt until 11 December 2027; fast trains run by Potsdam and\nMagdeburg meanwhile, and the left route uses them. Timetable: DELFI e.V., provided by gtfs.de, CC BY 4.0. Residents (grey): Kontur Population, CC BY 4.0.", fontsize=9, color="#444"); fig.subplots_adjust(0, .09, 1, .94, .02)
fig.savefig(sys.argv[2], dpi=130, pil_kwargs={"quality": 85})
