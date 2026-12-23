"""python3 rank_map.py W FOLDER PICTURE.png: the ranking from the first 256 destinations in golden order, at every 81st tile, as shares of the residents (like a growth chart). FOLDER/map.0..3 from rank_sample with FOLDER/map_tiles."""
from common import *
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
from scipy.spatial import cKDTree
F = sys.argv[2]; n = len(tiles()[::81]); s = np.zeros(n); half = np.zeros((2, n)); count = 0
for i in range(4):
    v = np.memmap(f'{F}/map.{i}', '<u2').reshape(-1, n, 24)
    for j in range(len(v)): m = np.minimum(v[j], 1440) @ WEIGHTS['overall']; s += m; half[int(4 * j + i >= 128)] += m; count += 1
s /= count; half /= count / 2; A = tiles(); T = A[::81]; w = np.fromfile(sys.argv[1] + '/in/population.bin', '<i4', offset=104).astype(float); live = np.flatnonzero(w); near = cKDTree(T).query(A[live])[1]; people = np.bincount(near, w[live], n)      # each resident counts at the nearest sampled tile
def share(x): o = np.argsort(-x); r = np.empty(n); r[o] = 100 * (np.cumsum(people[o]) - people[o] / 2) / people.sum(); return r
r = share(s); a, b = share(half[0]), share(half[1]); d = np.abs(a - b); use = people > 0
print(f'{count} destinations; shares from the first and the second 128 differ by {np.average(d, weights=people):.1f} points on average by residents, 99 of 100 tiles below {np.quantile(d[use], .99):.1f}')
q = lambda p: np.interp(p, np.sort(r), s[np.argsort(r)]); print('minutes to everybody at 10, 25, 50, 75, 90 of 100 residents:', [round(q(p)) for p in (10, 25, 50, 75, 90)])
f, ax = plt.subplots(figsize=(8, 9.4), layout='constrained'); c = ax.scatter(T[:, 1], T[:, 0], c=r, s=5, marker='h', cmap='viridis', vmin=0, vmax=100, linewidths=0); ax.set_aspect('equal'); ax.axis('off')
ax.set_title(f'Average time to everybody in Germany,\nestimated from {count} searches', loc='left', fontsize=13); k = f.colorbar(c, ax=ax, shrink=.6, ticks=[0, 25, 50, 75, 100]); k.set_label('better placed than … of 100 residents'); f.savefig(sys.argv[3], dpi=90)
