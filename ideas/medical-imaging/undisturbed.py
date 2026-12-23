"""python3 undisturbed.py WHOLE_FOLDER: the longest stretch in one seat, as sleep doctors look at the longest unbroken sleep (idea 5ze). Reads what whole_trip.c wrote for peak_end.py: 2,400 homes drawn by residents, there by 10, 12, 14, 16, 18 or 20 h, several goals."""
import numpy as np, glob, sys, os
goals = sorted({os.path.basename(f).rsplit('.', 1)[0] for f in glob.glob(sys.argv[1] + '/*.0')}, key=int); X = []
for g in goals:
    p = [np.fromfile(f'{sys.argv[1]}/{g}.{i}', '<f4').reshape(6, -1, 10) for i in range(4)]; w = np.full((6, sum(q.shape[1] for q in p), 10), np.nan, 'f4')
    for i in range(4): w[:, i::4] = p[i]
    w[w[..., 0] < 0] = np.nan; X.append(w)
X = np.stack(X); total, vehicles, longest = X[..., 0], X[..., 3], X[..., 7]; ok = np.isfinite(total) & (vehicles > 0); q = lambda v: ' / '.join(f'{x:.0f}' for x in np.quantile(v, [.1, .5, .9])); print(len(goals), 'goals,', ok.sum(), 'trips')
print('hours | trips | vehicles | longest stretch, min | share of the trip, % | at least an hour in one seat')
rng = np.random.default_rng(1)
for a, b in ((1, 2), (2, 3), (3, 4), (4, 6), (6, 9)):
    m = ok & (total >= 60 * a) & (total < 60 * b); t, l = total[m], longest[m]; i, j = rng.integers(0, len(t), (2, 200000)); near = (abs(t[i] - t[j]) <= 10) & (i != j); d = abs(l[i] - l[j])[near]
    print(f'{a}-{b} | {m.sum()} | {q(vehicles[m])} | {q(l)} | {q(100 * l / t)} | {np.mean(l >= 60):.0%} | two trips equally long: stretch differs by {q(d)}')
best = np.nanmin(np.where(ok, total, np.nan), 1, keepdims=True); pick = np.nanargmin(np.where(ok, total, 1e9), 1)[:, None]; base = np.take_along_axis(longest, pick, 1); fine = np.isfinite(best) & (best >= 120)
print('another hour of the same day against the quickest one, trips of 2 h and more')
for more in (0, 15, 30):
    alt = np.where(ok & (total <= best + more), longest, 0).max(1, keepdims=True); gain = (alt - base)[fine]; print(f'at most {more} min longer: stretch longer by {q(gain)} min; by 30 min or more for {np.mean(gain >= 30):.0%}, by 60 or more for {np.mean(gain >= 60):.0%}')
t1, l1, v1 = (np.take_along_axis(x, pick, 1)[fine] for x in (total, longest, vehicles)); print('quickest of the day, 2 h and more:', len(t1), '| longest stretch, share of the trip', q(100 * l1 / t1), '| under an hour in one seat', f'{np.mean(l1 < 60):.0%}')
from scipy.stats import spearmanr
print(f'does the total already say it? order agreement of total and longest stretch {spearmanr(t1, l1)[0]:.2f}, of vehicles and longest share {spearmanr(v1, l1 / t1)[0]:.2f}')
m = np.isfinite(total).sum(1) >= 5; s = np.nanmax(longest, 1)[m] - np.nanmin(longest, 1)[m]; print('same home and goal, longest minus shortest stretch over the six arrival hours, min', q(s))
