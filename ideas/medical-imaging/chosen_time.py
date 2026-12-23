"""python3 chosen_time.py W LAT,LON PICTURE.png: the three areas of stroke imaging as a map (idea 7): within a limit whenever you leave, only at a well-chosen time, never.
Hours 6 to 20 from sample.c (every 81st tile of Germany, mean of 12 moments per hour). "whenever" = in at least 12 of the 14 hours, "chosen" = in at least one."""
import numpy as np, sys, matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
from common import *; from matplotlib.colors import ListedColormap
H = field('wf')[:, :, 6:20]; xy = tiles()[::81]; people = np.fromfile(S + '/in/population.bin', '<i4', offset=104)[::81].astype(float); at = np.array([float(x) for x in sys.argv[2].split(',')])
place = np.argmin(np.hypot(*(tiles()[P] - [at[0] * 110.6, at[1] * 111.3 * np.cos(np.radians(51))]).T)); print('place', place, 'residents in the sample', int(people.sum()))
off = np.hypot(*(tiles()[P[place]] - [at[0] * 110.6, at[1] * 111.3 * np.cos(np.radians(51))])); print(f'place {place}, {off:.1f} km from the coordinates')
if off > 3: sys.exit('none of the places is there')
print('share of tiles by limit, all places: whenever / chosen time only / never; hours within the limit where the time matters (middle)')
for limit in (60, 90, 120, 180, 240):
    k = (H <= limit).sum(2); w, n = k >= 12, k == 0; c = ~w & ~n; per = c.mean(1)
    r = lambda m: (m * people).sum(1).mean() / people.sum()
    print(f'  {limit:3d} min: residents {r(w):.1%} / {r(c):.1%} / {r(n):.1%}; tiles {w.mean():.1%} / {c.mean():.1%} / {n.mean():.1%}; per place from {np.quantile(per, .1):.1%} to {np.quantile(per, .9):.1%}; middle {np.median(k[c]):.0f} of 14 hours; chosen : whenever = {c.sum() / w.sum():.2f}; '
          f'the usual mean within the limit but some hours not: {((H.mean(2) <= limit) & c).sum() / c.sum():.0%} of them')
h = H[place]; f, axes = plt.subplots(1, 2, figsize=(12, 7.4), facecolor='white'); names = ['whenever you leave', 'at a well-chosen time', 'never']
for ax, limit in zip(axes, (120, 180)):
    k = (h <= limit).sum(1); v = np.where(k >= 12, 0, np.where(k > 0, 1, 2)); ax.scatter(xy[:, 1], xy[:, 0], c=v, cmap=ListedColormap(['#1b7837', '#fdae61', '#e6e6e6']), vmin=0, vmax=2, s=7, marker='h', linewidths=0)
    ax.set_aspect('equal'); ax.axis('off'); ax.set_title(f'Within {limit // 60} hours', fontsize=13)
    print(f'picture, {limit} min:', ', '.join(f'{name} {np.mean(v == i):.1%}' for i, name in enumerate(names)), '; residents:', ', '.join(f'{people[v == i].sum() / people.sum():.1%}' for i in range(3)))
f.legend(handles=[plt.Line2D([], [], marker='h', ls='', ms=11, color=c, label=n) for c, n in zip(['#1b7837', '#fdae61', '#e6e6e6'], names)], loc='lower center', ncol=3, frameon=False, fontsize=12); f.savefig(sys.argv[3], dpi=110, bbox_inches='tight')
