"""Idea 62: the clock error between two countries' files, from stops both serve. python3 fringe.py <checkout with country-data/> [country to shift by an hour, as a test]
As with two radio telescopes: arrivals of file A and file B at the same place (within 300 m, same kind of vehicle) are laid over each other at every shift from -90 to +90 minutes; the same trains in both files give a peak at the clock error."""
import sys, os, numpy as np
R = sys.argv[1]; sys.path.insert(0, R + "/prep"); from container import read_container
D = {}
for c in sorted(os.listdir(R + "/country-data")):
    p = f"{R}/country-data/{c}/built/"
    if not os.path.exists(p + "service-day-weekday.bin"): continue
    s, d = read_container(p + "stations.bin")[1], read_container(p + "service-day-weekday.bin")[1]
    n = d["trip_hops"].astype(int); trip = np.repeat(np.arange(len(n)), n)
    run = np.cumsum(d["hop_ride"].astype(np.int64) + d["hop_dwell"]); first = np.concatenate([[0], np.cumsum(n)[:-1]]); before = np.concatenate([[0], run])[first]
    t = d["trip_start_time"][trip].astype(np.int64) + run - before[trip]          # the dwell counts, too: the same in both files
    D[c] = [s["latitude_e7"] / 1e7, s["longitude_e7"] / 1e7, d["hop_arrival_station"], t + (3600 if c in sys.argv[2:] else 0), d["trip_mode"][trip] == 2]
names = list(D)
for i, a in enumerate(names):
    for b in names[i + 1:]:
        A, B = D[a], D[b]; best = []
        for rail in (True, False):
            H = np.zeros(181); stops = 0; ua, ub = (np.unique(X[2][X[4] == rail]) for X in (A, B))
            la, lb = A[0][ua], B[0][ub]; o = np.argsort(lb); ub, lb = ub[o], lb[o]
            for u, y in zip(ua, la):
                j = ub[np.searchsorted(lb, y - .003):np.searchsorted(lb, y + .003)]
                if not len(j): continue
                j = j[np.abs(B[1][j] - A[1][u]) * np.cos(np.radians(y)) < .003]
                if not len(j): continue
                stops += 1
                if stops > 400: break
                ta = A[3][(A[2] == u) & (A[4] == rail)] // 60; tb = B[3][np.isin(B[2], j) & (B[4] == rail)] // 60
                x = (tb[None] - ta[:, None]).ravel(); x = x[np.abs(x) <= 90]; H += np.bincount(x + 90, minlength=181)
            if stops and H.sum() >= 100:
                k = np.argsort(-H)[:2]; print(f"{a:20} {b:20} {'train' if rail else 'bus  '} {min(stops, 400):4d} places | peak at {k[0] - 90:+3d} min, {H[k[0]]:.0f} pairs, usual {np.median(H):.0f} | next {k[1] - 90:+3d}, {H[k[1]]:.0f}")
