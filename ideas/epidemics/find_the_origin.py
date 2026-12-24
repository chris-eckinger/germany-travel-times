# How many travel times give away where somebody lives?   python3 find_the_origin.py <numbers: times.f32 (23 cities), order, lat.npy, lon.npy, residents.u32>
import sys, numpy as np
P = sys.argv[1]; la, lo = np.load(P + '/lat.npy'), np.load(P + '/lon.npy'); pop = np.fromfile(P + '/residents.u32', np.uint32).astype(float); T = np.memmap(P + '/times.f32', np.float32, 'r').reshape(-1, len(la)); N = open(P + '/order').read().split(); keep = np.flatnonzero(pop > 0)
la, lo, pop = la[keep], lo[keep], pop[keep]; T = np.array(T[:, keep]); r = np.random.default_rng(3); home = r.choice(len(la), 300, p=pop / pop.sum()); print(len(la), 'inhabited tiles,', round(pop.sum() / 1e6, 1), 'million residents')
print('cities known | times given to | residents who fit, middle (quarter below) | furthest-spread: half of those who fit live within km of the home | under 1,000 residents fit')
for step in (1, 5, 15, 60):
    for k in (1, 2, 3, 4, 6, 8):
        a = []
        for h in home:
            c = r.choice(len(T), k, False); ok = np.ones(len(la), bool)
            for i in c: ok &= np.abs(T[i] - T[i][h]) <= step / 2
            d = np.hypot((la[ok] - la[h]) * 111.2, (lo[ok] - lo[h]) * 70); p = pop[ok]; o = d.argsort(); a.append((p.sum(), d[o][np.searchsorted(p[o].cumsum(), p.sum() / 2)]))
        a = np.array(a); print(f'{k} | {step} min | {np.median(a[:, 0]):,.0f} ({np.quantile(a[:, 0], .25):,.0f}) | {np.median(a[:, 1]):.1f} | {100 * (a[:, 0] < 1000).mean():.0f}%')
