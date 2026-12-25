"""python3 -I jets.py LISTS.JSON REF : places of the list of 49 bundled by the anti-kt rule. How alike are the times inside a bundle, and does a bundle stay when a place is added?
REF: 47 places x 19,989 tiles x 24 hours, uint16 minutes, places in the order of the list without the second entries of Dresden and Munich."""
import json, sys, numpy as np
P = json.load(open(sys.argv[1]))['lists'][0]['places']; seen = {}; Q = []
for p in P:
    k = (round(p['latitude'], 3), round(p['longitude'], 3))
    if k not in seen: seen[k] = 1; Q.append(p)
H = np.fromfile(sys.argv[2], '<u2').reshape(-1, 19989, 24).astype('f4'); assert len(H) == len(Q), (len(H), len(Q))
n = [p['name'] for p in Q]; X = np.array([[p['latitude'] * 111.2, p['longitude'] * 111.2 * .63] for p in Q]); A = H[:, :, 6:22].mean(2); ok = (H[:, :, 6:22] < 1440).all((0, 2)) & (A.min(0) < 240); A = A[:, ok]
near = {n[i]: round(float(A[i].min())) for i in range(len(n))}; print('tiles', ok.sum(), 'smallest time per place (order check):', dict(list(near.items())[:6]))
def anti_kt(X, R):
    k = np.array([(np.hypot(*(X - x).T) <= R).sum() for x in X], float); items = [[i] for i in range(len(X))]; pos = X.copy(); out = []
    while items:
        inv = 1 / k ** 2; D = ((pos[:, None] - pos[None]) ** 2).sum(2) / R ** 2 * np.minimum(inv[:, None], inv[None]); np.fill_diagonal(D, np.inf); a = np.unravel_index(D.argmin(), D.shape); b = inv.argmin()
        if D[a] < inv[b]:
            i, j = sorted(a); mi, mj = len(items[i]), len(items[j]); pos[i] = (pos[i] * mi + pos[j] * mj) / (mi + mj); k[i] += k[j]; items[i] += items[j]; pos = np.delete(pos, j, 0); k = np.delete(k, j); items.pop(j)
        else: out.append(items.pop(b)); pos = np.delete(pos, b, 0); k = np.delete(k, b)
    return out
def kmeans(X, c, seed=0):
    r = np.random.default_rng(seed); best = None
    for _ in range(20):
        C = X[r.choice(len(X), c, False)]
        for _ in range(50): l = ((X[:, None] - C[None]) ** 2).sum(2).argmin(1); C = np.array([X[l == i].mean(0) if (l == i).any() else C[i] for i in range(c)])
        e = ((X - C[l]) ** 2).sum()
        if best is None or e < best[0]: best = (e, l)
    return [list(np.flatnonzero(best[1] == i)) for i in range(c) if (best[1] == i).any()]
def spread(g):
    d = np.concatenate([np.abs(A[x] - A[x].mean(0)).ravel() for x in g if len(x) > 1]); return f'member within 15 min of its bundle {100 * (d <= 15).mean():.0f}%, within 30 {100 * (d <= 30).mean():.0f}%'
def same(g, m): L = np.empty(m, int); [L.__setitem__(x, a) for a, x in enumerate(g)]; return L[:, None] == L[None]
r = np.random.default_rng(1)
def moved(f):
    S = same(f(X), len(X)); c = []
    for _ in range(200): c.append(int((same(f(np.vstack([X, X[r.integers(len(X))] + r.normal(0, 40, 2)])), len(X) + 1)[:-1, :-1] != S).any(1).sum()))
    return f'adding one place moves nobody in {100 * np.mean(np.array(c) == 0):.0f}%, mean {np.mean(c):.1f}'
for R in (60, 80, 100, 130, 160):
    g = anti_kt(X, R); m = kmeans(X, len(g)); print(R, 'km:', len(g), 'bundles, alone', sum(len(x) == 1 for x in g), '|', spread(g), '|', moved(lambda Y: anti_kt(Y, R))); print('     same number by nearest centre (k-means):', spread(m), '|', moved(lambda Y: kmeans(Y, len(g))))
S = np.sort(A, 0); print('lines when sorted into the hours of the time (under 1 h, 1-2 h ...):', np.mean([len(np.unique(c // 60)) for c in A.T]).round(1), '| places farther than the bundle of the farthest: spread of all 49, 10-90%:', np.percentile(A, [10, 90], axis=0).mean(1).round())
d = np.sqrt(((X[:, None] - X[None]) ** 2).sum(2)); t = np.abs(A[:, None, ::40] - A[None, :, ::40]).mean(2); u = np.triu_indices(len(X), 1); print('order check: distance between two places against difference of their times, correlation', np.corrcoef(d[u], t[u])[0, 1].round(2), '| 5 nearest pairs, minutes apart:', t[u][np.argsort(d[u])[:5]].round())
g = anti_kt(X, 100); L = [len(x) for x in g]; p = r.permutation(len(X)); print('bundles of the same sizes drawn by lot:', spread([list(x) for x in np.split(p, np.cumsum(L)[:-1])]))
