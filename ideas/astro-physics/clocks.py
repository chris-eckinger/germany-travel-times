"""Idea 62: is every timetable on the right clock? python3 clocks.py <checkout with country-data/>. No other source: only when trips set out.
All files are on the German clock. For each country and kind of vehicle: the hour by which 2, 10 and 25 percent of a weekday's trips (from 3 h German time) have set out, turned back to the country's own clock. A file read in the wrong zone stands out by a whole hour."""
import sys, os, numpy as np
R = sys.argv[1]; sys.path.insert(0, R + "/prep"); from container import read_container
OWN = {"finland": 1, "estonia": 1, "latvia": 1, "lithuania": 1, "cyprus": 1, "romania": 1, "great-britain": -1, "ireland": -1, "iceland": -1}
text = lambda s: f"{int(s // 3600):2d}:{int(s % 3600 // 60):02d}"; rows = []
for c in sorted(os.listdir(R + "/country-data")):
    p = f"{R}/country-data/{c}/built/service-day-weekday.bin"
    if not os.path.exists(p): continue
    d = read_container(p)[1]
    for m, kind in enumerate(("bus", "tram", "train")):
        t = np.sort(d["trip_start_time"][d["trip_mode"] == m].astype(int)) + 3600 * OWN.get(c, 0); t = t[(t >= 3 * 3600) & (t < 27 * 3600)]
        if len(t) >= 60: rows.append((c, kind, OWN.get(c, 0), len(t), *np.quantile(t, (.02, .1, .25))))
for kind in ("bus", "train", "tram"):
    r = [x for x in rows if x[1] == kind]; mid = np.median([x[4:] for x in r], 0); print(f"\n{kind}: middle of the countries {' '.join(map(text, mid))}")
    for x in sorted(r, key=lambda x: sum(x[4:])): print(f"  {x[0]:22} clock {x[2]:+d} {x[3]:7d} trips | {' '.join(map(text, x[4:]))} | {np.mean(np.array(x[4:]) - mid) / 60:+4.0f} min")
