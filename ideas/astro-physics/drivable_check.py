"""Idea 56: python3 drivable_check.py <checkout before> <checkout after> COUNTRY... : what drivable_lines.py changed. Only times inside trips may differ, and nothing may leave or arrive earlier."""
import sys, os, importlib.util, numpy as np
sys.path.insert(0, sys.argv[1] + "/prep"); from container import read_container
for c in sys.argv[3:]:
    long = trips = 0; longer = []; worst = 0
    for kind in ("weekday", "friday", "saturday", "sunday"):
        a, b = (read_container(f"{r}/country-data/{c}/built/service-day-{kind}.bin")[1] for r in sys.argv[1:3])
        for k in a: assert k in ("hop_ride", "hop_dwell") or np.array_equal(a[k], b[k]), k
        n = a["trip_hops"].astype(np.int64); at = np.r_[0, np.cumsum(n)][:-1]; own = np.repeat(np.arange(len(n)), n)
        def clock(d):
            r, w = d["hop_ride"].astype(np.int64), d["hop_dwell"].astype(np.int64); r[d["long_ride_hop"]] = d["long_ride_seconds"]; w[d["long_dwell_hop"]] = d["long_dwell_seconds"]; e = np.cumsum(r + w); e -= np.repeat((e - r - w)[at], n); return e, e - r
        (ea, la), (eb, lb) = clock(a), clock(b); assert (eb >= ea).all() and (lb >= la).all(), "something earlier"
        t = np.flatnonzero(np.bincount(own, ea != eb, len(n))); last = np.r_[at[1:], len(own)] - 1; x, y = ea[last[t]] / 60, eb[last[t]] / 60; trips += len(t); longer += (y - x).tolist(); long += (y > 90).sum(); worst = max(worst, y.max() if len(y) else 0)
    q = np.array(longer); print(f"{c}: {trips} trips changed on the four days, only later, never earlier; the end is {np.median(q):.0f} minutes later (middle), at most {q.max():.0f}; {long} trips now take over 90 minutes, the longest {worst:.0f}")
