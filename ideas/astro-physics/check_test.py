"""Idea 53: the check with the added point 4. python3 check_test.py <folder with the patched prep/ and country-data/> : Friday as a new timetable (false alarms), then planted faults, also a single company of an area."""
import sys, os, numpy as np
from multiprocessing import Pool
R = sys.argv[1]; sys.argv = [sys.argv[0], R]; import injections as I, new_rules as N
C = I.C; CS = sorted(x for x in os.listdir(R + '/country-data') if os.path.exists(f'{R}/country-data/{x}/built/service-day-friday.bin'))
def company(D, L, tr, share, factor, g):
    """share of the bus lines that run within 20 km of a stop drawn by its calls get other ride times"""
    b = ~D['train']; w = np.bincount(D['station'][b], minlength=len(D['la'])); s = g.choice(len(w), p=w / w.sum()); hit = np.zeros(L.max() + 1, bool); hit[np.unique(L[D['own'][b & I.near(D, s, 20)[D['station']]]])] = True
    mine = hit & (g.random(len(hit)) < share); st = np.full(D['trips'], 10**9); np.minimum.at(st, D['own'], D['time']); q = mine[L][D['own']]
    return dict(D, time=np.where(q, np.round((st[D['own']] + (D['time'] - st[D['own']]) * factor) / 60) * 60, D['time']).astype(np.int64))
def work(a):
    c, kind, n = a; D = N.read(c, 'weekday')
    if kind in ('friday', 'saturday', 'sunday'): return a, C.too_much_or_fast(D, N.read(c, kind))
    L, tr = I.lines(D); g = np.random.default_rng([n, 5])
    if kind.startswith('company'): _, share, factor = kind.split(); return a, C.too_much_or_fast(D, company(D, L, tr, float(share), float(factor), g))
    return a, C.too_much_or_fast(D, I.plant(D, L, tr, kind, g))
if __name__ == '__main__':
    T = [(c, k, 0) for k in ('friday', 'saturday') for c in CS] + [(c, k, 0) for c in ('ireland', 'denmark') for k in ('nothing', 'all buses twice, 5 minutes apart', 'all buses twice', 'all rides a fifth quicker', 'all rides a fifth slower', 'all one hour late') if k != 'nothing'] + [(c, f'company {s} {f}', n) for c in ('ireland', 'denmark', 'czechia') for s in (1, .5, .25) for f in (.8, 1.2) for n in range(10)]
    T.sort(key=lambda t: t[0] not in ('germany', 'france', 'great-britain'))
    with Pool(4) as p: r = p.map(work, T, chunksize=1)
    for k in ('friday', 'saturday'): x = [(c, w) for (c, q, _), w in r if q == k]; print(k, 'as new timetable:', sum(bool(w) for _, w in x), 'of', len(x), 'countries named something;', [(c, len(w), w[0]) for c, w in x if w][:6])
    for (c, k, n), w in r:
        if k.startswith('all'): print(c, '|', k, '|', len(w), w[:2])
    for s in (1, .5, .25):
        for f in (.8, 1.2): x = [(c, w) for (c, q, _), w in r if q == f'company {s} {f}']; print(f'{s:.0%} of the bus lines around a town, times x {f}:', ', '.join('%s %d of %d' % (c, sum(bool(w) for d, w in x if d == c), sum(d == c for d, _ in x)) for c in ('ireland', 'denmark', 'czechia')))
