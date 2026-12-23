"""python3 bedtime.py W TILE NAME PICTURE.png: until when can one leave the place in the evening and still be quick? For every tile the last hour from 18 on (through the night to 5) in which the trip takes at most half as long again as in the middle of the day (10 to 16), and at least 15 minutes more are allowed.
Monday-Thursday, every 81st tile, tiles up to 5 h away by day."""
from common import *
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt; from matplotlib.colors import BoundaryNorm, ListedColormap; from scipy.spatial import cKDTree
A = tiles(); T = A[::81]; w = np.fromfile(S + '/in/population.bin', '<i4', offset=104).astype(float); live = np.flatnonzero(w); people = np.bincount(cKDTree(T).query(A[live])[1], w[live], len(T)); wf = field('wf'); order = [18, 19, 20, 21, 22, 23, 0, 1, 2, 3, 4, 5]
def bed(i):
    v = np.minimum(wf[i], 1440).astype(float); day = np.median(v[:, 10:16], 1); ok = v[:, order] <= np.maximum(1.5 * day, day + 15)[:, None]; first_bad = np.where(ok.all(1), 12, np.argmin(ok, 1)); return day, first_bad                      # first hour that is no longer quick, counted from 18
i = int(np.flatnonzero(P == int(sys.argv[2]))[0]); day, b = bed(i); use = (day <= 300) & (people > 0); s = lambda k: ('by 18' if k == 0 else 'all night' if k == 12 else f'{(18 + k) % 24}')
for lo, hi in ((0, 60), (60, 120), (120, 180), (180, 300)):
    q = use & (day > lo) & (day <= hi); print(f'{lo}-{hi} min by day: residents {people[q].sum() / 1e6:.1f} m; no longer quick from (share of residents):', {s(k): f'{people[q & (b == k)].sum() / people[q].sum():.0%}' for k in range(13) if (q & (b == k)).any()})
r = []
for j in np.unique(P[:49], return_index=True)[1]:
    d, k = bed(j); q = (d <= 120) & (people > 0); o = np.argsort(k[q]); c = np.cumsum(people[q][o]); r.append((k[q][o][np.searchsorted(c, c[-1] / 2)], j))
print('47 places, middle resident up to 2 h away, first slow hour: ', {s(k): sum(a == k for a, _ in r) for k in range(13) if sum(a == k for a, _ in r)})
cols = plt.get_cmap('inferno')(np.linspace(.12, .95, 9)); cmap = ListedColormap(cols); f, ax = plt.subplots(figsize=(7.6, 9), layout='constrained'); far = ~((day <= 300)); ax.scatter(T[far, 1], T[far, 0], c='#e4e6ea', s=7, marker='h', linewidths=0); c = ax.scatter(T[~far, 1], T[~far, 0], c=np.minimum(b[~far], 8), s=8, marker='h', linewidths=0, cmap=cmap, norm=BoundaryNorm(np.arange(-.5, 9), 9))
ax.plot(A[int(sys.argv[2]), 1], A[int(sys.argv[2]), 0], 'o', ms=9, mfc='white', mec='black', mew=1.6); ax.set_aspect('equal'); ax.axis('off'); ax.set_title(f'How late can you leave {sys.argv[3]}\nand still be there about as quickly as by day?', loc='left', fontsize=13)
k = f.colorbar(c, ax=ax, orientation='horizontal', shrink=.85, ticks=range(9)); k.ax.set_xticklabels(['before\n18', '19', '20', '21', '22', '23', '24', '1', '2 or\nlater']); k.set_label('until this hour (Monday to Thursday); pale: over 5 hours away by day'); f.savefig(sys.argv[4], dpi=85)
