# The picture: python3 cup_picture.py <npz of cup_final.py> cup_final.png
import numpy as np, sys, matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as p
from matplotlib.colors import ListedColormap, BoundaryNorm
z = np.load(sys.argv[1]); X = (z['LO'] * .63 * 45).astype(int); Y = (z['LA'] * 45).astype(int); x0, y1 = X.min(), Y.max(); X -= x0; Y = y1 - Y
G = np.full((Y.max() + 1, X.max() + 1), np.nan); o = np.argsort(-z['m']); G[Y[o], X[o]] = z['m'][o] / 60
steps = [3, 4, 5, 6, 7, 99]; cm = ListedColormap(['#0d366b', '#2a78d6', '#86b6ef', '#cde2fb', '#ecebe6']); f, (a, b) = p.subplots(1, 2, figsize=(12.4, 7.2), dpi=110, gridspec_kw=dict(width_ratios=[1, 1.02])); f.patch.set_facecolor('#fcfcfb'); ink, soft = '#0b0b0b', '#52514e'
a.imshow(G, cmap=cm, norm=BoundaryNorm(steps, 5), interpolation='nearest'); a.axis('off'); t = lambda v: f'{int(round(v))//60} h {int(round(v))%60:02d}'
for n, v, (la, lo) in zip(z['names'], z['at'], z['pos']):
    if n in ('Gelsenkirchen', 'Nürnberg'): continue
    u, w = lo * .63 * 45 - x0, y1 - la * 45; a.plot(u, w, 'o', ms=13, c='white', mec='none'); a.plot(u, w, 'o', ms=9.5, c=cm(np.searchsorted(steps, v / 60, side='right') - 1), mec='#eb6834' if n == 'Berlin' else ink, mew=2); a.annotate(n, (u, w), (0, 11), textcoords='offset points', ha='center', fontsize=10.5, color=ink, weight='bold' if n == 'Berlin' else 'normal', bbox=dict(boxstyle='round,pad=.15', fc='white', ec='none', alpha=.82))
a.legend([p.Line2D([], [], marker='s', ls='', ms=11, c=cm(i)) for i in range(5)], ['under 4 h', '4 to 5 h', '5 to 6 h', '6 to 7 h', 'over 7 h'], loc='upper center', bbox_to_anchor=(.5, .02), ncol=5, frameon=False, fontsize=10, handletextpad=.1, columnspacing=.9)
b.set_facecolor('#fcfcfb')
q = np.argsort(z['at'])[::-1]
for k, i in enumerate(q):
    B = z['names'][i] == 'Berlin'; b.barh(k, z['at'][i] / 60, .62, color='#eb6834' if B else '#2a78d6'); b.text(z['at'][i] / 60 + .06, k, t(z['at'][i]), va='center', fontsize=11.5, color=ink, weight='bold' if B else 'normal')
b.set_yticks(range(len(q)), z['names'][q], fontsize=12, color=ink); b.set_xlim(0, 5.7); b.set_xticks([]); b.tick_params(length=0); [s.set_visible(False) for s in b.spines.values()]; b.set_title('Average trip to the final, both sides', loc='left', fontsize=12.5, color=soft)
f.text(.03, .945, 'What if the cup final were not in Berlin?', fontsize=20, weight='bold', color=ink); f.text(.03, .905, 'The 42 finals of the German men\'s cup from 1985 to 2026: average time by train and bus from the main stations of the two home cities', fontsize=11.5, color=soft)
f.text(.03, .015, "One Saturday of today's timetable, waiting included, trips between 6 in the morning and 8 in the evening. City centres, not stadiums.\nThe filling of a ring is the colour of the main station itself, the same value as in the bars; a few kilometres further out the trip is already 15 to 30 minutes longer.", fontsize=9.5, color=soft); f.subplots_adjust(.02, .1, .98, .85, wspace=.2); f.savefig(sys.argv[2], facecolor=f.get_facecolor())
