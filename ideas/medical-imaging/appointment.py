"""python3 appointment.py W: away from home for an hour's appointment (W/appointment.out of appointment.c, 96 places, start 8, 10, ... 18 h) against what the map's averages promise: there + an hour + back, "Overall" (idea 5zf). Weighted by residents, Monday to Thursday."""
from common import *
H = [8, 10, 12, 14, 16, 18]; a = np.fromfile(S + '/appointment.out', '<u2').reshape(96, 6, 19989, 2).astype('f4'); a[a == 65535] = np.nan; away = a.sum(3) + 60; w = WEIGHTS['overall']
there, back = field('wt') @ w, field('wf') @ w; said = there + back + 60; res = np.maximum(np.fromfile(S + '/in/population.bin', '<i4', offset=104), 0)[::81].astype(float); R = np.broadcast_to(res, there.shape)
def qu(v, r, at=(.1, .5, .9)): o = np.argsort(v); c = np.cumsum(r[o]); return [v[o][np.searchsorted(c, x * c[-1])] for x in at]
show = lambda v, r: ' / '.join(f'{x:.0f}' for x in qu(v, r))
print('one way by the map | promised away, h | best of the six hours, more than promised, min | middle hour | worst hour | worst minus best | no such day at some hour, % of residents')
for lo, hi in ((15, 30), (30, 60), (60, 90), (90, 120), (120, 180)):
    m = (there >= lo) & (there < hi) & (R > 0); x = np.moveaxis(away, 1, 2)[m]; r = R[m]; s = said[m]; full = np.isfinite(x).all(1); d = np.sort(x[full] - s[full, None], 1); rf = r[full]
    print(f'{lo}-{hi} min | {qu(s, r)[1] / 60:.1f} | {show(d[:, 0], rf)} | {show((d[:, 2] + d[:, 3]) / 2, rf)} | {show(d[:, 5], rf)} | {show(d[:, 5] - d[:, 0], rf)} | {100 * r[~full].sum() / r.sum():.0f}')
print('by hour, trips of 30 to 90 min: more than promised (tenth / middle / tenth); impossible %'); m = (there >= 30) & (there < 90) & (R > 0)
for k, h in enumerate(H): x = away[:, k][m]; g = np.isfinite(x); print(f'{h} h: {show(x[g] - said[m][g], R[m][g])}; {100 * R[m][~g].sum() / R[m].sum():.0f}')
# the same promise, two homes: how far apart
rng = np.random.default_rng(1); m = (there >= 30) & (there < 90) & (R > 0) & np.isfinite(away[:, 1]); s, x, r = said[m], away[:, 1][m], R[m]; i, j = rng.choice(len(s), (2, 400000), p=r / r.sum()); n = (abs(s[i] - s[j]) <= 5) & (i != j); print('10 h, two homes with the same promise (5 min): away differs by', ' / '.join(f'{v:.0f}' for v in np.quantile(abs(x[i] - x[j])[n], [.1, .5, .9])))
