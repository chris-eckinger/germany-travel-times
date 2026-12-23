"""python3 scout_country.py W/scout/c/COUNTRY [PARTS]: judges what scout_country.c wrote (idea 5v), both ways. The extra times are learnt on half of the places and judged on the other half, six times.
"Reached": tiles that the full search reaches within 24 hours in every hour that counts."""
import numpy as np, sys, os
from scipy.spatial import cKDTree
B = np.array([15, 30, 40, 50, 60, 90, 120, 180, 240, 300, 360, 480, 720, 1080, 1439.99]); step = lambda v: np.searchsorted(B, v, 'left')
Q = sys.argv[1]; parts = int(sys.argv[2]) if len(sys.argv) > 2 else 3; tl = np.fromfile(Q + '.tiles', '<i4'); n, tl = tl[0], tl[1:]; places = np.array(open(Q + '.places').read().split(), int); V = np.empty((len(places), 2, 2, len(tl)), 'f4')
for i in range(parts): V[i::parts] = np.fromfile(f'{Q}.{i}', '<u2').reshape(-1, 2, 2, len(tl)) / 10
XY = np.load(Q + '.xy.npy'); X, C = XY[:len(tl)], XY[len(tl):]; ns = cKDTree(X[n:]); d0, cand = ns.query(X[:n], 12); cand += n; km = np.hypot(*(C[:, None] - X[None, :n]).transpose(2, 0, 1)); city = np.arange(len(places)) < 49
print(os.path.basename(Q), n, 'tiles judged,', len(tl) - n, 'tiles at train stations; middle distance to the nearest', f'{np.median(d0[:, 0]):.0f} km')
print('way, estimate | right colour: all tiles | reached | worst place (reached) | two steps off (reached) | error middle, 9 of 10 | by true time: under 1 h | 1 to 2 | 2 to 4 | 4 to 6 | over 6 h | cities, random places')
for way in (0, 1):
    own, full, R = V[:, way, 0, :n], V[:, way, 1, :n], V[:, way, 0][:, cand]; rng = np.random.default_rng(1); acc, lists = {}, []
    for turn in range(6):
        o = rng.permutation(len(places)); L, T = np.sort(o[:48]), np.sort(o[48:]); ok = (km[L] > 40) & (full[L] < 1439)
        with np.errstate(all='ignore'):
            import warnings; warnings.simplefilter('ignore'); D = np.where(ok[:, :, None] & (R[L] < 1439), full[L][:, :, None] - R[L], np.nan); extra = np.nanmedian(D, 0); spread = np.nanmean(np.abs(D - extra[None]), 0)
        few = np.sum(~np.isnan(D), 0) < 5; spread[few | np.isnan(spread)] = 1e6; extra[few] = 1440; one = spread.argmin(1)[None, :, None]; e = np.minimum(np.take_along_axis(R[T] + extra, one, 2)[..., 0], 1440); d, s, t = km[T], own[T], full[T]
        x = np.clip((d - 15) / 20, 0, 1); best = np.where(d < 15, s, np.minimum(s, np.where(s < 1400, s * (1 - x) + e * x, e)))
        for name, y in (('scout alone', s), ('with extra times', best)):
            hit = step(y) == step(t); r = t < 1439; two = np.abs(step(y) - step(t)) > 1; err = np.abs(y - t)[r]; per = np.array([hit[i][r[i]].mean() if r[i].sum() > 50 else np.nan for i in range(len(T))])
            acc.setdefault(name, []).append([hit.mean(), hit[r].mean(), np.nanmin(per), two[r].mean(), np.median(err), np.quantile(err, .9)] + [hit[r & (t >= a) & (t < b)].mean() for a, b in ((0, 60), (60, 120), (120, 240), (240, 360), (360, 1440))] + [np.nanmean(per[city[T]]), np.nanmean(per[~city[T]]), r.mean()])
        for _ in range(20): g = rng.choice(len(T), 4, replace=False); lists.append((step(best[g].mean(0)) == step(t[g].mean(0))).mean())
    for name, r in acc.items(): r = np.mean(r, 0); print(('to', 'from')[way], name, '|', ' | '.join(f'{v:.0%}' for v in r[:3]), f'| {r[3]:.1%} | {r[4]:.0f}, {r[5]:.0f} |', ' | '.join(f'{v:.0%}' for v in r[6:11]), f'| {r[11]:.0%}, {r[12]:.0%}')
    print('  reached:', f'{r[13]:.0%}', '; lists of 4 places, all tiles:', f'{np.mean(lists):.0%}')
