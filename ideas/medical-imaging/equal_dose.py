"""python3 equal_dose.py W: one number between "average" and "longest trip": the power mean (radiotherapy: generalised equivalent uniform dose). 400 random groups from the ESN list, "Overall", Monday-Thursday, meeting on any of every 81st tile."""
from common import *
V = field('wf')[:49].astype('f4'); V[V >= 1440] = np.nan; V = V @ WEIGHTS['overall'].astype('f4'); _, first = np.unique(P[:49], return_index=True); V = V[np.sort(first)]; V = V[:, ~np.isnan(V).any(0)]; rng = np.random.default_rng(3)
for size in (3, 5, 10, 20):
    r = {a: [] for a in (1, 2, 3, 4, 6, 8, 12, 99)}
    for _ in range(400):
        g = V[rng.choice(len(V), size, replace=False)]; mean, top = g.mean(0), g.max(0); a0 = mean.argmin()
        for a in r: t = a0 if a == 1 else (top + mean * 1e-4).argmin() if a == 99 else ((g / 100) ** a).mean(0).argmin(); r[a].append((mean[t] - mean[a0], top[a0] - top[t], np.ptp(g[:, t])))
    print(f'{size} people'); full = np.mean(r[99], 0)
    for a, x in r.items(): m = np.mean(x, 0); print(f'  power {a if a < 99 else "longest trip"}: average {m[0]:+.0f} min, longest trip {-m[1]:+.0f} min ({m[1] / full[1]:.0%} of what is possible), shortest to longest {m[2]:.0f}')
