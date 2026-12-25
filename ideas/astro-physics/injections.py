"""Idea 53: python3 injections.py <folder with prep/ and country-data/> country ... : plants faults in a finished timetable (weekday) and asks prep/check_update.py whether it notices."""
import sys, os, shutil, tempfile, numpy as np
from multiprocessing import Pool
R = os.path.abspath(sys.argv[1]); sys.path.insert(0, R + '/prep'); import check_update as C
def read(country):
    with tempfile.TemporaryDirectory() as f:
        for x, y in (('stations.bin', 'stations'), ('service-day-weekday.bin', 'weekday')): shutil.copy(f'{R}/country-data/{country}/built/{x}', f'{f}/{country}.{y}.bin')
        return C.load(f, f, None, country, 'weekday')
def keep(D, m): return dict(D, station=D['station'][m], time=D['time'][m], own=D['own'][m], train=D['train'][m])
def lines(D):
    """a line here: trips with the same two end stops, in either direction, and the same sort of vehicle"""
    n = D['trips']; first = np.full(n, -1); last = np.full(n, -1); last[D['own']] = D['station']; first[D['own'][::-1]] = D['station'][::-1]; tr = np.zeros(n, bool); tr[D['own']] = D['train']
    c = lambda s: np.round(D['la'][s] * 90).astype(int) * 10**5 + np.round((D['lo'][s] + 40) * 55).astype(int); a, b = c(first), c(last)
    return np.unique(np.c_[np.minimum(a, b), np.maximum(a, b), tr], axis=0, return_inverse=True)[1].ravel(), tr
def near(D, s, km): return (np.hypot((D['la'] - D['la'][s]) * 111.2, (D['lo'] - D['lo'][s]) * 111.2 * np.cos(np.radians(D['la'][s]))) < km)
def plant(D, L, tr, kind, g):
    own, bus = D['own'], ~D['train']; calls = np.bincount(D['station'], minlength=len(D['la']))
    sizes = np.bincount(L, minlength=L.max() + 1); isT = np.zeros(L.max() + 1, bool); isT[L] = tr; t = lambda m: dict(D, time=np.where(m, D['time'] + 3600, D['time']))
    if kind.startswith('town'):                                      # every bus call within 5 km of a stop drawn by its calls
        s = g.choice(len(calls), p=calls / calls.sum()); return keep(D, ~(near(D, s, 5)[D['station']] & bus & (g.random(len(own)) < (1 if 'all' in kind else .5))))
    if kind == 'one railway line gone': l = g.choice(np.flatnonzero(isT & (sizes >= 10))); return keep(D, L[own] != l)
    if kind == 'one bus line gone': l = g.choice(np.flatnonzero(~isT & (sizes >= 20))); return keep(D, L[own] != l)
    if kind == 'one trip in ten gone, everywhere': return keep(D, g.random(D['trips'])[own] >= .1)
    if kind == 'one trip in four gone, everywhere': return keep(D, g.random(D['trips'])[own] >= .25)
    if kind == 'all one hour late': return t(np.ones(len(own), bool))
    if kind == 'all trains one hour late': return t(D['train'])
    if kind == 'all buses twice': return dict(D, station=np.r_[D['station'], D['station'][bus]], time=np.r_[D['time'], D['time'][bus]], own=np.r_[own, own[bus] + D['trips']], train=np.r_[D['train'], D['train'][bus]], trips=2 * D['trips'])
    if kind == 'all buses twice, 5 minutes apart': return dict(D, station=np.r_[D['station'], D['station'][bus]], time=np.r_[D['time'], D['time'][bus] + 300], own=np.r_[own, own[bus] + D['trips']], train=np.r_[D['train'], D['train'][bus]], trips=2 * D['trips'])
    if kind in ('all rides a fifth quicker', 'all rides a fifth slower'):
        st = np.full(D['trips'], 10**9); np.minimum.at(st, own, D['time']); return dict(D, time=(st[own] + (D['time'] - st[own]) * (.8 if 'quicker' in kind else 1.2)).astype(np.int64))
    if kind == 'a railway station moved by 5 km':
        w = np.bincount(D['station'], D['train'], len(calls)); s = g.choice(np.flatnonzero(w >= 20)); m = near(D, s, .5); return dict(D, la=np.where(m, D['la'] + 5 / 111.2, D['la']))
    raise ValueError(kind)
KINDS = ['nothing', 'town: all buses gone', 'town: half the buses gone', 'one railway line gone', 'one bus line gone', 'one trip in ten gone, everywhere', 'one trip in four gone, everywhere', 'all one hour late', 'all trains one hour late', 'all buses twice', 'all buses twice, 5 minutes apart', 'all rides a fifth quicker', 'all rides a fifth slower', 'a railway station moved by 5 km']
def work(a):
    country, kind, n = a; D = read(country); L, tr = lines(D); g = np.random.default_rng([n, KINDS.index(kind)]); E = D if kind == 'nothing' else plant(D, L, tr, kind, g)
    k = C.still_served(D, E); area, cause = C.by_area(D, E, k), C.by_cause(D, k); return country, kind, bool(area or cause[2]), len(area), 100 * (~k).mean(), 100 * (len(C.once(E)) / len(C.once(D)) - 1)
if __name__ == '__main__':
    one = {'nothing', 'one trip in ten gone, everywhere', 'one trip in four gone, everywhere'} | {k for k in KINDS if k.startswith('all ')}
    with Pool(4) as p: r = p.map(work, [(c, k, n) for c in sys.argv[2:] for k in KINDS for n in range(1 if k in one else 24)], chunksize=1)
    for k in KINDS:
        print(f'{k:36s}', ' | '.join('%s noticed %d of %d, change of calls %+.1f%%, places named %.0f' % (c, sum(x[2] for x in q), len(q), np.mean([x[5] for x in q]), np.mean([x[3] for x in q])) for c in sys.argv[2:] for q in [[x for x in r if x[0] == c and x[1] == k]]))
