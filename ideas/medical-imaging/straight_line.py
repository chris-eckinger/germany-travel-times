"""python3 straight_line.py W PICTURE.png: a corridor laid out straight, as radiologists do with a winding vessel (curved planar reformation). From Göttingen (place 17 of the 96) along the stations of LINE to Munich."""
import numpy as np, sys, matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
from common import *; from matplotlib.colors import BoundaryNorm
LINE = [('Göttingen', 51.5367, 9.9264), ('Kassel', 51.3127, 9.4470), ('Fulda', 50.5546, 9.6841), ('Würzburg', 49.8017, 9.9358), ('Nürnberg', 49.4456, 11.0825), ('Ingolstadt', 48.7443, 11.4373), ('München', 48.1403, 11.5583)]
v = field('wf')[17] @ WEIGHTS['overall'].astype('f4'); xy = tiles()[::81]; p = np.array([[a * 110.6, b * 111.3 * np.cos(np.radians(51))] for _, a, b in LINE]); length = np.r_[0, np.cumsum(np.hypot(*(p[1:] - p[:-1]).T))]
best, along, side = np.full(len(xy), 1e9), np.zeros(len(xy)), np.zeros(len(xy))
for i in range(len(p) - 1):
    d = p[i + 1] - p[i]; L = np.hypot(*d); r = xy - p[i]; t = np.clip(r @ d / L ** 2, 0, 1); off = np.hypot(*(r - t[:, None] * d).T); m = off < best; best[m] = off[m]; along[m] = length[i] + t[m] * L; side[m] = off[m] * np.sign((d[1] * r[:, 0] - d[0] * r[:, 1])[m])
near = best < 70; print('tiles in the corridor', near.sum())
print('from the line, km -> middle travel time beyond that of the line at the same point')
grid = np.arange(0, length[-1], 10); line = np.array([np.quantile(v[near & (abs(along - g) < 12) & (best < 12)], .1) for g in grid]); extra = v - np.interp(along, grid, line)
for a, b in ((0, 5), (5, 10), (10, 20), (20, 35), (35, 50), (50, 70)): m = near & (best >= a) & (best < b); print(f'  {a}-{b}: left {np.median(extra[m & (side > 0)]):.0f}, right {np.median(extra[m & (side < 0)]):.0f}')
e = [0, 60, 90, 120, 180, 240, 300, 360, 480, 1440]; cm = plt.get_cmap('viridis_r', 9); norm = BoundaryNorm(e, 9)
f, (a, b, c) = plt.subplots(1, 3, figsize=(13, 7.5), facecolor='white', gridspec_kw={'width_ratios': [1.1, .8, .8]})
a.scatter(xy[:, 1], xy[:, 0], c=v, cmap=cm, norm=norm, s=6, marker='h', linewidths=0); a.plot(p[:, 1], p[:, 0], 'w-', lw=3); a.plot(p[:, 1], p[:, 0], 'k-', lw=1.2); a.set_aspect('equal'); a.axis('off'); a.set_title('The map')
m = near; k = b.scatter(side[m], along[m], c=v[m], cmap=cm, norm=norm, s=26, marker='h', linewidths=0); b.axvline(0, c='k', lw=1); b.set_ylim(length[-1] + 8, -8); b.set_xlabel('km beside the line'); b.set_title('The line laid out straight'); b.set_yticks(length, [n for n, _, _ in LINE])
c.scatter(extra[m & (best < 25)], along[m & (best < 25)], c='#bbbbbb', s=8); c.axvline(0, c='k', lw=1); c.set_ylim(length[-1] + 8, -8); c.set_xlim(-60, 240); c.set_yticks(length, [''] * len(LINE)); c.set_xlabel('minutes'); c.set_title('Longer than at the line\n(tiles up to 25 km beside it)')
f.colorbar(k, ax=a, orientation='horizontal', shrink=.7, pad=.02, label='minutes from Göttingen'); f.savefig(sys.argv[2], dpi=90, bbox_inches='tight')
