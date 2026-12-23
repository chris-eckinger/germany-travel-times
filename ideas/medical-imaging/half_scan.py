"""python3 half_scan.py W: is the picture "to the place" already in the picture "from the place", as one half of an MRI scan is nearly the mirror of the other? 96 places, 19,989 tiles, Monday to Thursday, weighted by residents."""
from common import *
B = np.array([15, 30, 40, 50, 60, 90, 120, 180, 240, 300, 360, 480, 720, 1080]); G = np.array([30, 60, 120, 360, 1440])
res = np.maximum(np.fromfile(S + '/in/population.bin', '<i4', offset=104), 0)[::81].astype(float); f24, t24 = field('wf'), field('wt'); w = WEIGHTS['overall']
def same(a, b, borders=B): ok = np.isfinite(a) & np.isfinite(b); r = np.broadcast_to(res, a.shape) * ok; s = np.digitize(np.where(ok, a, 0), borders) == np.digitize(np.where(ok, b, 0), borders); return 100 * (s * r).sum(1) / r.sum(1)
q = lambda v: f'{np.median(v):.0f} (tenth of the places below {np.quantile(v, .1):.0f}, worst {v.min():.0f})'
f, t = f24 @ w, t24 @ w; d = np.abs(f - t); r = np.broadcast_to(res, d.shape); ok = np.isfinite(d) & (r > 0); v, u = d[ok], r[ok]; o = np.argsort(v); c = np.cumsum(u[o]) / u.sum()
print('Overall, "from" shown as "to": same colour, % of residents:', q(same(f, t)), '| same colour group:', q(same(f, t, G)))
print('difference in minutes, middle / nine in ten / 99 in 100:', *(f'{v[o][np.searchsorted(c, x)]:.0f}' for x in (.5, .9, .99)))
print('neighbouring step at most, %:', q(100 * ((np.abs(np.digitize(np.nan_to_num(f), B) - np.digitize(np.nan_to_num(t), B)) <= 1) * r).sum(1) / res.sum()))
for name, hs in (('single hours, same hour', lambda h: h), ('single hours, mirrored day (8 h shown as 16 h)', lambda h: 24 - h)):
    print(name, {h: f'{np.median(same(f24[:, :, hs(h)], t24[:, :, h])):.0f}' for h in (6, 8, 12, 16, 18, 20, 22)})
# "phase correction": a few tiles known exactly give each place its shift
rng = np.random.default_rng(1)
for n in (100, 1000):
    k = rng.choice(len(res), n, p=res / res.sum(), replace=False); shift = np.nanmedian((t / f)[:, k], 1, keepdims=True); print(f'with a shift per place from {n} exact tiles:', q(same(f * shift, t)))
xy = np.c_[tiles()][::81] if len(tiles()) > 20000 else np.c_[tiles()]
from scipy.spatial import cKDTree
for n in (100, 1000, 3000):
    k = rng.choice(len(res), n, p=res / res.sum(), replace=False); dist, near = cKDTree(xy[k]).query(xy, 4); g = 1 / (dist + 1); g /= g.sum(1, keepdims=True); add = ((t - f)[:, k][:, near] * g).sum(2); away = np.ones(len(res)); print(f'with the difference carried over from the 4 nearest of {n} exact tiles:', q(same(f + add, t)))
# The same for a list and for any switch of the view: what is on the screen stands in for what is not worked out yet.
def day(k, d):
    parts = [np.fromfile(f'{S}/days/k{k}.d{d}.{i}', '<u2').reshape(-1, 19989, 24) for i in range(3)]; out = np.empty((96, 19989, 24), 'u2')
    for i in range(3): out[i::3] = parts[i]
    return out @ w
L = np.unique(P[:49], return_index=True)[1]; views = {'from to "to"': (f, t), '"to" to "from"': (t, f), 'Mon-Thu to Friday ("from")': (f, day(1, 1)), 'Mon-Thu to Saturday ("from")': (f, day(2, 1)), 'Mon-Thu to Sunday ("from")': (f, day(3, 1)), 'Mon-Thu to Sunday ("to")': (t, day(3, 0))}
print('\nswitch | places | finished | today: average of the finished | old view for the rest | the same, corrected | corrected with care, k/(k+2)   (same colour, % of residents: mean / worst of 30 lists or orders)')
show = lambda v: f'{np.mean(v):.0f} / {np.min(v):.0f}'
for name, (old, new) in views.items():
    for n, ks in ((1, (0,)), (5, (0, 1, 2)), (10, (0, 1, 5)), (47, (0, 1, 2, 5, 11, 23))):
        rng = np.random.default_rng(1); ls = [rng.permutation(L if n == 47 else rng.choice(96, n, replace=False)) for _ in range(30)]
        for k in ks:
            r = [[], [], [], []]
            for l in ls:
                done, rest = l[:k], l[k:]; truth = new[l].mean(0)[None]; add = np.mean((new - old)[done], 0) if k else 0
                for j, c in enumerate((0, 1, k / (k + 2))): r[j + 1].append(same(np.r_[new[done], old[rest] + c * add].mean(0)[None], truth)[0])
                r[0].append(same(new[done].mean(0)[None], truth)[0] if k else 0)
            print(name, '|', n, '|', k, '|', ' | '.join(show(x) if k or j else '-' for j, x in enumerate(r)))
