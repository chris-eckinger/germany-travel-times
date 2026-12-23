"""python3 week_strip.py W [PICTURE]: a week at a glance, as doctors look at a week of blood sugar (idea 5zf). 96 places, 19,989 tiles, the four kinds of day, 24 hours each; Monday to Thursday counts four times, so 168 hours. Weighted by residents."""
from common import *
def day(k, d):
    if k == 0: return field('wf' if d else 'wt')
    parts = [np.fromfile(f'{S}/days/k{k}.d{d}.{i}', '<u2').reshape(-1, 19989, 24) for i in range(3)]; out = np.empty((96, 19989, 24), 'u2')
    for i in range(3): out[i::3] = parts[i]
    return out
res = np.maximum(np.fromfile(S + '/in/population.bin', '<i4', offset=104), 0)[::81].astype(float); X = [day(k, 0) for k in range(4)]; over = X[0] @ WEIGHTS['overall']; R = np.broadcast_to(res, over.shape)
def hours(limit): return 4 * (X[0] <= limit).sum(2) + sum((x <= limit).sum(2) for x in X[1:])
def qu(v, r, at=(.1, .5, .9)): o = np.argsort(v); c = np.cumsum(r[o]); return ' / '.join(f'{v[o][np.searchsorted(c, a * c[-1])]:.0f}' for a in at)
rng = np.random.default_rng(1); print('"to" the place. Limit | homes with this Overall | hours of the week within the limit (tenth / middle / tenth) | two homes, Overall within 3 min of each other: hours differ by')
for limit, bands in ((60, ((25, 35), (35, 45), (45, 55), (55, 65), (65, 75))), (120, ((70, 90), (90, 110), (110, 130)))):
    h = hours(limit)
    for lo, hi in bands:
        m = (over >= lo) & (over < hi) & (R > 0); a, b, r = over[m], h[m], R[m]; i, j = rng.choice(len(a), (2, 300000), p=r / r.sum()); n = (abs(a[i] - a[j]) <= 3) & (i != j)
        print(f'{limit} | {lo}-{hi} | {qu(b, r)} | ' + ' / '.join(f'{v:.0f}' for v in np.quantile(abs(b[i] - b[j])[n], (.1, .5, .9))))
np.savez(S + '/week.npz', over=over, h=hours(60)); 
# The picture: two homes with nearly the same average to Dresden, every hour of the week in the colours of the map.
if len(sys.argv) > 2:
    from PIL import Image, ImageDraw, ImageFont
    ranges = [((15, 30), '#a5e68c', '#1f7a2c'), ((40, 50, 60), '#9ccdf7', '#0a2f6e'), ((90, 120), '#ffe58f', '#d47800'), ((180, 240, 300, 360), '#ffbdb3', '#42000b'), ((480, 720, 1080, 1440), '#dcc6f7', '#2c0a58')]; steps = []
    for ups, a, b in ranges:
        a, b = (np.array([int(c[i:i + 2], 16) for i in (1, 3, 5)]) for c in (a, b)); steps += [(u, tuple(int(v) for v in np.round(a + (b - a) * i / (len(ups) - 1)))) for i, u in enumerate(ups)]
    colour = lambda v: next((c for u, c in steps if v <= u), (138, 109, 91)); font = lambda n: ImageFont.truetype('DejaVuSans.ttf', n)
    z, cell, left, top = 2, 40, 210, 92; im = Image.new('RGB', (left + 24 * cell + 40, 2 * 330 + 66), 'white'); g = ImageDraw.Draw(im); p = list(P[:49]).index(704341)
    for n, (q, title) in enumerate(((8766, 'Coswig (Siedlerstraße)'), (8680, 'Freital (Schafberg)'))):
        y = 20 + 330 * n; g.text((24, y), f'{title} to Dresden', 'black', font(30)); g.text((24, y + 40), f'Average {over[p, q]:.0f} min. Within an hour in {hours(60)[p, q]} of 168 hours of the week', (70, 70, 70), font(23))
        for k, day_name in enumerate(('Mon–Thu', 'Friday', 'Saturday', 'Sunday')):
            g.text((24, y + top + k * 46 + 6), day_name, 'black', font(24))
            for h in range(24): x = left + h * cell; g.rectangle((x, y + top + k * 46, x + cell - 3, y + top + k * 46 + 42), colour(X[k][p, q, h]))
        for h in range(0, 24, 3): g.text((left + h * cell, y + top + 4 * 46 + 2), str(h), (90, 90, 90), font(20))
    x = 24
    for (u, c), text in zip(steps, ('15', '30 min', '40', '50', '1 h', '1½', '2 h', '3', '4', '5', '6 h', '8', '12', '18')): g.rectangle((x, 688, x + 24, 712), c); g.text((x + 29, 688), text, (70, 70, 70), font(18)); x += 58 + 9 * len(text)
    im.convert('P', palette=Image.ADAPTIVE, colors=64).save(sys.argv[2], optimize=True)
