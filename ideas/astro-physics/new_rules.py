"""Idea 53, two more rules for prep/check_update.py: python3 new_rules.py <folder with prep/ and country-data/> : false alarms (Monday-Thursday against Friday, Saturday) and planted faults"""
import sys, os, shutil, tempfile, numpy as np
from multiprocessing import Pool
sys.argv = [sys.argv[0], sys.argv[1]]; import injections as I
C, R = I.C, I.R
def read(country, kind):
    with tempfile.TemporaryDirectory() as f:
        for x, y in (('stations.bin', 'stations'), (f'service-day-{kind}.bin', kind)): shutil.copy(f'{R}/country-data/{country}/built/{x}', f'{f}/{country}.{y}.bin')
        return C.load(f, f, None, country, kind)
def rides(D):
    """typical minutes between two neighbouring stops (about 300 m squares), trains and buses apart"""
    o, s, t = D['own'], D['station'], D['time']; i = np.flatnonzero(o[1:] == o[:-1]); c = np.round(D['la'][s] * 370).astype(np.int64) * 40000 + np.round((D['lo'][s] + 40) * 230).astype(np.int64)
    key = np.stack([c[i], c[i + 1], D['train'][i]], 1); u, j = np.unique(key, axis=0, return_inverse=True); n = np.bincount(j.ravel()); return {tuple(k): (x, m) for k, x, m in zip(u.tolist(), np.bincount(j.ravel(), (t[i + 1] - t[i])) / n, n)}
def rules(A, B):
    """times as many calls (trains, buses) and times as long rides (trains, buses) as before"""
    a, b = rides(A), rides(B); out = []
    for z in (1, 0): x, y = (np.unique(np.stack([D['station'], D['time'] // 60, D['own']], 1)[D['train'] == z], axis=0).shape[0] for D in (A, B)); out.append(y / max(1, x) if x > 2000 else 1.)
    for z in (1, 0):
        k = [k for k in a if k[2] == z and k in b and a[k][0] >= 60]; w = np.array([min(a[q][1], b[q][1]) for q in k]); out.append(sum(b[q][0] * v for q, v in zip(k, w)) / sum(a[q][0] * v for q, v in zip(k, w)) if len(k) > 50 else 1.)
    return out
def work(a):
    c, kind = a; D = read(c, 'weekday')
    if kind in ('friday', 'saturday'): return c, kind, rules(D, read(c, kind))
    L, tr = I.lines(D); return c, kind, rules(D, I.plant(D, L, tr, kind, np.random.default_rng(1)))
if __name__ == '__main__':
    cs = sorted(x for x in os.listdir(R + '/country-data') if os.path.exists(f'{R}/country-data/{x}/built/service-day-friday.bin'))
    F = ['all buses twice', 'all buses twice, 5 minutes apart', 'all rides a fifth quicker', 'all rides a fifth slower']; T = [(c, 'friday') for c in cs] + [(c, 'saturday') for c in cs] + [(c, k) for c in ('ireland', 'denmark') for k in F]
    T.sort(key=lambda t: t[0] not in ('germany', 'france', 'great-britain'))
    with Pool(3) as p: r = p.map(work, T, chunksize=1)
    for k in ('friday', 'saturday'):
        print(k, 'against Monday-Thursday: calls trains, calls buses, rides trains, rides buses'); q = [(c, v) for c, x, v in r if x == k]
        for j, n in enumerate(('calls trains', 'calls buses', 'rides trains', 'rides buses')): s = sorted((v[j], c) for c, v in q); print('  %-13s lowest %s, highest %s' % (n, ', '.join('%s %.3f' % (c, v) for v, c in s[:2]), ', '.join('%s %.3f' % (c, v) for v, c in s[-3:])))
    for c, k, v in r:
        if k in F: print(c, k, [round(x, 2) for x in v])
