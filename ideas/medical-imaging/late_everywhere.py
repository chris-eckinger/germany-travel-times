"""python3 late_everywhere.py W: is a region late from everywhere, or only from this place? Lateness (late_for_distance.py) for all places of the sample as starts, split into the region's own part (its mean over all starts) and the rest."""
from common import *
V = field('wf').astype('f4'); V[V >= 1440] = np.nan; V = V @ WEIGHTS['overall'].astype('f4'); T = tiles(); H = T[P]; T = T[::81]; people = np.fromfile(S + '/in/population.bin', '<i4', offset=104)[::81]; ok = (people > 0) & ~np.isnan(V).any(0); V, T, w = V[:, ok], T[ok], people[ok]; L = np.empty_like(V)
for i in range(len(V)):
    km = np.hypot(*(T - H[i]).T); o = np.argsort(km); t = V[i][o]; u = [np.median(t[max(0, k - 300):k + 300]) for k in range(0, len(t), 20)]; L[i] = V[i] - np.interp(km, km[o][::20], u)
L = L[np.unique(P, return_index=True)[1]]; own = L.mean(0); c = [np.corrcoef(L[i], (L.sum(0) - L[i]) / (len(L) - 1))[0, 1] for i in range(len(L))]
print(f'{len(L)} starts, {len(w)} tiles: the region\'s own part explains {np.var(own) / np.var(L - L.mean(1, keepdims=True)):.0%} of the differences; one start against the mean of the others: r {np.median(c):.2f} ({min(c):.2f} to {max(c):.2f})')
town = [own[(w >= a) & (w < b)].mean() for a, b in ((1, 10), (10, 50), (50, 200), (200, 1e9))]; print('mean lateness by residents of the tile (1-9, 10-49, 50-199, 200 and more):', ' '.join(f'{x:+.0f}' for x in town)); print(f'residents who live more than an hour late: {w[own > 60].sum() / w.sum():.1%}; tiles {np.mean(own > 60):.0%}')
