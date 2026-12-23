"""python3 growth_chart.py W FOLDER PICTURE.png TILE=NAME ...: how many of Germany's residents are reached after so many minutes, from single places, against bands made from all residents' homes, like a growth chart for children.
Bands: rank_sample's 256 well-spread destinations at every 81st tile (FOLDER/map.0..3). Curves of the places: the full map from the place (wf), every 81st tile, residents counted at the nearest one. "Overall", Monday-Thursday."""
from common import *
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
from scipy.spatial import cKDTree
A = tiles(); T = A[::81]; n = len(T); w = np.fromfile(S + '/in/population.bin', '<i4', offset=104).astype(float); live = np.flatnonzero(w); people = np.bincount(cKDTree(T).query(A[live])[1], w[live], n); W24 = WEIGHTS['overall']
x = np.arange(0, 721, 5); reach = np.zeros((n, len(x)))
for i in range(4):
    for v in np.memmap(f'{sys.argv[2]}/map.{i}', '<u2').reshape(-1, n, 24): reach += (np.minimum(v, 1440) @ W24)[:, None] <= x
reach *= 100 / 256; o = np.argsort(reach, 0); use = people > 0
def band(p): return np.array([np.interp(p, 100 * np.cumsum(people[o[:, j]]) / people.sum(), reach[o[:, j], j]) for j in range(len(x))])
B = {p: band(p) for p in (3, 10, 25, 50, 75, 90, 97)}; half = np.array([np.interp(50, r, x) for r in reach]); wf = field('wf')
f, ax = plt.subplots(figsize=(8.6, 6.3), layout='constrained')
for a, b, c in ((3, 97, '#edf1f5'), (10, 90, '#dbe3ea'), (25, 75, '#c4d0db')): ax.fill_between(x / 60, B[a], B[b], color=c, lw=0)
ax.plot(x / 60, B[50], color='#7b8a99', lw=1.6); ax.annotate('middle of\nall homes', (x[60] / 60, B[50][60]), (5.35, 22), color='#56636f', fontsize=9, arrowprops=dict(arrowstyle='-', color='#7b8a99'))
for c, arg in zip(('#c2410c', '#1d4ed8', '#047857', '#7c3aed'), sys.argv[4:]):
    t, name = arg.split('='); v = np.minimum(wf[int(np.flatnonzero(P == int(t))[0])], 1440).astype(float) @ W24; y = np.array([100 * people[v <= m].sum() / people.sum() for m in x]); h = np.interp(50, y, x); rank = 100 * people[half > h].sum() / people.sum()
    ax.plot(x / 60, y, color=c, lw=2.2, label=f'{name}: half of Germany after {int(h // 60)} h {int(h % 60):02d}'); print(f'{name}: half after {h:.0f} min, sooner than for {rank:.0f} of 100 residents; within 2, 3, 4, 6 h:', [round(float(np.interp(m, x, y)), 1) for m in (120, 180, 240, 360)])
q = np.argsort(half); print('half of Germany after, for 10, 50, 90 of 100 residents:', [round(float(np.interp(p, 100 * np.cumsum(people[q]) / people.sum(), half[q]))) for p in (10, 50, 90)])
ax.set(xlim=(0, 12), ylim=(0, 100), xlabel='travel time, hours', ylabel='of 100 residents of Germany reached'); ax.set_xticks(range(0, 13, 2)); ax.spines[['top', 'right']].set_visible(False); f.legend(frameon=False, loc='outside lower center', ncols=2, title='shaded: the middle 50, 80 and 94 of 100 homes'); ax.set_title('How quickly does the country open up from here?', loc='left', fontsize=13); f.savefig(sys.argv[3], dpi=100)
