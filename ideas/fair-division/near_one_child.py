# Parents move, three children live in three places: near one of them, or in the middle?   python3 near_one_child.py <folder with homes.npy, jobs.npy, m.0 ... from workplaces.c>
# Children: three of the 1,200 points drawn by residents. New homes: the 60,000 drawn ones. Minutes one way, Mon-Thu, waiting included.
import numpy as np, glob, sys
F = sys.argv[1]; J = np.load(F + '/jobs.npy'); n = len(glob.glob(F + '/m.*')); T = np.empty((len(J), 60000), np.float32)
for p in range(n): T[p::n] = np.fromfile(f'{F}/m.{p}', np.float32).reshape(-1, 60000)
r = np.random.default_rng(44); km = np.hypot((J[:, None, 0] - J[None, :, 0]) * 111.2, (J[:, None, 1] - J[None, :, 1]) * 70); q = np.median
def families(kind, number=1500):
    out = []
    while len(out) < number:
        c = r.integers(len(J), size=3); d = km[c][:, c][[0, 0, 1], [1, 2, 2]]
        if d.min() < 20 or not (d.max() < 150 if kind == 'within 150 km' else d.max() > 250 if kind == 'over 250 km' else 150 <= d.max() <= 250): continue
        t = T[c]; m = t.mean(0); s = np.sort(t, 0); fair = m + (s[2] - s[0]) * 2 / 9                         # average x (1 + Gini) for three
        picks = [m.argmin(), fair.argmin(), s[2].argmin()]; near = [np.flatnonzero(t[k] <= 30) for k in range(3)]
        if min(map(len, near)) == 0: continue
        by = [w[m[w].argmin()] for w in near]; by.sort(key=lambda i: m[i]); k = int(t[:, by[0]].argmin()); heavy = [(t * np.where(np.arange(3) == k, g, 1)[:, None]).sum(0).argmin() for g in (2, 3, 5)]   # that child counts 2, 3, 5 times
        out.append([[m[i], s[0, i], s[2, i]] for i in picks + by + heavy])      # by: the best home within 30 minutes of a child, for each child, best first
    return np.array(out)
for kind in ('within 150 km', '150 to 250 km', 'over 250 km'):
    a = families(kind); print(f'three children, {kind}, {len(a)} families: average / nearest child / farthest child; a child within 30 minutes')
    for i, name in enumerate(('best average', '"Short and fair"', 'shortest longest trip', 'near the best child', 'near the second child', 'near the third child', 'best child counts 2x', 'best child counts 3x', 'best child counts 5x')): print(f'   {name:22} {q(a[:,i,0]):4.0f} / {q(a[:,i,1]):3.0f} / {q(a[:,i,2]):3.0f}   {(a[:,i,1]<=30).mean():4.0%}')
    x = a[:, 3, 0] - a[:, 0, 0]; print(f'   near a child costs on average {q(x):.0f} min (9 in 10 families at most {np.percentile(x,90):.0f}), against "Short and fair" {q(a[:,3,0]-a[:,1,0]):+.0f}; the right child instead of the third {q(a[:,5,0]-a[:,3,0]):.0f} min, nine in ten at least {np.percentile(a[:,5,0]-a[:,3,0],10):.0f}')
