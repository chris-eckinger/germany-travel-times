"""Idea 66: rides that crawl one way only. python3 mirror_slow.py <checkout with country-data/> [country ...]
Up to 2.5 km between neighbouring stops, the way back in at most 5 minutes (middle of at least 4), the way there 8 minutes or more longer. Sorted by minutes lost per day; with what the trip does before and after."""
import sys, os, numpy as np
import mirror as M
for c in sys.argv[2:] or sorted(x for x in os.listdir(M.R + "/country-data") if os.path.isdir(f"{M.R}/country-data/{x}/built")):
    lat, lon, name = M.places(c); ids = {}; d, a, b, ride, mode, trip = M.load(c)
    key = np.array([ids.setdefault((name[i], round(lat[i] * 50), round(lon[i] * 30)), len(ids)) for i in range(len(lat))]); N = len(ids); A, B = key[a], key[b]
    km = 111.2 * np.hypot(lat[a] - lat[b], (lon[a] - lon[b]) * np.cos(np.radians(lat[a]))); code = (A * N + B) * 3 + mode; back = (B * N + A) * 3 + mode
    o = np.lexsort((ride, code)); u, at, k = np.unique(code[o], return_index=True, return_counts=True); mid = ride[o][at + k // 2]
    j = np.minimum(np.searchsorted(u, back), len(u) - 1); ok = (u[j] == back) & (k[j] >= 4) & (A != B) & (km <= 2.5) & (mid[j] <= 300) & (ride - mid[j] >= 480)
    last = np.r_[trip[1:] != trip[:-1], True]; lost = (ride - mid[j]) / 60; w = np.flatnonzero(ok)
    print(f"{c:22} rides {len(ride):8d} | crawl one way {len(w):6d} | not the trip's last {np.sum(~last[w]):6d} | trips {len(np.unique(trip[w])):6d} of {len(d['trip_mode'])}")
    if len(w):
        g, inv = np.unique(code[w], return_inverse=True); s = np.bincount(inv, lost[w] * ~last[w])
        for i in np.argsort(-s)[:4 if len(sys.argv) < 4 else 25]:
            x = w[inv == i]; y = x[0]; print(f"      {name[a[y]]} -> {name[b[y]]} ({M.KIND[mode[y]]}): {km[y]:.1f} km, {len(x)} rides of {np.median(ride[x]) / 60:.0f} min, back {mid[j[y]] / 60:.0f}, last {np.sum(last[x])}, wait there {np.median(d['hop_dwell'][x]) / 60:.0f}")
