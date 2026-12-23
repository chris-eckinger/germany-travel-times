# The place was chosen, then somebody cannot come (or joins). How wrong is it?   python3 who_comes.py <numbers of prepare.py>
import numpy as np, sys; P = sys.argv[1]
T = np.fromfile(P + '/times.f32', np.float32).reshape(23, -1)[:18]; la, lo = np.load(P + '/lat.npy'), np.load(P + '/lon.npy'); names = open(P + '/order').read().split()[:18]
r = np.random.default_rng(11); km = lambda a, b: np.hypot((la[a] - la[b]) * 111.2, (lo[a] - lo[b]) * 70)
def fair(X): x = np.sort(X, 0); n = len(x); s = x.sum(0); g = 2 * (np.arange(1, n + 1)[:, None] * x).sum(0) / (n * np.maximum(s, 1e-6)) - (n + 1) / n; return s / n * (1 + g)
rules = {'average': lambda X: X.mean(0), 'short and fair': fair, 'longest trip': lambda X: X.max(0)}
for n in (3, 4, 5, 6, 8):
    seen = {k: [] for k in rules}; worst = {k: [] for k in rules}
    for _ in range(60):
        g = r.choice(18, n, False); X = T[g]
        for k, f in rules.items():
            here = f(X).argmin(); row = []
            for out in range(n): R = np.delete(X, out, 0); v = f(R); b = v.argmin(); row.append((v[here] - v[b], km(here, b), R[:, here].mean() - R[:, b].mean()))
            row = np.array(row); seen[k] += list(row); worst[k].append((row[:, 0].max(), (row[:, 0] > 15).sum(), row[:, 0].argmax() == X[:, here].argmax(), row[X[:, here].argmax(), 0]))
    for k in rules: a, w = np.array(seen[k]), np.array(worst[k]); print(f'{n} people, {k:14s}: one cannot come: kept place costs {np.median(a[:,0]):3.0f} min (middle), over 15 min in {100*np.mean(a[:,0]>15):3.0f}%, over 30 in {100*np.mean(a[:,0]>30):3.0f}%; best place moves {np.median(a[:,1]):3.0f} km | groups with exactly one such person (>15 min) {100*np.mean(w[:,1]==1):3.0f}%, with none {100*np.mean(w[:,1]==0):3.0f}% | where it matters, it matters most for the one with the longest trip in {100*np.mean(w[w[:,1]>0,2]):3.0f}%')
for g in (('Hamburg', 'Koeln', 'Muenchen'), ('Hamburg', 'Berlin', 'Koeln', 'Muenchen')):
    X = T[[names.index(n) for n in g]]; f = rules['short and fair']; h = f(X).argmin(); print(g, 'at %.2f %.2f' % (la[h], lo[h]), X[:, h].round())
    for o in range(len(g)): R = np.delete(X, o, 0); b = f(R).argmin(); print('   without', g[o], 'at %.2f %.2f' % (la[b], lo[b]), R[:, b].round(), 'instead of', R[:, h].round(), 'value %.0f instead of %.0f' % (f(R)[b], f(R)[h]))
