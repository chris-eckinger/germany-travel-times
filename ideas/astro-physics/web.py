"""Idea 61: the web of towns. python3 web.py <folder where hits.py has built> <input folder> <land.geojson.gz> <out.npz>. Needs clang, numpy, matplotlib (only to tell which towns lie in the country).
Towns: towns.json (background map; towns nearer than 25 km to a city are left out there). A town's stops, up to three, at least 300 m apart: stations with 10 or more train calls within 2 km, then the stops with the most calls within 1.5 km. Between two towns the best pair counts (the busiest stop alone was a dead end in some towns)."""
import sys, os, json, gzip, subprocess, numpy as np; from matplotlib.path import Path
W, IN, LAND, OUT = sys.argv[1:5]; HERE = os.path.dirname(os.path.abspath(__file__))
def stream(path, name, kind):
    b = open(path, "rb").read(); n = int.from_bytes(b[12:16], "little")
    for k in range(n):
        q = b[64 + 40 * k:104 + 40 * k]
        if q[:24].rstrip(b"\0").decode() == name: c, o = int.from_bytes(q[28:32], "little"), int.from_bytes(q[32:36], "little"); return np.frombuffer(b, kind, c, o)
t = json.load(open(HERE + "/towns.json")); P = [Path(np.array(p[0])) for q in [(g.get("geometry", g)) for g in (lambda g: g.get("features", [g]))(json.load(gzip.open(LAND)))] for p in ([q["coordinates"]] if q["type"] == "Polygon" else q["coordinates"])]
name = t["cities"]["names"] + t["towns"]["names"]; at = np.concatenate([np.cumsum(np.array(t[k]["steps"]).reshape(-1, 2), 0) / 1000 for k in ("cities", "towns")]); city = np.arange(len(name)) < len(t["cities"]["names"])
i = np.any([p.contains_points(at[:, ::-1]) for p in P], 0); name = np.array(name)[i]; at = at[i]; city = city[i]
tla, tlo = stream(IN + "/tiles.bin", "latitude_e7", "<i4") / 1e7, stream(IN + "/tiles.bin", "longitude_e7", "<i4") / 1e7  # a station lies where the nearest tile is
ao, near, sec = stream(IN + "/tiles.bin", "access_offsets", "<i4"), stream(IN + "/tiles.bin", "access_stations", "<i4"), stream(IN + "/tiles.bin", "access_seconds", "<u2"); G = len(stream(IN + "/footpaths.bin", "footpath_offsets", "<i4")) - 1
la, lo = np.full(G, np.nan), np.full(G, np.nan); o = np.argsort(-sec.astype(int), kind="stable"); tile = np.repeat(np.arange(len(tla)), np.diff(ao)); la[near[o]], lo[near[o]] = tla[tile[o]], tlo[tile[o]]
hm = np.repeat(stream(IN + "/weekday.bin", "trip_mode", "u1"), stream(IN + "/weekday.bin", "trip_hops", "<u2").astype(int)); h = stream(IN + "/weekday.bin", "hop_arrival_station", "<i4"); train = np.bincount(h[hm == 2], minlength=len(la)); allc = np.bincount(h, minlength=len(la))
st, own = [], []
for n, (y, x) in enumerate(at):
    d = np.hypot((la - y) * 111.2, (lo - x) * 111.2 * np.cos(np.radians(y))); near = np.flatnonzero((d < 1.5) & (allc > 0) | (d < 2) & (train >= 10)); mine = []
    for s in near[np.argsort(-(allc[near] + 1e6 * (train[near] >= 10) + 1e3 * train[near]))]:
        if len(mine) == 3 or len(mine) and train[mine[0]] >= 40: break
        if all(np.hypot((la[s] - la[m]) * 111.2, (lo[s] - lo[m]) * 70) > .3 for m in mine): mine.append(s)
    st += mine; own += [n] * len(mine)
st, own = np.array(st, "<i4"), np.array(own); print("towns", len(at), "without a stop", list(name[np.setdiff1d(np.arange(len(at)), own)]), "stops", len(st)); st.tofile(OUT + ".i32"); N = len(st)
subprocess.run(["clang", "-O3", "-msse4.1", "-w", "-I", W, "-o", W + "/web", HERE + "/web.c", "-lm"], check=True)
if len(sys.argv) > 5: N = int(sys.argv[5])
cut = np.linspace(0, N, 5).astype(int); jobs = [subprocess.Popen([W + "/web", IN, OUT + ".i32", str(a), str(b), f"{OUT}.{a}"]) for a, b in zip(cut, cut[1:])]
for j in jobs: assert j.wait() == 0
M = np.concatenate([np.fromfile(f"{OUT}.{a}", "<f4").reshape(-1, len(st)) for a in cut[:-1]]); K = np.unique(own); B = np.full((len(at), len(st)), np.inf, "f4"); np.minimum.at(B, own[:len(M)], M); T = np.full((len(at), len(at)), np.inf, "f4"); np.minimum.at(T.T, own, B.T); T = T[np.ix_(K, K)]
np.savez_compressed(OUT, minutes=T, name=name[K], at=at[K], city=city[K]); print(T.shape, np.median(T))
