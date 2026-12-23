"""python3 right_section.py W: how much of the map should be in view around a place? As a CT sets the length of the scan by the patient (idea 5zi).
Radius that holds 90% of the tiles reached within 60 minutes on average (both directions) and the zoom that shows it on a phone (map 390 x 560 points) and a laptop (1000 x 760)."""
import warnings; warnings.filterwarnings('ignore')
from common import *
A = np.asarray(tiles()); T = A[::81]; res = np.maximum(np.fromfile(S + '/in/population.bin', '<i4', offset=104), 0); w = WEIGHTS['overall']; both = (field('wt') @ w + field('wf') @ w) / 2; both = both.astype('f4')
near = np.array([res[np.hypot(*(A - A[p]).T) < 5].sum() for p in P]); d = np.hypot(*(T[None] - A[P][:, None]).transpose(2, 0, 1)); zoom = lambda km, points: np.log2(points / 2 * 40075 * np.cos(np.radians(51)) / 512 / km)
for limit in (45, 60, 90, 120):
    r = np.array([np.quantile(x[t <= limit], .9) if (t <= limit).sum() >= 4 else np.nan for x, t in zip(d, both)]); ok = np.isfinite(r)
    print(limit, 'min: places', ok.sum(), '| radius km', np.nanquantile(r, [.05, .25, .5, .75, .95]).round(), '| zoom phone', np.nanquantile(zoom(r, 390), [.05, .25, .5, .75, .95]).round(1), '| laptop', np.nanquantile(zoom(r, 760), [.05, .5, .95]).round(1), '| radius against residents within 5 km, order', np.round(np.corrcoef(np.argsort(np.argsort(near[ok])), np.argsort(np.argsort(r[ok])))[0, 1], 2))
    if limit == 60:
        for z in (8, 8.5, 9, 9.5, 10, 10.5, 11): half = 195 * 40075 * np.cos(np.radians(51)) / 512 / 2 ** z; m = d < half; print('  phone, zoom', z, 'half width %.0f km' % half, '| share of the tiles in view within 60 min, places 10/50/90%:', np.quantile([(t[k] <= 60).mean() for k, t in zip(m, both)], [.1, .5, .9]).round(2), '| of all tiles within 60 min in view', np.nanquantile([(k & (t <= 60)).sum() / max((t <= 60).sum(), 1) for k, t in zip(m, both)], [.1, .5, .9]).round(2))
# How much does the picture say at each zoom? Mixture of the colours in view (entropy in bits: 0 = one colour, 1 = like two equal ones, 2 = like four), as an automatic window looks for the setting with most contrast.
E_ = np.array([15, 30, 40, 50, 60, 90, 120, 180, 240, 300, 360, 480, 720, 1080]); colour = np.searchsorted(E_, both, 'right'); ranges = np.searchsorted([30, 60, 120, 360], both, 'left'); zs = np.arange(6, 10.6, .5)
off = T[None] - A[P][:, None]
def mix(c, inside, n): k = np.bincount(c[inside], minlength=n) / max(inside.sum(), 1); k = k[k > 0]; return -(k * np.log2(k)).sum()
for name, wide, high in (('phone', 390, 560), ('laptop', 1000, 760)):
    out = np.full((2, len(P), len(zs)), np.nan)
    for j, z in enumerate(zs):
        km = 40075 * np.cos(np.radians(51)) / 512 / 2 ** z
        for i in range(len(P)):
            m = (abs(off[i, :, 1]) < wide / 2 * km) & (abs(off[i, :, 0]) < high / 2 * km)
            if m.sum() >= 12: out[0, i, j], out[1, i, j] = mix(colour[i], m, 15), mix(ranges[i], m, 5)
    best = zs[np.nanargmax(np.nan_to_num(out[1], nan=-1), 1)]; at9 = out[1][:, list(zs).index(9.0)]; top = np.nanmax(out[1], 1)
    print(name, '| colour ranges, bits by zoom', dict(zip(zs.tolist(), np.nanmedian(out[1], 0).round(2).tolist())), '\n  single colours', dict(zip(zs.tolist(), np.nanmedian(out[0], 0).round(2).tolist())))
    share = np.array([[(lambda k: k.max() / max(k.sum(), 1))(np.bincount(ranges[i][(abs(off[i, :, 1]) < wide / 2 * km) & (abs(off[i, :, 0]) < high / 2 * km)], minlength=5)) for km in 40075 * np.cos(np.radians(51)) / 512 / 2 ** zs] for i in range(len(P))])
    one = lambda z: np.mean(share[np.arange(len(P)), z] > .8); nine, own = np.full(len(P), 6), np.nanargmax(np.nan_to_num(out[1], nan=-1), 1); print('  over 80% of the view in one colour range: at zoom 9', one(nine).round(2), 'at 10', one(nine + 2).round(2), 'at the own zoom', one(own).round(2))
    halves = np.arange(len(P)) % 2; rule = np.zeros(len(P), int)
    for h in (0, 1):
        tr = halves != h; score = lambda lim, a, b: np.nanmean(out[1][tr, np.where(near[tr] > lim, a, b)]); lim, a, b = max(((l, a, b) for l in (20000, 50000, 100000, 200000, 400000) for a in range(9) for b in range(9)), key=lambda x: score(*x)); rule[halves == h] = np.where(near[halves == h] > lim, a, b); print('  rule from the other half: more than', lim, 'residents within 5 km: zoom', zs[a], 'otherwise', zs[b])
    print('  bits by this rule', np.nanmean(out[1][np.arange(len(P)), rule]).round(2), '| over 80% in one range', one(rule).round(2)); print('  best zoom, places 10/50/90%:', np.quantile(best, [.1, .5, .9]), '| bits at zoom 9', np.nanquantile(at9, [.1, .5, .9]).round(2), 'at the best zoom of each place', np.quantile(top, [.1, .5, .9]).round(2), '| one fixed zoom, the best:', zs[np.nanargmax(np.nanmean(out[1], 0))], 'mean', np.nanmax(np.nanmean(out[1], 0)).round(2), 'against zoom 9', np.nanmean(at9).round(2), 'and own zoom', top.mean().round(2), '| best zoom against residents, order', np.round(np.corrcoef(np.argsort(np.argsort(near)), np.argsort(np.argsort(best)))[0, 1], 2))
