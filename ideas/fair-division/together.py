# How long a group can be together on one day: nobody leaves home before 8, everybody is home by 22. Against the average and the longest trip.
#   python3 together.py <folder with the hourly files> ; from/<station>.u16 and to/<station>.u16 as collect_times.js writes them (24 minutes per tile)
import numpy as np, itertools, sys, os
S = sys.argv[1]; names = ['Hamburg','Berlin','Koeln','Muenchen','Meschede','Goerlitz','Freiburg','Frankfurt','Leipzig','Stuttgart','Muenster','Kassel']
pop = np.fromfile(S + '/residents.u32', np.uint32); keep = np.flatnonzero(pop > 0); pop = pop[keep]
START, HOME = 8, 22
out, back, avg = {}, {}, {}
w = np.zeros(24); w[6:10] = 1/2; w[10:16] = 1/6; w[16:20] = 1/2; w /= w.sum()
for n in names:
    f = np.fromfile(f'{S}/from/{n}.u16', np.uint16).reshape(-1, 24)[keep]; t = np.fromfile(f'{S}/to/{n}.u16', np.uint16).reshape(-1, 24)[keep]
    out[n] = START * 60 + (f[:, START - 1].astype(np.float32) + f[:, START]) / 2                         # start at 8:00 sharp: halfway between the hourly means before and after
    leave = np.full(len(keep), -1e4, np.float32)                                     # the latest departure, in steps of 5 minutes, that is home in time
    for q in range(START * 60, HOME * 60, 5):
        p = (q - 30) / 60; h = int(p); x = t[:, h] * (1 - p + h) + t[:, min(h + 1, 23)] * (p - h); leave[q + x <= HOME * 60] = q
    back[n] = leave; avg[n] = (f @ w).astype(np.float32)
rng = np.random.default_rng(3)
for n in (2, 3, 4, 6):
    every = list(itertools.combinations(names, n)); chosen = [every[i] for i in rng.permutation(len(every))[:60]]; rows = []
    for g in chosen:
        A = np.stack([out[x] for x in g]).max(0); B = np.stack([back[x] for x in g]).min(0); together = np.maximum(0, B - A) / 60
        T = np.stack([avg[x] for x in g]); m = T.mean(0); fair = m + sum(np.abs(T[i] - T[j]) for i in range(n) for j in range(i)) / n**2; top = T.max(0)
        best = together.max(); at = [together[k.argmin()] for k in (m, fair, top)]
        some = together > 0; c = np.corrcoef(together[some], top[some])[0, 1] if some.sum() > 99 else np.nan
        t2 = np.where(together >= best - .01)[0]; k = t2[m[t2].argmin()]
        rows.append([best, *at, m[k] - m.min(), top[k] - top.min(), c, 100 * pop[some].sum() / pop.sum(), best == 0])
    r = np.array(rows, float); d = np.nanmedian(r, 0)
    print(f'{n} places, {len(chosen)} groups: hours together, medians: best tile {d[0]:.1f}, at best average {d[1]:.1f}, at short and fair {d[2]:.1f}, at shortest longest trip {d[3]:.1f}; '
          f'its average {d[4]:.0f} min, its longest trip {d[5]:.0f} min above the best; correlation with longest trip {d[6]:.2f}; residents with any time together {d[7]:.0f}%; no tile at all: {int(r[:,8].sum())}')
    print('   groups that lose more than 1 h together: at best average %d%%, short and fair %d%%, shortest longest trip %d%%' % tuple(100 * np.mean(r[:, 0] - r[:, i] > 1) for i in (1, 2, 3)))
