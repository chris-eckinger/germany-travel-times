"""python3 gain_picture.py W LAT,LON PICTURE.png: idea 5d without a limit: what the best hour of the day (6 to 20) gains against the middle hour (half of the hours are quicker, half slower), in minutes and as a share of the trip."""
import numpy as np, sys, matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
from common import *; from matplotlib.colors import ListedColormap, BoundaryNorm
H = field('wf')[:, :, 6:20].astype('f4'); all_xy = tiles(); xy = all_xy[::81]; at = np.array([float(x) for x in sys.argv[2].split(',')])
place = np.argmin(np.hypot(*(all_xy[P] - [at[0] * 110.6, at[1] * 111.3 * np.cos(np.radians(51))]).T)); ok = (H < 1440).all(2)
off = np.hypot(*(all_xy[P[place]] - [at[0] * 110.6, at[1] * 111.3 * np.cos(np.radians(51))])); print(f'place {place}, {off:.1f} km from the coordinates')
if off > 3: sys.exit('none of the places is there')
usual, best = np.median(H, 2), H.min(2); gain, share = usual - best, (usual - best) / np.maximum(usual, 1); rank = lambda v: np.argsort(np.argsort(v))
def report(name, v):   # follows the length of the trip? smooth on the map (nearest other sampled tile alike)?
    from scipy.spatial import cKDTree
    near = cKDTree(xy).query(xy, 2)[1][:, 1]; r = [np.corrcoef(rank(v[p][ok[p]]), rank(usual[p][ok[p]]))[0, 1] for p in range(len(v))]; n = [np.corrcoef(v[p][m], v[p][near][m])[0, 1] for p in range(len(v)) for m in [ok[p] & ok[p][near]]]
    q = np.quantile(v[ok], [.1, .25, .5, .75, .9]); print(f'{name}: 10/25/50/75/90%: {np.round(q, 3)}; rank correlation with the length {np.median(r):.2f}; with the nearest sampled tile {np.median(n) if n else float("nan"):.2f}')
report('minutes gained', gain); report('share gained', share)
for name, hours in (('leaving 6 to 20', slice(0, 14)), ('6 to 16', slice(0, 10)), ('6 to 12', slice(0, 6))):   # is it only the evening, when the last connection is gone?
    h = H[:, :, hours]; g = h.mean(2) - h.min(2); m = np.median(h, 2) - h.min(2); print(f'{name}: middle tile gains {np.median(g[ok]):.0f} min against the mean, {np.median(m[ok]):.0f} against the middle hour; same order of the tiles as the picture: {np.median([np.corrcoef(rank(g[p][ok[p]]), rank(gain[p][ok[p]]))[0, 1] for p in range(len(g))]):.2f}')
best_hour = H.argmin(2) + 6; print('best hour of the tiles, share by hour 6..19:', np.round(np.bincount(best_hour[ok], minlength=20)[6:] / ok.sum(), 2))
f, axes = plt.subplots(1, 2, figsize=(12, 7.4), facecolor='white'); colours = ['#f0f0f0', '#d4e6d0', '#a1d39b', '#5cb271', '#238b45', '#00441b']
for ax, v, edges, unit, title in ((axes[0], gain[place], [0, 10, 20, 30, 45, 60, 1440], 'minutes', 'Minutes a well-chosen time saves'), (axes[1], 100 * share[place], [0, 5, 10, 15, 20, 30, 100], '%', 'Share of the trip it saves')):
    m = ax.scatter(xy[:, 1], xy[:, 0], c=v, cmap=ListedColormap(colours), norm=BoundaryNorm(edges, 6), s=7, marker='h', linewidths=0); ax.set_aspect('equal'); ax.axis('off'); ax.set_title(title, fontsize=13)
    b = f.colorbar(m, ax=ax, orientation='horizontal', shrink=.6, pad=.02, ticks=edges[1:-1], spacing='uniform'); b.set_label(unit); b.outline.set_visible(False)
f.savefig(sys.argv[3], dpi=100, bbox_inches='tight')
