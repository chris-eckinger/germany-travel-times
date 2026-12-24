# How many more homes does accepting ten more minutes bring?   python3 ten_minutes.py <folder of workplaces.c: homes.npy, jobs.npy, m.0 to m.3>
# The 60,000 homes were drawn by residents, so counting them counts residents (one stands for about 1,400).
import sys, numpy as np
P = sys.argv[1]; H = np.load(P + '/homes.npy'); J = np.load(P + '/jobs.npy'); M = np.empty((len(J), 60000), np.float32)
for k in range(4): M[k::4] = np.fromfile(f'{P}/m.{k}', np.float32).reshape(-1, 60000)
r = np.random.default_rng(65); one = 83.6e6 / 60000; big = J[:, 2] > np.quantile(J[:, 2], .75)
def group(size, reach):
    while True:
        a = r.integers(len(J)); d = np.hypot((J[:, 0] - J[a, 0]) * 111.2, (J[:, 1] - J[a, 1]) * 70); near = np.flatnonzero((d > 1) & (d < reach))
        if len(near) >= size - 1: return np.r_[a, r.choice(near, size - 1, False)].astype(int)
def table(title, trips):       # trips: list of (value of every home)
    n = {t: np.median([(v <= t).sum() for v in trips]) * one for t in (20, 30, 40, 50, 60)}; print(f'\n{title}: homes (as residents) within ' + ', '.join(f'{t} min {v / 1000:,.0f} thousand' for t, v in n.items()))
    for t in (20, 30, 40, 50):
        f = np.array([(v <= t + 10).sum() / max((v <= t).sum(), 1) for v in trips if (v <= t).sum() >= 5]); print(f'   {t} to {t + 10} min: times {np.median(f):.1f} (middle half {np.quantile(f, .25):.1f} to {np.quantile(f, .75):.1f}; {len(f)} of {len(trips)} cases)')
table('one workplace', [M[j] for j in range(len(J))])
c = [i for i in range(len(J)) if (np.hypot((J[:, 0] - J[i, 0]) * 111.2, (J[:, 1] - J[i, 1]) * 70) < 10).sum() >= 8]; table('one workplace in a large city', [M[j] for j in c])
for reach in (10, 25):
    G = [group(2, reach) for _ in range(500)]; table(f'two workplaces within {reach} km, the longer trip counts', [M[g].max(0) for g in G])
