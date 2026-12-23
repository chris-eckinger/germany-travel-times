# near_one_child.png: python3 near_one_child_picture.py <folder with list.f32 of prepare.py> ../../docs/lists.json near_one_child.png
import numpy as np, sys, json, matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as p
c = [q['name'] for q in json.load(open(sys.argv[2]))['lists'][0]['places']]; X = np.memmap(sys.argv[1] + '/list.f32', np.float32, 'r').reshape(len(c), -1); C = ['Hamburg', 'Köln', 'Stuttgart']; t = np.array([X[c.index(q)] for q in C]); s = np.sort(t, 0); m = t.mean(0)
rows = [('In the middle: Frankfurt', '"Short and fair"', (m + (s[2] - s[0]) * 2 / 9).argmin())] + [(f'Near the child in {C[k]}', 'that child counted 3 times', (m * 3 + 2 * t[k]).argmin()) for k in (1, 2, 0)]
INK, SOFT, HUE = '#0b0b0b', '#52514e', ['#2a78d6', '#eb6834', '#1baf7a']; clock = lambda v: f'{int(round(v))//60} h {int(round(v))%60:02d}'
g, f = p.subplots(figsize=(9.2, 5.6), dpi=150); g.patch.set_facecolor('#fcfcfb'); f.set_facecolor('#fcfcfb')
for r, (a, b, i) in enumerate(rows):
    y = len(rows) - r; f.plot([t[:, i].min(), t[:, i].max()], [y, y], c='#c3c2b7', lw=2, zorder=1); f.text(-25, y + .1, a, ha='right', va='center', fontsize=12, color=INK, weight='bold' if r == 1 else 'normal'); f.text(-25, y - .17, b, ha='right', va='center', fontsize=10, color=SOFT)
    f.text(415, y, clock(m[i]), va='center', fontsize=12, color=INK, weight='bold' if r == 1 else 'normal'); print(a, i, t[:, i].round(), m[i])
    for k in range(3): f.plot(t[k, i], y, 'o', ms=12, c=HUE[k], mec='#fcfcfb', mew=2, zorder=3); f.text(t[k, i], y + .22, C[k], ha={(0, 1): 'right', (0, 2): 'left'}.get((r, k), 'center'), va='bottom', fontsize=10.5, color=INK)
f.text(415, len(rows) + .62, 'average', fontsize=10.5, color=SOFT); f.set_xlim(-15, 480); f.set_ylim(.5, len(rows) + .8); f.set_yticks([]); f.set_xticks(range(0, 361, 60), [f'{h} h' for h in range(7)], color=SOFT, fontsize=11); f.grid(axis='x', color='#e6e5e0', lw=1); f.set_axisbelow(True); f.tick_params(length=0); [q.set_visible(False) for q in f.spines.values()]
g.text(.03, .94, 'In the middle, no child is close by', fontsize=17, weight='bold', color=INK); g.text(.03, .895, 'Parents move, their children live in Hamburg, Köln and Stuttgart. Time to each child (waiting included, Mon-Thu)', fontsize=10.5, color=SOFT); g.subplots_adjust(left=.31, right=.98, top=.87, bottom=.07); g.savefig(sys.argv[3], facecolor=g.get_facecolor())
