# Who is reached last, and what does it cost to change that?   python3 last_reached.py <folder of workplaces.c>
# Meeting places: the 1,200 drawn places. People: homes drawn by residents. Trips from the meeting place home, Mon-Thu average.
import sys, numpy as np
P = sys.argv[1]; H = np.load(P + '/homes.npy'); J = np.load(P + '/jobs.npy'); M = np.empty((len(J), 60000), np.float32)
for k in range(4): M[k::4] = np.fromfile(f'{P}/m.{k}', np.float32).reshape(-1, 60000)
r = np.random.default_rng(2); M = np.minimum(M, 1440)
print('group | same person last at all places within 5 / 15 / 30 min of the best average (chance) | another person last costs, middle (quarter from) | impossible | last person behind the average of the others at the best place | at the best place where another is last: longest trip changes by')
for reach, name in ((30, 'within 30 km'), (100, 'within 100 km'), (1000, 'all of Germany')):
    for n in (2, 3, 4, 6):
        same = {5: [], 15: [], 30: []}; cost = []; none = 0; behind = []; longest = []
        for _ in range(3000):
            while True:
                p = r.integers(60000); near = np.flatnonzero(np.hypot((H[:, 0] - H[p, 0]) * 111.2, (H[:, 1] - H[p, 1]) * 70) < reach)
                if len(near) > 50: break
            t = M[:, np.r_[p, r.choice(near, n - 1, False)]]; m = t.mean(1); k = m.argmin(); last = t.argmax(1); who = last[k]; behind.append(t[k, who] - np.delete(t[k], who).mean())
            for w in same: same[w].append((last[m <= m[k] + w] == who).all())
            o = last != who
            if o.any(): q = np.where(o, m, 1e9).argmin(); cost.append(m[q] - m[k]); longest.append(t[q].max() - t[k].max())
            else: none += 1; cost.append(np.inf)
        c = np.array(cost); print(f'{n} people {name}: ' + ' / '.join(f'{100 * np.mean(same[w]):.0f}%' for w in same) + f' | {np.median(c):.0f} min ({np.quantile(c, .75):.0f}) | {100 * none / 3000:.0f}% | {np.median(behind):.0f} min | {np.median(longest):+.0f} min')
# question 1: how good is "share of the start + share of the tile + distance"?
hs = r.choice(60000, 8000, False); T = M[:, hs].astype(float); D = np.hypot((J[:, None, 0] - H[None, hs, 0]) * 111.2, (J[:, None, 1] - H[None, hs, 1]) * 70)
L = np.r_[:1200] % 2 == 0; w = (D > 60) & (T < 1200); a, b = np.zeros(1200), np.zeros(8000); knots = np.array([60, 100, 150, 200, 300, 400, 550, 900.]); f = np.interp(D, knots, knots * .9)
for _ in range(30):
    a = np.where(w, T - f - b, 0).sum(1) / w.sum(1); u = w & L[:, None]; b = np.where(u, T - f - a[:, None], 0).sum(0) / np.maximum(u.sum(0), 1)
    R = T - a[:, None] - b; B = np.stack([np.interp(D[::7, ::7][w[::7, ::7]], knots, np.eye(8)[i]) for i in range(8)], 1); f = np.interp(D, knots, np.linalg.lstsq(B, R[::7, ::7][w[::7, ::7]], rcond=None)[0])
test = w & ~L[:, None]; e = np.abs(T - f - a[:, None] - b)[test]; t = T[test]; print(f'\nestimate from two shares and the distance, over 60 km, starts not used for the tiles: middle error {np.median(e):.0f} min, worst tenth from {np.quantile(e, .9):.0f}; within 10% of the true time {100 * np.mean(e < .1 * t):.0f}%, within 5% {100 * np.mean(e < .05 * t):.0f}%')
