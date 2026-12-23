"""python3 only_the_unusual.py W: which one line does the card of a tile need? As a laboratory marks only the values out of the normal range (idea 5zg).
Home (19,989 tiles) and place (96), four kinds of day, 24 hours. Each trait against the trips of about the same length; pairs weighted by residents. The limits come from 48 of the places and are tried on the other 48."""
import warnings; warnings.filterwarnings('ignore')
from common import *
def day(k, d):
    if k == 0: return field('wf' if d else 'wt')
    parts = [np.fromfile(f'{S}/days/k{k}.d{d}.{i}', '<u2').reshape(-1, 19989, 24) for i in range(3)]; out = np.empty((96, 19989, 24), 'u2')
    for i in range(3): out[i::3] = parts[i]
    return out
w = WEIGHTS['overall']; to, back = [day(k, 0).astype('f4') for k in range(4)], [day(k, 1).astype('f4') for k in range(4)]; res = np.maximum(np.fromfile(S + '/in/population.bin', '<i4', offset=104), 0)[::81].astype(float)
all_to, all_back = to[0] @ w, back[0] @ w; both = (all_to + all_back) / 2; day_hours = to[0][:, :, 7:20]
traits = {'evening: home from the place, 21 and 22 h, longer than on average': back[0][:, :, 21:23].mean(2) - all_back, 'Sunday longer': (to[3] @ w + back[3] @ w) / 2 - both, 'Saturday longer': (to[2] @ w + back[2] @ w) / 2 - both,
          'by day, worst hour against the middle one': day_hours.max(2) - np.median(day_hours, 2), 'by day, best hour against the middle one': np.median(day_hours, 2) - day_hours.min(2), 'one direction longer': abs(all_to - all_back)}
names = list(traits); V = np.stack([traits[n] for n in names]); R = np.broadcast_to(res, both.shape); train = np.arange(96) % 2 == 0; bands = ((15, 30), (30, 60), (60, 120), (120, 240), (240, 480))
def quantile(v, r, a): o = np.argsort(v); c = np.cumsum(r[o]); return v[o][np.searchsorted(c, a * c[-1])]
flags = np.zeros(V.shape, bool); excess = np.zeros(V.shape, 'f4'); usable = np.zeros(both.shape, bool)
print('trait | normal up to (19 of 20 trips of this length are below, at least 10), min: ' + ', '.join(f'{a}-{b}' for a, b in bands)); rows = [[] for _ in names]
for a, b in bands:
    m = (both >= a) & (both < b) & (R > 0); usable |= m; t = m & train[:, None]
    for i in range(len(names)):                                            # under 10 minutes nothing is worth a line
        q = max(quantile(V[i][t], R[t], .95), 10); mid = quantile(V[i][t], R[t], .5); rows[i].append(f'{q:.0f} (middle {mid:.0f})'); flags[i] |= m & (V[i] > q); excess[i][m] = (V[i][m] - mid) / max(q - mid, 1)
for n, r in zip(names, rows): print(n, '|', ', '.join(r))
test = usable & ~train[:, None]; r = R[test]; n = flags[:, test].sum(0); print('pairs home and place, the 48 other places:', test.sum())
print('lines in the card, % of the pairs:', {k: round(100 * r[n == k].sum() / r.sum(), 1) for k in range(5)}, '| all six always shown: 6')
lead = np.where(flags, excess, -1).argmax(0)[test]; print('the one line would be about, % of the cards with a line:', {names[i].split(':')[0].split(' longer')[0] if i not in (3, 4) else names[i]: round(100 * r[(n > 0) & (lead == i)].sum() / r[n > 0].sum()) for i in range(len(names))})
for a, b in bands: k = ((both >= a) & (both < b))[test]; print(f'{a}-{b} min: a line for {100 * r[k & (n > 0)].sum() / r[k].sum():.0f}%')
np.savez(S + '/unusual.npz', flags=flags, excess=excess, V=V, both=both)
