"""python3 walk_forecast.py TILES.bin STATIONS.bin: how small do the walks from tiles to stations get when only the difference to a forecast is stored?

Forecasts, as weather services make them: from the straight line alone, and corrected by the error at places nearby that are already known
(the same station seen from tiles read before; the station read before from the same tile). Then with walks rounded to 5, 10 or 20 seconds.
Sizes: compressed with zlib 9, low and high bytes apart, as the browser can unpack them itself."""
import os, sys, zlib
import numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "medical-imaging"))
from legs_by_day import read

SPEED, BACK = 4.8 / 3.6, 40
t = read(sys.argv[1], ["latitude_e7", "longitude_e7", "access_offsets", "access_stations", "access_seconds"]); s = read(sys.argv[2], ["latitude_e7", "longitude_e7"])
la, lo = t["latitude_e7"] / 1e7, t["longitude_e7"] / 1e7; off = t["access_offsets"].astype(int); st = t["access_stations"].astype(int); w = t["access_seconds"].astype(int)
tile = np.repeat(np.arange(len(la)), np.diff(off)); first = off[:-1]
d = np.hypot((la[tile] - s["latitude_e7"][st] / 1e7) * 111200, (lo[tile] - s["longitude_e7"][st] / 1e7) * 111200 * np.cos(np.radians(la[tile]))) / SPEED


def size(v):
    z = np.where(v >= 0, 2 * v, -2 * v - 1).astype(np.int64)
    return sum(len(zlib.compress((z >> k & 255).astype("u1").tobytes(), 9)) for k in ((0, 8, 16) if z.max() > 65535 else (0, 8)))


def bits(v):
    n = np.unique(v, return_counts=True)[1] / len(v); return -(n * np.log2(n)).sum()


# up to three earlier tiles that hold the same station, nearest first, among the last BACK tiles
last, near = {}, np.full((len(w), 3), -1)
for i, (a, b) in enumerate(zip(tile.tolist(), st.tolist())):
    seen = [j for j in last.get(b, ()) if a - tile[j] <= BACK]
    seen.sort(key=lambda j: (la[tile[j]] - la[a]) ** 2 + ((lo[tile[j]] - lo[a]) * .63) ** 2)
    near[i, :len(seen[:3])] = seen[:3]; last[b] = seen[:12] + [i]
same = np.arange(len(w)) - 1; same[first[np.diff(off) > 0]] = -1

print(f"{len(la)} tiles, {len(w)} walks, {(near[:, 0] >= 0).mean():.0%} with the same station at a tile read before")
print(f"in the file as it is: {len(zlib.compress(w.astype('<u2').tobytes(), 9)) / 1e3:.0f} KB")
base = None
for q in (1, 5, 10, 20):
    v = np.round(w / q).astype(int); known = v * q                                             # what the reader has already unpacked
    A = np.c_[d, np.ones(len(d))]; f = np.linalg.lstsq(A[d < 1500], known[d < 1500], rcond=None)[0]; line = A @ f; r = known - line
    get = lambda j: np.where(j >= 0, r[j], 0.)
    has = (near >= 0).astype(float); X = np.c_[get(near[:, 0]), get(near[:, 1]), get(near[:, 2]), get(same)]
    group = (has.sum(1) * 2 + (same >= 0)).astype(int); both = np.zeros(len(w)); tile_only = np.zeros(len(w))
    for g in np.unique(group):                                                                    # weights per number of known neighbours: 8 small tables
        m = group == g; ok = m & (abs(r) < 1500); both[m] = X[m] @ np.linalg.lstsq(X[ok], r[ok], rcond=None)[0]
        Y = X[:, :3]; tile_only[m] = Y[m] @ np.linalg.lstsq(Y[ok], r[ok], rcond=None)[0]
    out = []
    for name, p in (("straight line", line), ("and tiles nearby", line + tile_only), ("and the station before", line + both)):
        e = v - np.round(p / q).astype(int); out.append(f"{name} {size(e) / 1e3:.0f} KB ({bits(e):.2f} bits)")
    print(f"steps of {q} s: " + "; ".join(out))
