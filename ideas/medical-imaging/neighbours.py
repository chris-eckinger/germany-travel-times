# Motion correction: the picture of a place, moved to a neighbour 1, 3 or 10 km away by one shift (known from 8 control tiles by opposite searches)
from common import *
F = field('nb') @ WEIGHTS['overall']; F = F.reshape(20, 4, -1); rng = np.random.default_rng(0)
for j, km in ((1, 1), (2, 3), (3, 10)):
    a, b = F[:, 0], F[:, j]; same = lambda e: (step(np.clip(e, 0, 1440)) == step(b)).mean(1); c = rng.integers(a.shape[1], size=8); s = np.median((b - a)[:, c], 1)[:, None]; best = np.median(b - a, 1)[:, None]
    p = lambda x: f'{100 * np.median(x):.0f}% (worst {100 * x.min():.0f})'; print(f'{km} km: old picture as it is {p(same(a))}, with the shift of 8 control tiles {p(same(a + s))}, with the best possible shift {p(same(a + best))}; error left, middle {np.median(abs(a + s - b)):.1f} min, 99% {np.quantile(abs(a + s - b), .99):.0f}; middle shift {np.median(abs(best)):.0f} min')
print('shift taken from the surroundings of the new place alone, which the search by region has first (tiles up to LIMIT min away, median over those beyond half of it):')
for j, km in ((1, 1), (2, 3), (3, 10)):
    a, b = F[:, 0], F[:, j]; same = lambda e: (step(np.clip(e, 0, 1440)) == step(b)).mean(1)
    for limit in (90, 150, 240):
        s = np.array([np.median((y - x)[k]) if (k := (y < limit) & (y > limit / 2)).sum() >= 3 else np.median((y - x)[np.argsort(y)[:20]]) for x, y in zip(a, b)])[:, None]; e = np.where(b < limit, b, a + s)
        d = np.abs(e - b); q = same(e); print(f'  {km} km, up to {limit} min: {100 * np.median(q):.0f}% (mean {100 * q.mean():.0f}, worst {100 * q.min():.0f}), error middle {np.median(d):.1f} min, 99% {np.quantile(d, .99):.0f}, largest {d.max():.0f}; share of tiles in the surroundings {100 * (b < limit).mean():.1f}%')
