"""python3 other_day.py W DAYS: Friday, Saturday and Sunday from the finished picture of Monday to Thursday (dropped, section 6). DAYS/kK.dD.I from sample.c: K = 1 Friday, 2 Saturday, 3 Sunday; D = 0 to, 1 from the places; I = part of 3. 96 places, every 81st tile, "Overall".
Stored per tile and day: one number for arriving there and one for leaving from there: how many minutes longer than Monday to Thursday, the middle of 48 places. Judged on the other 48 places, six times."""
from common import *
import warnings; warnings.simplefilter('ignore')
from scipy.spatial import cKDTree
D = sys.argv[2] + '/'; o = WEIGHTS['overall'].astype('f4'); T = tiles(); ix = np.arange(0, len(T), 81); w = np.maximum(np.fromfile(S + '/in/population.bin', '<i4', offset=104)[ix], 0).astype(float); km = np.hypot(*(T[P][:, None] - T[ix][None]).transpose(2, 0, 1))
def load(f):
    x = np.empty((len(P), len(ix)), 'f4')
    for i in range(3): x[i::3] = np.minimum(np.fromfile(f(i), '<u2').reshape(-1, len(ix), 24), 1440).astype('f4') @ o
    return x
W = [load(lambda i: f'{S}/out/{n}.{i}') for n in ('wt', 'wf')]; own = cKDTree(T[ix]).query(T[P])[1]; at = lambda x: x.mean()
print('day, way: estimate | right colour: tiles | worst place | residents | two steps off | error: middle, 9 of 10 | under 1 h | 1 to 2 | 2 to 4 | 4 to 6 | over 6')
for k, day in ((1, 'Friday'), (2, 'Saturday'), (3, 'Sunday')):
    X = [load(lambda i: f'{D}k{k}.d{d}.{i}') for d in (0, 1)]; lists = []
    for d in (0, 1):
        rng = np.random.default_rng(1); acc = {}; diff, other = X[d] - W[d], X[1 - d] - W[1 - d]
        for turn in range(6):
            q = rng.permutation(len(P)); L, J = np.sort(q[:48]), np.sort(q[48:]); t = X[d][J]; base = W[d][J]; a = np.median(diff[L], 0); b = np.median(other[L], 0)[own]; b = b[J] - np.median(b[L])      # b: the start itself, from the maps of the other way at the nearest tile of the sample
            true = np.median(t - base - a, 1); few = np.array([np.median((t - base - a)[i, rng.choice(len(ix), 32, replace=False)]) for i in range(48)]); fade = np.clip((km[J] - 5) / 40, 0, 1)
            for name, e in (('Monday to Thursday as it is', base), ('one number for all', base + np.median(diff[L])), ('number of the tile', base + a * fade), ('tile and place', base + (a + b[:, None]) * fade), ('tile, place from 32 exact tiles', base + (a + few[:, None]) * fade)):
                e = np.clip(e, 0, 1440); ok = step(e) == step(t); err = np.abs(e - t); acc.setdefault(name, []).append([ok.mean(), ok.mean(1).min(), np.average(ok, axis=1, weights=w).mean(), (np.abs(step(e) - step(t)) > 1).mean(), np.median(err), np.quantile(err, .9)] + [ok[(t >= l) & (t < h)].mean() for l, h in ((0, 60), (60, 120), (120, 240), (240, 360), (360, 1441))])
        for name, r in acc.items(): r = np.mean(r, 0); print(day, ('to', 'from')[d], name, '|', f'{r[0]:.0%} | {r[1]:.0%} | {r[2]:.0%} | {r[3]:.1%} | {r[4]:.0f}, {r[5]:.0f} |', ' | '.join(f'{x:.0%}' for x in r[6:]))
    a = np.round(np.median(X[1] - W[1], 0) / 2).astype(int); c = np.unique(a, return_counts=True)[1] / len(a); print('  middle extra', np.median(X[1] - W[1]).round(), 'min; stored, steps of 2 min:', f'{-(c * np.log2(c)).sum():.1f} bits per tile and way, {-(c * np.log2(c)).sum() * len(T) / 8e6:.2f} MB for Germany')
