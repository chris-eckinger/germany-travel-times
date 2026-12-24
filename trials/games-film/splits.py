# Reads what splits.c wrote: python3 splits.py TO FROM
import sys, numpy as np
B = [0, 30, 60, 120, 180, 240, 360, 480, 1440]
for name, f in zip(("to", "from"), sys.argv[1:]):
    a = np.fromfile(f, np.float32).reshape(16, -1, 3); print(name, a.shape)
    for lo, hi in zip(B, B[1:]):
        r = a[(a[..., 0] >= lo) & (a[..., 0] < hi)]
        if len(r) < 50: continue
        q = np.percentile(r[:, 1], [10, 50, 90]); print(f"{lo:5}-{hi:<5}{len(r):8} tiles: waiting {q[0]:4.0f} {q[1]:4.0f} {q[2]:4.0f} (10, 50, 90%), share {100*r[:,1].sum()/r[:,0].sum():3.0f}%, walk at the tile {np.median(r[:,2]):4.0f}")
    # pairs of tiles with about the same average: how different is the waiting?
    g = np.random.default_rng(1); d = []; turn = tot = 0
    for p in a:
        i, j = g.integers(0, len(p), (2, 40000)); near = (abs(p[i, 0] - p[j, 0]) < 5) & (p[i, 0] < 360); d += list(abs(p[i, 1] - p[j, 1])[near])
        gap = p[i, 0] - p[j, 0]; trip = (p[i, 0] - p[i, 1]) - (p[j, 0] - p[j, 1]); ok = (abs(gap) >= 10) & (p[i, 0] < 360) & (p[j, 0] < 360); turn += (gap * trip < 0)[ok].sum(); tot += ok.sum()
    print("same average (within 5 min, up to 6 h): waiting differs by", np.percentile(d, [50, 90]).round(), "min; order turns round without the waiting:", round(100 * turn / tot, 1), "%")
