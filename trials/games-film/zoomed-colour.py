# Zoomed out, a hexagon shows one colour for all its tiles. Which value gives most residents their own colour: the mean (as now), the median or the most common colour? All weighted by residents.
#     python3 zoomed-colour.py HOURS RESIDENTS GROUPS7 GROUPS6 GROUPS5      HOURS: from hours.c, 10 places; 1440 min = no connection within 24 hours
import sys
# RESIDENTS: int32 per tile, "population" of loadTiles(manifest, ..., "mixed") in web/tiles.js; GROUPS: from groups.cjs
import numpy as np
BORDERS = np.array([15, 30, 40, 50, 60, 90, 120, 180, 240, 300, 360, 480, 720, 1080, 1440]); RANGES = np.array([30, 60, 120, 360, 1440]); steps = lambda v: np.digitize(v, BORDERS); ranges = lambda v: np.digitize(v, RANGES)
P = np.fromfile(sys.argv[2], np.int32).astype(float); H = np.memmap(sys.argv[1], np.uint16).reshape(-1, len(P), 24)
for level, name in zip((7, 6, 5), sys.argv[3:6]):
    g = np.fromfile(name, np.int32); lived = P > 0; G = g[lived]; W = P[lived]; n = g.max() + 1; total = np.bincount(G, W, n)
    for what in ('mean 6-22', 8, 20, 2):
        rows = []
        for p in range(0, 10, 3):
            v = (H[p][:, 6:22].mean(1) if isinstance(what, str) else np.array(H[p][:, what], float))[lived]
            mean = np.bincount(G, W * v, n) / np.maximum(total, 1); mean[(np.bincount(G, W * (v >= 1440), n) < total) & (mean >= 1440)] = 1439
            o = np.lexsort((v, G)); c = np.cumsum(W[o]); before = np.concatenate(([0], np.cumsum(total)))[:-1]; at = np.minimum(np.searchsorted(c, before + total / 2), len(o) - 1); median = np.where(total > 0, v[o][at], 0)
            s = steps(v); table = np.bincount(G * 16 + s, W, n * 16).reshape(n, 16); common = table.argmax(1)
            for shown, r in ((steps(mean), ranges(mean)), (steps(median), ranges(median)), (common, ranges(np.concatenate(([0], BORDERS)))[common])):
                d = np.abs(shown[G] - s); rows.append([100 * W[k].sum() / W.sum() for k in (d == 0, d > 1, r[G] != ranges(v))])
        r = np.array(rows).reshape(-1, 3, 3).mean(0); print('res %d %-9s ' % (level, what) + '   '.join('%s: own colour %.1f%%, two or more off %.2f%%, other hue %.1f%%' % (k, *x) for k, x in zip(('mean', 'median', 'most common'), r)), flush=True)
