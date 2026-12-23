# Does counting find a missing bus company? 200 random populated spots of Germany lose a share of the weekday bus trips that call within RADIUS km; the rule of service_by_day.py (area of 10 km, week below 70% of the better weekend day) reads the result.
import sys; from departures_at import *
ns = 1000000; e = np.repeat(np.arange(len(la)), np.diff(t['access_offsets'])); o = np.argsort(-t['access_seconds'].astype(int)); sla, slo = np.full(ns, np.nan), np.full(ns, np.nan); sla[t['access_stations'][o]] = la[e[o]]; slo[t['access_stations'][o]] = lo[e[o]]
hop = {k: D[k]['hop_arrival_station'] for k in K}; trip = np.repeat(np.arange(len(D['weekday']['trip_hops'])), D['weekday']['trip_hops']); bus = D['weekday']['trip_mode'] != 2; rng = np.random.default_rng(2); spots = rng.integers(len(la), size=200)
N = {k: np.bincount(hop[k], minlength=ns) for k in K}
for radius in (3, 8):
    for share in (1, .7, .5):
        found = flagged = used = 0
        for s in spots:
            d2 = ((sla - la[s]) * 111) ** 2 + ((slo - lo[s]) * 111 * np.cos(np.radians(la[s]))) ** 2; area = np.where(d2 < 5.5 ** 2)[0]; we = max(N['saturday'][area].sum(), N['sunday'][area].sum()); wd = N['weekday'][area].sum()
            if wd < 100: continue
            near = np.zeros(ns, bool); near[np.where(d2 < radius ** 2)[0]] = 1; hit = np.unique(trip[near[hop['weekday']]]); hit = hit[bus[hit]]; gone = np.zeros(len(bus), bool); gone[hit[rng.random(len(hit)) < share]] = 1
            inside = np.zeros(ns, bool); inside[area] = 1; lost = (gone[trip] & inside[hop['weekday']]).sum(); used += 1
            rule = lambda x: (x < .7 * we and we >= 100) or (x == 0 and we >= 4); found += rule(wd - lost); flagged += rule(wd)
        print(f'buses within {radius} km, {share:.0%} of the trips missing: found {found} of {used} (before planting {flagged})', flush=True)
