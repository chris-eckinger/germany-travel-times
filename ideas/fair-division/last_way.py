# The last good way home: from the hourly means the page has, against the exact last departure.
#   python3 last_way.py FOLDER ../../docs/lists.json      FOLDER: places.i32, full0..3.i32 and night0..3.i32 of last_way.c
import json, sys
import numpy as np
D = sys.argv[1]; names = [p['name'] for p in json.load(open(sys.argv[2]))['lists'][0]['places']]
n = len(names); KIND = ['weekday', 'friday', 'saturday', 'sunday']
F = [np.fromfile(f'{D}/full{k}.i32', np.int32).reshape(n, n, 1824) for k in range(4)]     # home, meeting place, values
N = [np.fromfile(f'{D}/night{k}.i32', np.int32).reshape(n, n, 1824) for k in range(4)]
T = [f[..., :1800] / 60 for f in F]; H = [f[..., 1800:] for f in F]
usual = (2 * H[0][..., 6:10].sum(-1) / 4 + H[0][..., 10:16].mean(-1) + 2 * H[0][..., 16:20].sum(-1) / 4) / 5
tiles = np.fromfile(D + '/places.i32', np.int32); apart = tiles[:, None] != tiles[None, :]
clock = lambda m: '%d:%02d' % (m // 60 % 24, m % 60)

print('checks')
for k in range(4):
    a, b = F[k][..., 1200:1680], N[k][..., 1200:1680]; near = (usual <= 90) & apart; short = a[near] <= 3 * 3600
    print(f'  {KIND[k]}: night-only calculation the same for {100 * (a[near] == b[near])[short].mean():.3f}% of the minutes 20:00 to 4:00 (ways up to 3 h)')
for k, after in ((0, 0), (1, 2), (2, 3)):
    a, b = F[k][..., 1440:1680][near], F[after][..., :240][near]; print(f'  {KIND[k]} after midnight = early {KIND[after]}: {100 * (a == b).mean():.2f}% of the minutes')

GAP = 90                                                      # no good way home for longer than this: the evening is over
def last_exact(t, limit):                                     # t: minutes of travel for leaving at 0:00 to 29:59
    good = np.flatnonzero(t[1200:1680] <= limit) + 1200
    if len(good) == 0 or good[0] > 1200 + GAP: return None
    gaps = np.flatnonzero(np.diff(good) > GAP); return int(good[gaps[0]] if len(gaps) else good[-1])
def last_hourly(h, limit):                                    # end of the last hour in a row, from 20:00, whose mean is within the limit
    e = 20
    while e < 28 and h[e - 20] <= limit: e += 1
    return e * 60 if e > 20 else None

for extra in (15, 30):
    print(f'\nlimit: usual time + {extra} min, places up to 90 min apart')
    for k, after in ((0, 0), (1, 2), (2, 3)):
        r = []; none = [0, 0, 0]; total = 0; missed = []; allnight = 0
        for home, at in zip(*np.nonzero((usual <= 90) & apart)):
            limit = usual[home, at] + extra; hours = np.concatenate([H[k][home, at, 20:], H[after][home, at, :4]])
            x, y = last_exact(T[k][home, at], limit), last_hourly(hours, limit); total += 1
            if x is None or y is None: none[0 if x is None and y is None else 1 if y is None else 2] += 1; continue
            if x >= 1590: allnight += 1
            r.append(y - x)
            if x < 1590: missed.append(T[k][home, at, x + 1] - T[k][home, at, x])
        r = np.array(r)
        print(f'  {KIND[k]:9s} {total} pairs; hourly end minus exact: middle {np.median(r):+.0f}, 10% {np.percentile(r, 10):+.0f}, 90% {np.percentile(r, 90):+.0f} | says over 15 min too late {100 * (r > 15).mean():.0f}%, over 30: {100 * (r > 30).mean():.0f}%, over an hour too early {100 * (r < -60).mean():.0f}% | no answer from the hours only {none[1]}, only exact missing {none[2]}, both {none[0]} | good all night {allnight} | one minute late costs, middle {np.median(missed):.0f} min')

GROUP = [('Mainz', 'Frankfurt (Main)'), ('Darmstadt', 'Frankfurt (Main)'), ('Gießen', 'Frankfurt (Main)'), ('Heidelberg', 'Mannheim'), ('Bonn', 'Köln'),
         ('Potsdam', 'Berlin'), ('Lübeck', 'Hamburg'), ('Hildesheim', 'Hannover'), ('Augsburg', 'MESA München'), ('Aachen', 'Düsseldorf')]
print('\nten pairs, limit usual + 30: exact last departure (length; the next way home if missed by a minute) / end of the last good hour')
for home, at in GROUP:
    h, a = names.index(home), names.index(at); line = f'{at} to {home}, usual {usual[h, a]:.0f} min: '
    for k, after in ((0, 0), (1, 2), (2, 3)):
        limit = usual[h, a] + 30; t = T[k][h, a]; x = last_exact(t, limit); y = last_hourly(np.concatenate([H[k][h, a, 20:], H[after][h, a, :4]]), limit)
        line += f' {KIND[k][:3]} ' + ('none' if x is None else f'{clock(x)} ({t[x]:.0f}; then home {clock(int(x + 1 + t[min(x + 1, 1799)]))})') + ' / ' + ('none' if y is None else clock(y)) + ';'
    print(line)
