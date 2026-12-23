"""python3 scout_sure.py W/scout/c/COUNTRY [PARTS]: can the scout view (idea 5v) say itself where it is wrong (idea 5w)? For every tile and place a chance that the colour is right, from
(a) how far the extra time of the tile varied among the 48 places it was learnt from, (b) how well the best 4 stations agree for THIS place. Judged on the other 48 places, both ways."""
import numpy as np, sys, os, warnings
from scipy.spatial import cKDTree
warnings.simplefilter('ignore'); B = np.array([15, 30, 40, 50, 60, 90, 120, 180, 240, 300, 360, 480, 720, 1080, 1439.99]); step = lambda v: np.searchsorted(B, v, 'left')
Q = sys.argv[1]; parts = int(sys.argv[2]) if len(sys.argv) > 2 else 3; tl = np.fromfile(Q + '.tiles', '<i4'); n, tl = tl[0], tl[1:]; places = np.array(open(Q + '.places').read().split(), int); V = np.empty((len(places), 2, 2, len(tl)), 'f4')
for i in range(parts): V[i::parts] = np.fromfile(f'{Q}.{i}', '<u2').reshape(-1, 2, 2, len(tl)) / 10
XY = np.load(Q + '.xy.npy'); X, C = XY[:len(tl)], XY[len(tl):]; cand = cKDTree(X[n:]).query(X[:n], 12)[1] + n; km = np.hypot(*(C[:, None] - X[None, :n]).transpose(2, 0, 1)); print(os.path.basename(Q))
for way in (0, 1):
    own, full, R = V[:, way, 0, :n], V[:, way, 1, :n], V[:, way, 0][:, cand]; rng = np.random.default_rng(1); keep = []; calib = []; worst = []; badplace = []
    for turn in range(4):
        o = rng.permutation(len(places)); L, T = np.sort(o[:48]), np.sort(o[48:]); D = np.where(((km[L] > 40) & (full[L] < 1439))[:, :, None] & (R[L] < 1439), full[L][:, :, None] - R[L], np.nan)
        extra = np.nanmedian(D, 0); spread = np.nanmean(np.abs(D - extra[None]), 0); few = np.sum(~np.isnan(D), 0) < 5; spread[few | np.isnan(spread)] = 1e6; extra[few] = 1440; order = np.argsort(spread, 1)[:, :4]
        def view(W, resid=None):
            d, s = km[W], own[W]; E = np.minimum(np.take_along_axis(R[W] + extra, order[None], 2), 1440); e = E[..., 0]; x = np.clip((d - 15) / 20, 0, 1); y = np.where(d < 15, s, np.minimum(s, np.where(s < 1400, s * (1 - x) + e * x, e))); return y, np.abs(E - e[..., None]).mean(2), np.take_along_axis(spread, order, 1)[:, 0], d, s
        # the chance is a table learnt on L: by spread of the tile, disagreement of the stations, distance of the value to the next colour border (in steps' own width)
        def feature(y, dis, sp, s):
            k = np.clip(step(y), 1, 14); lo, hi = np.r_[0, B][k], B[k]; edge = np.minimum(y - lo, hi - y); r = np.minimum(y, s) ; return [np.digitize(np.broadcast_to(sp, y.shape), [5, 10, 20, 40]), np.digitize(dis, [5, 10, 20, 40]), np.digitize(edge, [2, 5, 10, 20])]
        def table(W):
            y, dis, sp, d, s = view(W); a, b, c = feature(y, dis, sp, s); near = (d < 25) * 1; return y, near * 125 + a * 25 + b * 5 + c
        y, f = table(L); ok = (step(y) == step(full[L])); chance = (np.bincount(f.ravel(), ok.ravel(), 250) + 8) / (np.bincount(f.ravel(), minlength=250) + 10); y, f = table(T); p = chance[f]; ok = step(y) == step(full[T]); r = full[T] < 1439
        for lim in (0, .5, .7, .8, .9): m = r & (p >= lim); keep.append((lim, m.sum() / r.sum(), ok[m].mean(), np.min([ok[i][m[i]].mean() for i in range(48) if m[i].sum() > 50]), (np.abs(step(y) - step(full[T])) > 1)[m].mean()))
        calib += [(q, p[(p >= q) & (p < q + .1) & r].mean(), ok[(p >= q) & (p < q + .1) & r].mean(), ((p >= q) & (p < q + .1) & r).sum() / r.sum()) for q in np.arange(.3, 1, .1) if ((p >= q) & (p < q + .1) & r).sum() > 500]
        for i in range(48):
            if r[i].sum() > 50: badplace.append((p[i][r[i]].mean(), ok[i][r[i]].mean()))
    keep, calib, bp = map(np.array, (keep, calib, badplace)); print(('to', 'from')[way], '| shown if chance at least: share of tiles shown, right colour, worst place, two steps off')
    for lim in np.unique(keep[:, 0]): q = keep[keep[:, 0] == lim].mean(0); print(f'   {lim:.1f}: {q[1]:.0%} shown, {q[2]:.0%} right, worst place {q[3]:.0%}, {q[4]:.2%} two steps off')
    print('   promised -> kept:', ', '.join(f'{calib[np.isclose(calib[:, 0], q)][:, 1].mean():.0%} -> {calib[np.isclose(calib[:, 0], q)][:, 2].mean():.0%}' for q in np.unique(calib[:, 0].round(1))), '| per place: correlation of promised and true share', f'{np.corrcoef(bp.T)[0, 1]:.2f}', '; five worst places, promised/true:', ' '.join(f'{a:.0%}/{b:.0%}' for a, b in bp[np.argsort(bp[:, 1])][:5]))
