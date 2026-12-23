"""python3 scout.py W SCOUT STATIONS: the scout view (idea 5v). SCOUT.0 to .2 from scout.c (96 places, from, trains everywhere, buses within 30 km of the place).
Estimate for tile i = the smaller of: the scout's own value there; and over some train stations r near i: scout at r + extra[i, r]. Extra = learnt from HALF of the places: the median of (full search at i - scout at r). Judged on the other half, on every 81st tile."""
from common import *
from scipy.spatial import cKDTree
Q, F = sys.argv[2], sys.argv[3] + '/'; full = np.minimum(field('wf'), 1440).astype('f4') @ WEIGHTS['overall'].astype('f4'); T = tiles(); N = len(T); ix = np.arange(0, N, 81); w = np.fromfile(S + '/in/population.bin', '<i4', offset=104)[ix].astype(float)
sc = np.empty((len(P), N), 'u2')
for i in range(3): sc[i::3] = np.fromfile(f'{Q}.{i}', '<u2').reshape(-1, N)
la, lo, tr = np.fromfile(F + 'latitude_e7', '<i4') / 1e7, np.fromfile(F + 'longitude_e7', '<i4') / 1e7, np.fromfile(F + 'train_station', 'u1') > 0; X = np.c_[la * 110.6, lo * 111.3 * np.cos(np.radians(51))][tr]
st = np.unique(cKDTree(T).query(X)[1]); print(len(st), 'tiles with a train station'); near = cKDTree(T[st]); K = 12; cand = st[near.query(T[ix], K)[1]]; own = sc[:, ix] / 10; R = sc[:, cand] / 10       # [place][tile][K]
km = np.hypot(*(T[P][:, None] - T[ix][None]).transpose(2, 0, 1)); rng = np.random.default_rng(1); acc = {}
def show(name, est, keep):
    e, t, d = est, full[keep], km[keep]; ok = step(e) == step(t); off = np.abs(step(e) - step(t)) > 1; err = np.abs(e - t); far = t < 1439; row = [ok.mean(), np.sort(ok.mean(1))[0], np.average(ok, axis=1, weights=w).mean(), off.mean(), np.median(err), np.quantile(err, .9)] + [ok[(t >= a) & (t < b)].mean() for a, b in ((0, 60), (60, 120), (120, 240), (240, 360), (360, 1500))]; acc.setdefault(name, []).append(row)
kinds = np.arange(len(P)) < 49; lists = {}; print('buses within 30 km of the place are in the scout; "near" = the scout alone within so many km')
for turn in range(6):
    o = rng.permutation(len(P)); learn, test = np.sort(o[:48]), np.sort(o[48:]); mask = km[learn] > 40                 # the extras are learnt from places that are not close by
    D = np.where(mask[:, :, None], full[learn][:, :, None] - R[learn], np.nan); extra = np.nanmedian(D, 0); spread = np.nanmean(np.abs(D - extra[None]), 0); one = spread.argmin(1)[None, :, None]; e = np.take_along_axis(R[test] + extra, one, 2)[..., 0]; d = km[test]
    show('scout as it is', own[test], test); show('smaller of the two', np.minimum(own[test], e), test)
    for a in (15, 20, 25, 30): show(f'near {a} km', np.where(d < a, own[test], np.minimum(own[test], e)), test)
    x = np.clip((d - 15) / 20, 0, 1); best = np.minimum(own[test], np.where(own[test] < 1400, own[test] * (1 - x) + e * x, e)); best = np.where(d < 15, own[test], best); show('gliding from 15 to 35 km', best, test)
    quant = lambda v: np.round(v / 2) * 2; e2 = np.take_along_axis(R[test] + quant(extra), one, 2)[..., 0]; b2 = np.minimum(own[test], np.where(own[test] < 1400, own[test] * (1 - x) + e2 * x, e2)); show('the same, extras in steps of 2 min', np.where(d < 15, own[test], b2), test)
    for name, who in (('cities', kinds[test]), ('random places', ~kinds[test])): show('gliding, only ' + name, best[who], test[who])
    pos = {t: k for k, t in enumerate(test)}
    for z in (2, 4, 8, 20):
        for _ in range(20): g = rng.choice(test, z, replace=False); a, b = best[[pos[t] for t in g]].mean(0), full[g].mean(0); ea = np.abs(a - b); lists.setdefault(z, []).append(((step(a) == step(b)).mean(), np.median(ea), np.quantile(ea, .9), b[a.argmin()] - b.min(), (a.min() - b.min())))
print('estimate | right colour: tiles | worst place | residents | two steps off | error: middle, 9 of 10 (min) | right colour by true time: under 1 h | 1 to 2 | 2 to 4 | 4 to 6 | over 6')
for n_, r in acc.items(): r = np.mean(r, 0); print(n_, '|', f'{r[0]:.0%} | {r[1]:.0%} | {r[2]:.0%} | {r[3]:.1%} | {r[4]:.0f}, {r[5]:.0f} |', ' | '.join(f'{x:.0%}' for x in r[6:]))
print('lists: places | right colour, mean and worst | error middle, 9 of 10 | the tile it calls best is behind the best by, mean, 9 of 10')
for z, q in lists.items(): q = np.array(q); print(z, '|', f'{q[:, 0].mean():.0%}, {q[:, 0].min():.0%} | {q[:, 1].mean():.0f}, {q[:, 2].mean():.0f} | {q[:, 3].mean():.0f}, {np.quantile(q[:, 3], .9):.0f}')
# how large the extras would be: learnt from all 96 places, one station of 12 and one number in steps of 2 min per tile, each tile coded by itself (neighbours not used, so an upper estimate)
D = np.where((km > 40)[:, :, None], full[:, :, None] - R, np.nan); extra = np.nanmedian(D, 0); spread = np.nanmean(np.abs(D - extra[None]), 0); o = spread.argmin(1); x = np.round(extra[np.arange(len(ix)), o] / 2).astype(int)
def bits(v): c = np.unique(v, return_counts=True)[1]; p = c / c.sum(); return -(p * np.log2(p)).sum()
print(f'extras: station {bits(o):.1f} bits, number {bits(x):.1f} bits per tile, together {(bits(o) + bits(x)) * N / 8e6:.2f} MB for {N} tiles; middle extra {np.median(x) * 2} min')
