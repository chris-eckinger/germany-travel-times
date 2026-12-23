"""python3 where_time_goes.py W STATIONS TILES GOAL_TILE POINTS...: at which part of the way does the time go (pullback along an artery)? POINTS from whole_trip.c with POINTS=file; way measured straight from stop to stop."""
import numpy as np, sys
from common import tiles
F = sys.argv[2] + '/'; la, lo = (np.fromfile(F + n, '<i4') / 1e7 for n in ('latitude_e7', 'longitude_e7')); xy = np.c_[la * 110.6, lo * 111.3 * np.cos(np.radians(51))]; T = tiles(); home = np.loadtxt(sys.argv[3], int)
off, txt = np.fromfile(F + 'name_offsets', '<u4'), open(F + 'names_utf8', 'rb').read(); name = lambda i: txt[off[i]:off[i + 1]].decode()
def trips(file, goal):
    b = np.fromfile(file, '<i4'); i = 0
    while i < len(b):
        assert b[i] == -9; q, hour = b[i + 1], b[i + 2]; i += 4; t, p, who = [], [], []
        while i < len(b) and b[i] != -9: s = b[i]; t.append(b[i + 1] / 60); p.append(T[goal] if s == -1 else T[home[q]] if s == -2 else xy[s]); who.append(s); i += 2
        yield q, hour, np.array(t[::-1]), np.array(p[::-1]), who[::-1]
if __name__ == '__main__':
    R, show = [], []
    for g, f in zip(sys.argv[4::2], sys.argv[5::2]):
        for q, hour, t, p, who in trips(f, int(g)):
            d = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]; D, all_ = d[-1], t[-1]
            if D < 20 or all_ < 30: continue
            s = np.linspace(0, D, 401); lo_, hi = np.interp(s, d + np.arange(len(d)) * 1e-9, t), None; hi = np.array([t[np.searchsorted(d, x, 'right') - 1] if x >= D else np.interp(x, d + np.arange(len(d)) * 1e-9, t) for x in s])
            part = np.sort(np.diff(np.r_[0, lo_[1:-1], all_]))[::-1]; half = (np.searchsorted(np.cumsum(part), all_ / 2) + 1) / len(part)   # share of the way that eats half of the time
            first = np.interp(min(10, D / 2), d + np.arange(len(d)) * 1e-9, t); last = all_ - np.interp(D - min(10, D / 2), d + np.arange(len(d)) * 1e-9, t)
            w = np.interp(np.minimum(d + D / 10, D), d + np.arange(len(d)) * 1e-9, t); k = int(np.argmax(w - t)); R.append((all_, D, half, first / all_, last / all_, (w[k] - t[k]) / all_, d[k] / D)); show.append((g, q, hour))
    R = np.array(R); print(len(R), 'trips'); quart = lambda v: ' / '.join(f'{100 * x:.0f}' for x in np.quantile(v, [.1, .5, .9]))
    print('hours | trips | way that takes half the time, % | first 10 km, % of the time (10 km = % of the way) | last 10 km | slowest tenth of the way, % of the time | it starts in the first fifth / the last three tenths')
    for a, b in ((.5, 1), (1, 2), (2, 3), (3, 4), (4, 6), (6, 12)):
        r = R[(R[:, 0] >= 60 * a) & (R[:, 0] < 60 * b)]; print(f'{a}-{b} | {len(r)} | {quart(r[:, 2])} | {quart(r[:, 3])} ({100 * np.median(10 / r[:, 1]):.0f}) | {quart(r[:, 4])} | {quart(r[:, 5])} | {np.mean(r[:, 6] < .2):.0%} / {np.mean(r[:, 6] > .7):.0%}')
    # is "how long until 15 km from home" a figure of the home, whatever the goal?
    away = {}
    for g, f in zip(sys.argv[4::2], sys.argv[5::2]):
        for q, hour, t, p, who in trips(f, int(g)):
            far = np.hypot(*(p - p[0]).T); k = int(np.argmax(far >= 15))
            if far[-1] >= 40 and k: away[q, hour, g] = t[k - 1] + (t[k] - t[k - 1]) * (15 - far[k - 1]) / (far[k] - far[k - 1]), t[-1]
    pairs = [(away[a], away[b]) for a in away for b in away if a[:2] == b[:2] and a[2] < b[2]]; x = np.array([(a[0], b[0], a[1], b[1]) for a, b in pairs])
    from scipy.stats import spearmanr
    print(f'{len(x)} pairs of goals from one home: 15 km away after {quart(np.r_[x[:, 0], x[:, 1]] / 100)} min; order agreement {spearmanr(x[:, 0], x[:, 1])[0]:.2f}, within 5 min {np.mean(abs(x[:, 0] - x[:, 1]) <= 5):.0%}, within 10 min {np.mean(abs(x[:, 0] - x[:, 1]) <= 10):.0%}')
    rng = np.random.default_rng(1); i, j = rng.integers(0, len(x), (2, 40000)); near = (abs(x[i, 2] - x[j, 2]) <= 10) & (i != j); e = abs(x[i, 0] - x[j, 0])[near]; print(f'two homes with the same total time (within 10 min): 15 km away {quart(e / 100)} min apart')
    noon = {q: {} for q, h, g in away}
    for (q, h, g), v in away.items(): noon[q][h, g] = v[0]
    y = np.array([(v[0, g], v[1, g]) for v in noon.values() for g in sys.argv[4::2] if (0, g) in v and (1, g) in v]); print(f'there by 12 against by 18 h: order agreement {spearmanr(y[:, 0], y[:, 1])[0]:.2f}, within 5 min {np.mean(abs(y[:, 0] - y[:, 1]) <= 5):.0%}')
