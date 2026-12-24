"""Idea 66: the mirror test. python3 mirror.py <checkout with country-data/> [country ...]
The way back should take about as long as the way there. For every pair of places that trips of one kind serve one after the other: middle ride time there and back (at least 4 rides each). Places are stops of the same name within about 1 km.
Prints the spread per country and the pairs that differ most; no other source is used."""
import sys, os, collections, numpy as np
R = sys.argv[1]; sys.path.insert(0, R + "/prep"); from container import read_container
KIND = ("bus", "tram", "train")
def places(c):
    s = read_container(f"{R}/country-data/{c}/built/stations.bin")[1]; raw, o = bytes(s["names_utf8"]), s["name_offsets"].astype(int)
    return s["latitude_e7"] / 1e7, s["longitude_e7"] / 1e7, [raw[i:j].decode("utf-8", "replace") for i, j in zip(o, o[1:])]
def load(c, day="weekday"):
    d = read_container(f"{R}/country-data/{c}/built/service-day-{day}.bin")[1]; f = d["trip_first_station"].astype(np.int64); h = d["trip_hops"].astype(np.int64); n = h.sum()
    start = np.cumsum(h) - h; frm = np.empty(n, np.int64); frm[1:] = d["hop_arrival_station"][:-1]; frm[start[h > 0]] = f[h > 0]
    return d, frm, d["hop_arrival_station"].astype(np.int64), d["hop_ride"].astype(np.int64), np.repeat(d["trip_mode"], h), np.repeat(np.arange(len(h)), h)
if __name__ == "__main__":
    for c in sys.argv[2:] or sorted(x for x in os.listdir(R + "/country-data") if os.path.isdir(f"{R}/country-data/{x}/built")):
        lat, lon, name = places(c); ids = {}
        d, a, b, ride, mode, trip = load(c)
        key = np.array([ids.setdefault((name[i], round(lat[i] * 50), round(lon[i] * 30)), len(ids)) for i in range(len(lat))])
        A, B = key[a], key[b]
        for m in (2, 1, 0):
            w = (mode == m) & (A != B); 
            if w.sum() < 500: continue
            code = A[w] * len(ids) + B[w]; N = len(ids); o = np.lexsort((ride[w], code)); u, at, k = np.unique(code[o], return_index=True, return_counts=True); mid = ride[w][o][at + k // 2]
            table = {int(x): (int(y), int(z)) for x, y, z in zip(u, mid, k) if z >= 4}; pairs = [(x // N, x % N, v, table[(x % N) * N + x // N]) for x, v in table.items() if x // N < x % N and (x % N) * N + x // N in table]
            if len(pairs) < 20: continue
            r = np.array([(p[2][0] - p[3][0]) / 60 for p in pairs]); t = np.array([(p[2][0] + p[3][0]) / 120 for p in pairs])
            print(f"{c:22}{KIND[m]:6}{len(pairs):7d} pairs | same minute {np.mean(np.abs(r) < .5) * 100:3.0f}% | off by 3+ min {np.sum(np.abs(r) >= 3):5d} | 5+ {np.sum(np.abs(r) >= 5):4d} | off by half {np.sum(np.abs(r) > .5 * t + 1):4d}")
            first = {}; [first.setdefault(int(k_), i) for i, k_ in enumerate(key)]
            if "-v" in os.environ.get("SHOW", ""):
                for i in np.argsort(-np.abs(r))[:12]:
                    p = pairs[i]; q = [first[int(x)] for x in p[:2]]; km = 111.2 * np.hypot(lat[q[0]] - lat[q[1]], (lon[q[0]] - lon[q[1]]) * np.cos(np.radians(lat[q[0]]))); print(f"     {name[q[0]]} - {name[q[1]]}: {km:.1f} km, there {p[2][0] / 60:.0f} min ({p[2][1]}), back {p[3][0] / 60:.0f} ({p[3][1]})")
