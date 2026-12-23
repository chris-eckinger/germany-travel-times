# residents_without.py FOLDER [south,west,north,east] [--plant]: a gap on ALL kinds of day, measured from outside by where people live.
# Per square of about 5 km: departures within 15 minutes' walk of the average resident (best kind of day), against squares with about as many
# residents within 80 km. FOLDER holds the search inputs of a whole site and population.bin (residents per tile).
import sys, numpy as np
from legs_by_day import read, KINDS
f = sys.argv[1]; t = read(f + '/tiles.bin', ['latitude_e7', 'longitude_e7', 'access_offsets', 'access_stations', 'access_seconds']); pop = read(f + '/population.bin', ['population'])['population'].astype(float)
la, lo = t['latitude_e7'] / 1e7, t['longitude_e7'] / 1e7; ns = int(t['access_stations'].max()) + 1; box = [a for a in sys.argv[2:] if a != '--plant']
y0, x0, y1, x1 = map(float, box[0].split(',')) if box else (-90, -180, 90, 180); lived = (pop > 0) & (la > y0) & (la < y1) & (lo > x0) & (lo < x1)
tile = np.repeat(np.arange(len(la)), np.diff(t['access_offsets'])); near = (t['access_seconds'] <= 900) & lived[tile]; tile, station = tile[near], t['access_stations'][near]
def leaving(kind, gone=None):
    d = read(f'{f}/{kind}.bin', ['trip_first_station', 'trip_hops', 'hop_arrival_station']); hops = d['trip_hops'].astype(np.int64); to = d['hop_arrival_station'].astype(np.int64); keep = np.ones(len(to), bool); keep[np.cumsum(hops) - 1] = False
    return np.bincount(np.r_[to[keep], d['trip_first_station']], minlength=ns)[:ns]
N = np.array([leaving(k) for k in KINDS], float).max(0)
wide = .045 / np.cos(np.radians(la.round())); idx = np.where(lived)[0]
cell = np.unique(np.round(la[idx] / .045).astype(np.int64) * 1000000 + np.round(lo[idx] / wide[idx]).astype(np.int64) + 500000, return_inverse=True)[1]; m = cell.max() + 1
R = np.bincount(cell, pop[idx]); Y, X = np.bincount(cell, pop[idx] * la[idx]) / R, np.bincount(cell, pop[idx] * lo[idx]) / R; XY = np.c_[Y * 111.2, X * 111.2 * np.cos(np.radians(52))]
from scipy.spatial import cKDTree
tree = cKDTree(XY); big = np.where(R >= 2000)[0]; around = [np.array([j for j in g if j != i and R[i] / 1.6 < R[j] < R[i] * 1.6]) for i, g in zip(big, tree.query_ball_point(XY[big], 80))]
def judge(N):
    s = np.bincount(tile, N[station], len(la))[idx]; V = np.bincount(cell, pop[idx] * np.log(1 + s)) / R; none = np.bincount(cell, pop[idx] * (s == 0)) / R
    usual = np.array([np.median(V[g]) if len(g) >= 5 else np.nan for g in around]); return V, none, usual, (np.exp(V[big] - usual) < .2) & ~np.isnan(usual), s
V, none, usual, flag, s = judge(N)
print(f'{f.split("/")[-1]} {box}: {len(R)} squares, {R.sum() / 1e6:.1f} million residents, {pop[idx][s == 0].sum() / R.sum():.1%} without a departure within 15 minutes; {len(big)} squares of 2,000 or more, below a fifth of their peers: {flag.sum()}')
o = np.where(flag)[0]; o = o[np.argsort(-R[big[o]])]
def held(j): p = np.sort(pop[idx[cell == j]])[::-1]; return int(np.searchsorted(p.cumsum(), p.sum() / 2)) + 1   # tiles that hold half the residents: a large town on a handful of tiles is worth a second look
for i in o[:600]: j = big[i]; print(f'  {Y[j]:.2f},{X[j]:.2f} residents {R[j]:.0f}, without any {none[j]:.0%}, departures near by {np.exp(V[j]) - 1:.0f}, peers {np.exp(usual[i]) - 1:.0f}, half of them in {held(j)} tiles')
if '--plant' in sys.argv:
    rng = np.random.default_rng(1); ok = big[~flag & ~np.isnan(usual)]
    for share in (1, .8, .5):
        hit = 0; tries = 60
        for j in rng.choice(ok, tries, replace=False):
            st = np.unique(station[np.isin(tile, idx[cell == j])]); less = N.copy(); less[st] *= 1 - share; r = judge(less)[3]; hit += r[np.where(big == j)[0][0]]
        print(f'  planted: {share:.0%} of all departures of a square gone on all days: found {hit} of {tries}', flush=True)
