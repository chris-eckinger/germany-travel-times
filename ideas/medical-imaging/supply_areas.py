"""python3 supply_areas.py W OUT PICTURE.png: which tiles lose time when changing at one main station takes an hour. OUT/base and OUT/<station>.out from sample.c (every 81st tile, one place)."""
import numpy as np, sys, os, glob, matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
from common import *
OUT = sys.argv[2]; read = lambda f: np.fromfile(f, '<u2').reshape(-1, 24)[:, 6:20].astype(float); xy = tiles()[::81]; base = read(OUT + '/base').mean(1); people = np.fromfile(S + '/in/population.bin', '<i4', offset=104)[::81].astype(float)
names = sorted(os.path.basename(f)[:-4] for f in glob.glob(OUT + '/*.out')); loss = np.array([read(f'{OUT}/{n}.out').mean(1) - base for n in names]); order = np.argsort(-(loss * people).sum(1))
for i in order: d = loss[i]; print(f'{names[i]:10s} tiles more than 5 min slower {np.mean(d > 5):.1%}, 15 {np.mean(d > 15):.1%}; residents 5 min {people[d > 5].sum() / people.sum():.1%}; mean loss of the area {d[d > 5].mean() if (d > 5).any() else 0:.0f}; quicker by more than 1 min (should be 0) {np.mean(d < -1):.2%}')
most, second = np.sort(loss, 0)[-1], np.sort(loss, 0)[-2]; own = loss.argmax(0); fed = most > 5
print(f'fed by one of them (more than 5 min) {fed.mean():.1%}; of these by a second one too {np.mean(second[fed] > 5):.1%}; second at least half as strong {np.mean(second[fed] > most[fed] / 2):.1%}')
top = [i for i in order if np.mean(fed & (own == i)) > .005][:8]; colours = ['#4477aa', '#ee6677', '#228833', '#ccbb44', '#66ccee', '#aa3377', '#ee8866', '#44bb99']
f, ax = plt.subplots(figsize=(7, 8), facecolor='white'); ax.scatter(xy[:, 1], xy[:, 0], c='#ececec', s=8, marker='h', linewidths=0)
rest = fed & ~np.isin(own, top); ax.scatter(xy[rest, 1], xy[rest, 0], c='#8c8c8c', s=8, marker='h', linewidths=0); ax.scatter([], [], c='#8c8c8c', s=60, marker='h', label='another of the 16'); print(f'coloured {np.mean(fed & ~rest):.1%}, another {rest.mean():.1%}, none {np.mean(~fed):.1%}')
for c, i in zip(colours, top):
    m = fed & (own == i); a = np.clip(most[m] / 40, .25, 1); rgb = np.array(matplotlib.colors.to_rgb(c)); ax.scatter(xy[m, 1], xy[m, 0], c=np.c_[np.tile(rgb, (m.sum(), 1)), a], s=8, marker='h', linewidths=0); ax.scatter([], [], c=c, s=60, marker='h', label=names[i])
ax.set_aspect('equal'); ax.axis('off'); ax.legend(loc='lower center', ncol=3, frameon=False, bbox_to_anchor=(.5, -.12)); ax.set_title('Which main station feeds which area, from Göttingen\n(paler: less time lost without it; light grey: none of the 16 needed)', fontsize=11); f.savefig(sys.argv[3], dpi=110, bbox_inches='tight')
