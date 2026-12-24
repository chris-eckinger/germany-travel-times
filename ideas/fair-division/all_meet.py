# Everybody sets out at once, until all meet: python3 all_meet.py <folder of prepare.py> all_meet.gif all_meet.png
import numpy as np, sys, matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as p
from PIL import Image
P, GIF, PNG = sys.argv[1:4]; N = open(P + '/order').read().split(); T = np.fromfile(P + '/times.f32', np.float32).reshape(len(N), -1); la, lo = np.load(P + '/lat.npy'), np.load(P + '/lon.npy'); st = np.fromfile(P + '/stations.i32', np.int32)
who = ['Hamburg', 'Berlin', 'Koeln', 'Muenchen']; show = ['Hamburg', 'Berlin', 'Köln', 'München']; g = [N.index(q) for q in who]; x = T[g]; k = len(g); end = x.max(0); order = np.sort(x, 0)
t = lambda v: f'{int(v)//60} h {int(v)%60:02d}'
for c in range(2, k + 1): i = order[c - 1].argmin(); print(f'first place where {c} of {k} are: {t(order[c-1][i])} at {la[i]:.3f}, {lo[i]:.3f}; all times {[t(v) for v in x[:, i]]}')
i = end.argmin(); stop = int(np.ceil(end[i])); m = x.mean(0); print('best average', t(m.min()), la[m.argmin()], lo[m.argmin()], [t(v) for v in x[:, m.argmin()]]); print('tiles in reach of all 5, 15, 30 min later', [(int((end <= stop + d).sum())) for d in (0, 5, 15, 30)])
BLUE = np.array([[0.93, 0.925, 0.905], [.80, .886, .984], [.525, .714, .937], [.165, .47, .84], [.92, .41, .20]]); s = np.arange(len(la)); X = (lo * .63 * 45).astype(int); Y = (la * 45).astype(int); X -= X.min(); Y = Y.max() - Y
def picture(ax, v, title, z=1.):
    n = (x <= v).sum(0); W = np.ones((Y.max() + 1, X.max() + 1, 3)) * .988; o = np.argsort(n, kind='stable'); W[Y[o], X[o]] = BLUE[n[o]]; ax.imshow(W, interpolation='nearest'); ax.axis('off'); ax.set_title(title, fontsize=15 * z, loc='left', color='#0b0b0b', weight='bold')
    for q, a in zip(show, g): ax.plot(X[st[a]], Y[st[a]], 'o', ms=7 * z, c='#0b0b0b', mec='white', mew=1.5); ax.annotate(q, (X[st[a]], Y[st[a]]), (6, 6), textcoords='offset points', fontsize=11 * z, color='#0b0b0b', bbox=dict(boxstyle='round,pad=.15', fc='white', ec='none', alpha=.75))
    if v >= stop: ax.plot(X[i], Y[i], 's', ms=7 * z, c=BLUE[4], mec='none'); ax.plot(X[i], Y[i], 'o', ms=17 * z, mfc='none', mec='#0b0b0b', mew=2.2); ax.annotate('Fulda', (X[i], Y[i]), (13, 3), textcoords='offset points', fontsize=13 * z, weight='bold', bbox=dict(boxstyle='round,pad=.15', fc='white', ec='none', alpha=.85))
def key(f, y, size): f.legend([p.Line2D([], [], marker='s', ls='', ms=size, c=BLUE[c]) for c in range(1, 5)], ['one is there', 'two', 'three', 'all four'], loc='lower center', ncol=4, frameon=False, fontsize=size + 1, handletextpad=.2, columnspacing=1.2, bbox_to_anchor=(.5, y))
F = []; steps = list(range(10, stop, 5)) + [stop, stop + 15, stop + 30]
for v in steps:
    f, ax = p.subplots(figsize=(5.2, 7), dpi=100); f.patch.set_facecolor('#fcfcfb'); picture(ax, v, f'{t(v)} on the way' + ('' if v < stop else ': all four meet' if v == stop else f': {v - stop} min later')); key(f, 0, 10); f.subplots_adjust(0.02, .06, .98, .94); f.canvas.draw(); F.append(Image.fromarray(np.asarray(f.canvas.buffer_rgba())[..., :3].copy()).quantize(48, dither=0)); p.close(f)
F[0].save(GIF, save_all=True, append_images=F[1:], duration=[110] * (len(steps) - 3) + [1800, 700, 2500], loop=0, optimize=True)
f, A = p.subplots(1, 4, figsize=(15, 5.9), dpi=110); f.patch.set_facecolor('#fcfcfb')
for ax, v in zip(A, (60, 120, 180 if stop > 190 else 150, stop)): picture(ax, v, f'{t(v)} on the way' + ('' if v < stop else ': all meet'), .9)
key(f, 0, 12); f.subplots_adjust(.01, .08, .99, .93, wspace=.03); f.savefig(PNG, facecolor=f.get_facecolor())
r = np.random.default_rng(53); print('200 random groups of the 18 cities: all meet, all but one, difference, over 60, tiles 15 min later')
for k in (3, 4, 5, 6): R = np.array([(o[-1].min(), o[-2].min(), (o[-1] <= o[-1].min() + 15).sum()) for o in (np.sort(T[r.choice(18, k, False)], 0) for _ in range(200))]); d = R[:, 0] - R[:, 1]; print(k, *np.median(R[:, :2], 0).round(), round(float(np.median(d))), f'{100 * (d > 60).mean():.0f}%', np.median(R[:, 2]))
