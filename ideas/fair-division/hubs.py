# Two meeting places at once for a big group; how large the area is that is nearly as good as the best. python3 hubs.py <numbers of prepare.py>
import numpy as np, sys; P = sys.argv[1]
L = np.fromfile(P + '/list.f32', np.float32).reshape(49, -1); T = np.fromfile(P + '/times.f32', np.float32).reshape(23, -1)
la, lo = np.load(P + '/lat.npy'), np.load(P + '/lon.npy'); r = np.random.default_rng(3)
def two(X, starts=40):   # best pair by turns: everybody goes to the nearer one, each half takes its best tile
    best = (1e9,)
    for _ in range(starts):
        g = r.integers(0, 2, len(X)).astype(bool)
        for _ in range(12):
            if g.all() or not g.any(): break
            a, b = X[g].sum(0).argmin(), X[~g].sum(0).argmin(); h = X[:, a] < X[:, b]
            if (h == g).all(): break
            g = h
        else: pass
        if g.all() or not g.any(): continue
        a, b = X[g].sum(0).argmin(), X[~g].sum(0).argmin(); t = np.minimum(X[:, a], X[:, b])
        if t.mean() < best[0]: best = (t.mean(), t.max(), a, b, int((X[:, a] < X[:, b]).sum()))
    return best
m = L.mean(0); k = m.argmin(); print('list, one place: average %.0f longest %.0f at %.2f %.2f' % (m[k], L[:, k].max(), la[k], lo[k]))
b = two(L, 25); print('list, two places: average %.0f longest %.0f at %.2f %.2f and %.2f %.2f, %d of 49 at the first' % (b[0], b[1], la[b[2]], lo[b[2]], la[b[3]], lo[b[3]], b[4]))
pop = np.fromfile(P + '/residents.u32', np.uint32)
print('area within 5, 10, 20, 30 per cent of the lowest average, share of inhabited tiles')
for n in (2, 5, 12):
    A = []
    for _ in range(60):
        x = T[r.choice(18, n, False)].mean(0); A.append([(x <= x.min() * q).mean() * 100 for q in (1.05, 1.1, 1.2, 1.3)])
    print(n, 'places', *('%.2f' % v for v in np.median(A, 0)))
print('list', *('%.2f' % ((m <= m.min() * q).mean() * 100) for q in (1.05, 1.1, 1.2, 1.3)))
one, twoo = [], []
for _ in range(60):
    x = T[r.choice(18, 12, False)]; k = x.mean(0).argmin(); b = two(x, 12); one.append((x[:, k].mean(), x[:, k].max())); twoo.append(b[:2] + (min(b[4], 12 - b[4]),))
print('60 groups of 12 cities: one place average %.0f longest %.0f;' % tuple(np.mean(one, 0)), 'two places average %.0f longest %.0f, smaller half %.1f people' % tuple(np.mean(twoo, 0)))
b = two(L, 200); print('check with 200 starts: %.1f %.0f' % b[:2])
