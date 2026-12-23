# together.png: python3 together_picture.py <folder with full0.i32> ../../docs/lists.json <numbers with lat.npy, lon.npy> together.png
import sys, json, numpy as np, matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as p
import travel_together_real as t
c = json.load(open(sys.argv[2]))['lists'][0]['places']; at = lambda n: (c[t.names.index(n)]['longitude'], c[t.names.index(n)]['latitude']); f = ['Köln', 'Stuttgart', 'Freiburg']; d = 'Berlin'
alone, on, first, extra = t.join(np.array([t.names.index(q) for q in f]), t.names.index(d), 14 * 60); m = t.names.index('Frankfurt (Main)'); assert extra[m] <= 30; hub = at('Frankfurt (Main)')
la, lo = np.load(sys.argv[3] + '/lat.npy')[::4], np.load(sys.argv[3] + '/lon.npy')[::4]; g, a = p.subplots(figsize=(8, 9.2), dpi=160); g.patch.set_facecolor('#fcfcfb'); a.scatter(lo, la, s=.35, c='#e3e2de', lw=0, rasterized=True)
for q, x, y, off, ha in zip(f, first[:, m], alone, ((-10, 6), (12, -8), (-10, -4)), ('right', 'left', 'right')):
    a.plot(*zip(at(q), hub), c='#898781', lw=2, zorder=2); a.plot(*at(q), 'o', ms=9, c='#52514e', mec='#fcfcfb', mew=2, zorder=4)
    a.annotate(f'{q}\nleave {t.clock(x)}\n(alone {t.clock(y)})', at(q), off, textcoords='offset points', ha=ha, va='center', fontsize=11, color='#0b0b0b')
a.plot(*zip(hub, at(d)), c='#2a78d6', lw=6, solid_capstyle='round', zorder=3)
for q in (hub, at(d)): a.plot(*q, 'o', ms=13, c='#2a78d6', mec='#fcfcfb', mew=2, zorder=5)
a.annotate(f'Join up in Frankfurt\ngo on at {t.clock(on[m])}', hub, (14, -20), textcoords='offset points', va='top', fontsize=12, weight='bold', color='#0b0b0b'); a.annotate('Berlin\nby 14:00', at(d), (0, 14), textcoords='offset points', ha='center', fontsize=12, weight='bold', color='#0b0b0b')
x, y = (hub[0] + at(d)[0]) / 2, (hub[1] + at(d)[1]) / 2; k = int(14 * 60 - on[m]); a.annotate(f'{k//60} hours together' if k % 60 < 5 else f'{k//60} h {k%60:02d} together', (x, y), (-12, 12), textcoords='offset points', ha='right', fontsize=14, weight='bold', color='#0b0b0b')
a.set_aspect(1 / np.cos(np.radians(51))); a.axis('off'); a.set_title('Three friends are going to Berlin.\nWhere can they join up on the way?', loc='left', fontsize=16, weight='bold', color='#0b0b0b')
g.text(.13, .07, 'Monday to Thursday, real departures. Lines are straight, not the tracks.', fontsize=9.5, color='#52514e'); g.savefig(sys.argv[4], bbox_inches='tight', facecolor=g.get_facecolor())
