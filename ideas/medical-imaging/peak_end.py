"""python3 peak_end.py FOLDER: does a map of what one remembers (worst moment and end) look different from a map of time? From whole_trip.c: 2,400 home tiles drawn by residents, FOLDER/TARGET.0 to .3, there by 10, 12, 14, 16, 18, 20 h."""
import sys, glob, numpy as np
from scipy.stats import spearmanr
F = sys.argv[1]; names = sorted({f.split('/')[-1].split('.')[0] for f in glob.glob(F + '/*.3')}); X = np.empty((len(names), 6, 2400, 10), 'f4')
for n, t in enumerate(names):
    for i in range(4): X[n][:, i::4] = np.fromfile(f'{F}/{t}.{i}', 'f4').reshape(6, -1, 10)
ok = X[..., 0] > 0; x = X[ok]; T = x[:, 0]; br = np.maximum(T - x[:, 1] - x[:, 2] - x[:, 4], 0); print(len(names), 'places;', len(x), 'trips;', f'{ok.mean():.0%} exist')
print('hours | trips | vehicles | breaks together | longest break | last break | longest ride, share of the trip   (each: tenth, middle, nine tenths)')
q = lambda v: ' / '.join(f'{k:.0f}' for k in np.quantile(v, [.1, .5, .9]))
for a, b in ((1, 2), (2, 3), (3, 4), (4, 6), (6, 10)):
    m = (T >= 60 * a) & (T < 60 * b); print(f'{a}-{b} | {m.sum()} | {q(x[m, 3])} | {q(br[m])} | {q(x[m, 5])} | {q(x[m, 6])} | {q(100 * x[m, 7] / T[m])}%')
for h in range(6): m = ok[:, h]; y = X[:, h][m]; print('there by', 10 + 2 * h, 'h: middle total', np.median(y[:, 0]).round(), 'longest break', np.median(y[:, 5]).round(), 'over 30 min', f'{(y[:, 5] > 30).mean():.0%}')
full = ok[:, 2:].all(1)                                                                  # tiles with a trip at the last four times (far homes cannot be there by noon)
mean = lambda c: np.where(full, X[:, 2:, :, c].mean(1), np.nan); t, worst, end = mean(0), mean(5), mean(6)
for label, f in (('worst break counted twice', t + worst), ('last break counted twice', t + end), ('both', t + worst + end), ('both, five times', t + 5 * (worst + end))):
    r = [spearmanr(t[n][full[n]], f[n][full[n]])[0] for n in range(len(names))]; rng = np.random.default_rng(1); change = cost = gain = 0; G = 3000
    good = np.flatnonzero(full.all(0))
    for _ in range(G): g = rng.choice(good, 5, replace=False); a, b = t[:, g].mean(1), f[:, g].mean(1); i, j = a.argmin(), b.argmin(); change += i != j; cost += a[j] - a[i]; gain += (worst + end)[i][g].mean() - (worst + end)[j][g].mean()
    print(f'{label}: order of the homes agrees {np.mean(r):.4f}; another best place in {change / G:.0%} of the groups of 5, then {cost / max(change, 1):.0f} min longer, worst and last break together {gain / max(change, 1):.0f} min shorter')
