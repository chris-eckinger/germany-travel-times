"""python3 window.py W PICTURE.png NAME=TILE ...: a group's map with today's colours, and with a "window" as at a CT: all colours for the minutes above the best place. "Overall", Monday-Thursday, from every place to the tiles (average), every 81st tile.
Also counts, for 400 random groups of each size, how much land shares the colour of the best place."""
from common import *
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt; from matplotlib.colors import ListedColormap, BoundaryNorm
B = [15, 30, 40, 50, 60, 90, 120, 180, 240, 300, 360, 480, 720, 1080]; N = [5, 10, 15, 20, 30, 45, 60, 90, 120]; M = np.minimum(field('wf'), 1440)[:49].astype('f4') @ WEIGHTS['overall'].astype('f4'); u = np.unique(P[:49], return_index=True)[1]; M = M[u]; rng = np.random.default_rng(1); A = tiles(); T = A[::81]; km2 = 81 * 357000 / len(A)
print('size | same colour as the best: share of the land | within it, minutes behind the best, 9 of 10 below | area within 10 min of the best, km2 | colours in use among tiles up to 60 min behind the best, today / window')
for n in (2, 3, 5, 10, 20, 47):
    r = []
    for _ in range(400 if n < 47 else 1):
        m = M[rng.choice(len(M), n, replace=False)].mean(0); b = m.min(); c = np.searchsorted(B, m, 'right'); same = c == c[m.argmin()]; near = m <= b + 60; r.append((same.mean(), np.quantile(m[same] - b, .9), (m <= b + 10).sum() * km2, len(set(c[near])), len(set(np.searchsorted(N, m[near] - b)))))
    r = np.array(r); print(n, '|', f'{np.median(r[:, 0]):.1%} (9 of 10 groups below {np.quantile(r[:, 0], .9):.0%}) | {np.median(r[:, 1]):.0f} | {np.median(r[:, 2]):.0f} | {np.median(r[:, 3]):.0f} / {np.median(r[:, 4]):.0f}')
names, g = zip(*[(x.split('=')[0], int(x.split('=')[1])) for x in sys.argv[3:]]); at = [int(np.flatnonzero(P == t)[0]) for t in g]; m = np.minimum(field('wf')[at], 1440).astype('f4') @ WEIGHTS['overall'].astype('f4'); m = m.mean(0); b = m.min(); ramp = plt.get_cmap('Spectral_r')
f, ax = plt.subplots(1, 2, figsize=(11.6, 7.6), layout='constrained')
for x, (v, edges, title, ticks) in zip(ax, ((m, [0] + B + [1440], "Today's steps: average time of the group", ['up to 1 h', '2 h', '4 h', '6 h', '12 h']), (m - b, [-1] + N + [2000], f'Window: how much longer than at the best place ({b // 60:.0f} h {b % 60:02.0f})', None))):
    k = len(edges) - 1; o = np.argsort(-v); s = x.scatter(T[o, 1], T[o, 0], c=v[o], s=9, marker='h', linewidths=0, cmap=ListedColormap(ramp(np.linspace(0, 1, k)) if ticks else np.r_[ramp(np.linspace(0, 1, k - 1)), [[.88, .89, .91, 1]]]), norm=BoundaryNorm(edges, k)); x.set_aspect('equal'); x.axis('off'); x.set_title(title, fontsize=11, loc='left')
    q = A[list(g)]; x.plot(q[:, 1], q[:, 0], 'o', ms=8, mfc='white', mec='black', mew=1.6); [x.annotate(a, (p[1], p[0]), (6, 5), textcoords='offset points', fontsize=9, weight='bold') for a, p in zip(names, q)]; h = f.colorbar(s, ax=x, orientation='horizontal', shrink=.8, ticks=edges[1:-1], spacing='uniform'); h.ax.set_xticklabels([f'{e} min' if e < 60 else f'{e // 60}h{e % 60:02d}' if e % 60 else f'{e // 60} h' for e in edges[1:-1]], fontsize=7, rotation=50)
f.savefig(sys.argv[2], dpi=85); print('example:', names, 'best', round(float(b)), 'min')
