# How many towns can a group choose from if the average trip may be a few minutes longer than the shortest?
#   python3 ten_minutes_more_towns.py <numbers: times.f32 (23 cities), lat.npy, lon.npy> <GeoNames DE.txt, CC BY 4.0>
import sys, numpy as np
P, F = sys.argv[1:]; la, lo = np.load(P + '/lat.npy'), np.load(P + '/lon.npy'); T = np.memmap(P + '/times.f32', np.float32, 'r').reshape(-1, len(la)); n = len(T)
names = open(P + '/order').read().split()[:n]; towns = {}
for l in open(F, encoding='utf8'):
    c = l.split('\t')
    if c[6] == 'P' and c[7] in ('PPL', 'PPLC', 'PPLA', 'PPLA2', 'PPLA3', 'PPLA4') and int(c[14] or 0) >= 20000: towns[c[1]] = (float(c[4]), float(c[5]), int(c[14]))
N = list(towns); C = np.array([towns[t][:2] for t in N]); size = np.array([towns[t][2] for t in N]); B = np.empty((n, len(N)), np.float32)
for k, (a, b) in enumerate(C):          # a town = its best-connected tile within 2 km of the centre, for all 23 cities together
    i = np.flatnonzero((np.abs(la - a) < .018) & (np.abs(lo - b) < .028)); B[:, k] = T[:, i][:, T[:, i].mean(0).argmin()] if len(i) else np.nan
ok = np.isfinite(B).all(0); N = [t for t, o in zip(N, ok) if o]; B, size = B[:, ok], size[ok]; print(len(N), 'towns with 20,000 residents or more,', (size >= 100000).sum(), 'with 100,000')
r = np.random.default_rng(67)
for g in (2, 3, 4, 6):
    G = [r.choice(n, g, False) for _ in range(3000)]; A = np.array([B[x].mean(0) for x in G]); best = A.min(1, keepdims=True); worst = np.array([B[x].max(0) for x in G]); at = A.argmin(1); out = []
    for m in (5, 10, 15, 20, 30):
        near = A <= best + m; q = near.sum(1); fair = np.where(near, worst, 1e9).min(1); gain = worst[np.arange(len(G)), at] - fair
        out.append(f'{m} min: {np.median(q):.0f} towns ({np.quantile(q, .25):.0f} to {np.quantile(q, .75):.0f}), {np.median((near & (size >= 100000)).sum(1)):.0f} large; only one {100 * (q == 1).mean():.0f}%; longest trip up to {gain.mean():.0f} min shorter')
    print(f'\n{g} people, shortest average {np.median(best):.0f} min'); print('\n'.join('   ' + o for o in out))
ix = [names.index(c) for c in ('Hamburg', 'Koeln', 'Muenchen')]; a = B[ix].mean(0); o = a.argsort(); print('\nHamburg, Koeln, Muenchen:', ', '.join(f'{N[k]} +{a[k] - a[o[0]]:.0f}' for k in o[:16]))
