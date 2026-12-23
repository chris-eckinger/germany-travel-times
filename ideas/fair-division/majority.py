# When half of a group lives in one place, does the best average always lie there?   python3 majority.py <numbers of prepare.py>
import numpy as np, sys, itertools; P = sys.argv[1]
T = np.fromfile(P + '/times.f32', np.float32).reshape(23, -1)[:18]; la, lo = np.load(P + '/lat.npy'), np.load(P + '/lon.npy'); names = open(P + '/order').read().split()[:18]; home = T.argmin(1)
print('minutes from each city to its own tile: %.0f to %.0f' % (T[range(18), home].min(), T[range(18), home].max()))
km = lambda a, b: np.hypot((la[a] - la[b]) * 111.2, (lo[a] - lo[b]) * 70)
r = np.random.default_rng(6)
def rules(X, w):       # weighted average, the project's "Short and fair" with weights, longest trip (each person counts, so weights only repeat people)
    x = np.repeat(X, w, 0); n = len(x); m = x.mean(0); s = np.sort(x, 0); gini = (2 * (np.arange(1, n + 1)[:, None] * s).sum(0) / (n * np.maximum(s.sum(0), 1e-6)) - (n + 1) / n); return m, m * (1 + gini), x.max(0)
for w in ((2, 1), (3, 1), (4, 1), (3, 2), (1, 1, 1), (2, 1, 1), (3, 1, 1), (2, 2, 1), (3, 1, 1, 1), (2, 1, 1, 1), (1, 1, 1, 1)):
    rows = []; seen = set()
    for _ in range(300):
        g = r.choice(18, len(w), False)
        if tuple(g) in seen: continue
        seen.add(tuple(g)); X = T[g]; m, f, t = rules(X, w); a = home[g[0]]; e = rules(X, (1,) * len(w))[0]; row = []
        for v in (m, f, t, e): i = v.argmin(); row += [km(i, a) < 5, X[1:, i].max(), X[0, i], m[i] - m.min()]
        rows.append(row)
        if len(rows) == 120: break
    x = np.array(rows, float); share = w[0] / sum(w)
    print(f'{w}, {len(x)} groups, largest place has {100*share:.0f}%')
    for k, label in enumerate(('best average', 'short and fair', 'shortest longest trip', 'average, every PLACE counts once')): q = x[:, 4 * k:4 * k + 4]; print(f'   {label:33s} within 5 km of the largest place {100*q[:,0].mean():3.0f}% | longest trip of the others {np.median(q[:,1]):4.0f} min, trip of the largest place {np.median(q[:,2]):4.0f}, average {np.median(q[:,3]):+4.0f}')
g = [names.index(n) for n in ('Berlin', 'Koeln', 'Muenchen')]; X = T[g]
for w in ((1, 1, 1), (2, 1, 1), (3, 1, 1)):
    for v, label in zip(rules(X, w)[:2], ('best average', 'short and fair')): i = v.argmin(); print('Berlin, Koeln, Muenchen', w, label, 'at %.3f %.3f' % (la[i], lo[i]), 'nearest city', names[int(np.argmin([km(i, h) for h in home]))], X[:, i].round())
d = np.array([min(T[[i, j]][:, home[i]].mean(), T[[i, j]][:, home[j]].mean()) - T[[i, j]].mean(0).min() for i, j in itertools.combinations(range(18), 2)])
print('two people, all %d pairs: staying at the better of the two homes costs %.0f min (middle), at most 5 min in %.0f%%, most %.0f' % (len(d), np.median(d), 100 * np.mean(d <= 5), d.max()))
for lead in ((2, 1, 1), (3, 1, 1, 1)):
    c = []
    for _ in range(120): g = r.choice(18, len(lead), False); m = rules(T[g], lead)[0]; c.append(m[home[g[0]]] - m.min())
    print(lead, 'the largest place itself costs at most 5 min more on average in %.0f%%, at most 10 in %.0f%%, most %.0f' % (100 * np.mean(np.array(c) <= 5), 100 * np.mean(np.array(c) <= 10), max(c)))
