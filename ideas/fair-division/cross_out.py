# Everybody crosses out one place, the last one left wins: python3 cross_out.py <folder of prepare.py>
import numpy as np, sys
P = sys.argv[1]; N = open(P + '/order').read().split(); la, lo = np.load(P + '/lat.npy'), np.load(P + '/lon.npy'); T = np.fromfile(P + '/times.f32', np.float32).reshape(len(N), -1)
w = np.fromfile(P + '/residents.u32', np.uint32); ok = np.flatnonzero(w >= 1000); la, lo, T = la[ok], lo[ok], T[:, ok]; r = np.random.default_rng(55)
def areas(x, count):  # the best averages, at least 50 km apart
    m = x.mean(0).copy(); out = []
    for _ in range(count): i = m.argmin(); out.append(i); m[np.hypot((la - la[i]) * 111.2, (lo - lo[i]) * 70) < 50] = 1e9
    return np.array(out)
def cross(a, order):  # each in turn crosses out the place with the longest own trip
    left = list(range(a.shape[1]))
    for p in order: left.remove(max(left, key=lambda j: a[p, j]))
    return left[0]
print('extra average minutes against the best average | longest trip against the one there | hit by own worst place of the list | result depends on the order')
for k in (3, 4, 5, 6):
    R = {q: [] for q in ('best average', 'cross out', 'each names the own nearest, most votes', 'longest traveller chooses', 'shortest longest trip of the list', 'by lot', 'points 10, 5, 3', 'points 10, 5, 3 and minus 5')}; dep = 0
    for _ in range(400):
        x = T[r.choice(18, k, False)]; a = x[:, areas(x, k + 1)]; o = r.permutation(k); c = cross(a, o); dep += len({cross(a, r.permutation(k)) for _ in range(12)}) > 1
        rank = a.argsort(1).argsort(1); pts = np.where(rank == 0, 10, np.where(rank == 1, 5, np.where(rank == 2, 3, 0))).sum(0); minus = pts - 5 * (rank == k).sum(0)
        votes = np.bincount(a.argmin(1), minlength=k + 1)
        pick = [0, c, int(votes.argmax()), int(a[a[:, 0].argmax()].argmin()), int(a.max(0).argmin()), int(r.integers(k + 1)), int(pts.argmax()), int(minus.argmax())]
        for q, j in zip(R, pick): R[q].append((a[:, j].mean() - a[:, 0].mean(), a[:, j].max() - a[:, 0].max(), (a.argmax(1) == j).any(), a[:, j].mean() * (1 + ((2 * np.arange(k) - k + 1) @ np.sort(a[:, j])) / (k * a[:, j].sum()))))
    print(k, 'people,', k + 1, f'places; order matters in {100*dep/400:.0f}%')
    for q, v in R.items(): v = np.array(v); print(f'   {q:42s} {v[:,0].mean():+5.0f} | {v[:,1].mean():+5.0f} | {100*v[:,2].mean():3.0f}% | short and fair {v[:,3].mean():.0f}')
