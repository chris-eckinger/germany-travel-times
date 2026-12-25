"""Idea 61, by the way: python3 web_gaps.py <checkout with country-data/> <npz of web.py> [tsv of towns known already: name, residents, lat, lon ...]: towns of the web with hardly any bus and no train."""
import sys, csv, numpy as np
sys.path.insert(0, sys.argv[1] + "/prep")
from container import read_container
R = sys.argv[1] + "/country-data/germany/built/"; s = read_container(R + "stations.bin")[1]; w = read_container(R + "service-day-weekday.bin")[1]; la, lo = s["latitude_e7"] / 1e7, s["longitude_e7"] / 1e7
hm = np.repeat(w["trip_mode"], w["trip_hops"].astype(int)); h = w["hop_arrival_station"]; train, bus = (np.bincount(h[k], minlength=len(la)) for k in (hm == 2, hm != 2)); z = np.load(sys.argv[2]); D = (z["minutes"] + z["minutes"].T) / 2; np.fill_diagonal(D, np.inf)
known = [(float(r[2]), float(r[3])) for r in csv.reader(open(sys.argv[3], encoding="utf-8"), delimiter="\t") if len(r) > 3 and r[2].replace(".", "").isdigit()] if len(sys.argv) > 3 else []
for i, n in enumerate(z["name"]):
    y, x = z["at"][i]; far = lambda a, b: np.hypot((a - y) * 111.2, (b - x) * 111.2 * np.cos(np.radians(y))); d = far(la, lo); calls = bus[d < 1.5].sum()
    if calls < 60 and train[d < 2.5].sum() < 10: print(f"{n:30} {y:.3f} {x:.3f} | {calls:3d} bus calls a day within 1.5 km | next town {D[i].min():4.0f} min |", "known" if any(far(a, b) < 3 for a, b in known) else "NEW")
