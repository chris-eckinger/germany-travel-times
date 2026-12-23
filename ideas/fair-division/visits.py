# Visiting each other in turn, against meeting at the best place between. python3 visits.py <numbers of prepare.py>
import numpy as np, sys, itertools; P = sys.argv[1]
T = np.fromfile(P + '/times.f32', np.float32).reshape(23, -1)[:18]; st = np.fromfile(P + '/stations.i32', np.int32)[:18]; r = np.random.default_rng(3)
H = T[:, st].copy(); np.fill_diagonal(H, 0)   # H[i, j]: minutes of person i to the city of person j; the host does not travel
print('people | best place: average, longest | "short and fair": average, longest | best single host: average, longest | everyone hosts once: average per meeting, person with most, person with least | share of groups where the best host is within 5 min of the best place')
for n in (2, 3, 4, 6):
    G = list(itertools.combinations(range(18), n)); G = [G[i] for i in r.permutation(len(G))[:150]]; R = []
    for g in G:
        x = T[list(g)]; m = x.mean(0); s = np.sort(x, 0); sf = m * (1 + ((2 * np.arange(n) - n + 1) @ s) / (n * s.sum(0)))
        k, f = m.argmin(), sf.argmin(); h = H[np.ix_(g, g)]; b = h.mean(0).argmin(); each = h.mean(1)
        R.append((m[k], x[:, k].max(), m[f], x[:, f].max(), h[:, b].mean(), h[:, b].max(), each.mean(), each.max(), each.min(), h[:, b].mean() <= m[k] + 5))
    a = np.mean(R, 0); print(n, len(G), '| %.0f %.0f | %.0f %.0f | %.0f %.0f | %.0f %.0f %.0f | %.2f' % tuple(a))
