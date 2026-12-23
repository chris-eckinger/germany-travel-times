# No place keeps all limits: how close does one come?   python3 nearest_miss.py <numbers of prepare.py> <folder with homes.npy, jobs.npy, m.0 ... from workplaces.c>
import numpy as np, glob, sys
P, F = sys.argv[1:3]; r = np.random.default_rng(31)
def tell(label, cases):
    rows = []; n_all = 0
    for X, L in cases:
        n_all += 1; over = np.maximum(X - L[:, None], 0)
        if (over.sum(0) == 0).any(): continue
        share = over / L[:, None]; broken = (over > 0).sum(0)
        i = over.sum(0).argmin()                                                         # A: fewest minutes too many, all limits together
        few = broken == broken.min(); j = np.where(few, over.sum(0), np.inf).argmin()     # B: first the fewest broken limits, then the fewest minutes
        k = share.sum(0).argmin()                                                        # C: minutes too many measured against the limit
        rows.append((over[:, i].sum(), broken[i], broken[j], over[:, j].sum(), broken[k], over[:, k].sum(), share[:, k].max(), share[:, i].max()))
    v = np.array(rows, float); q = lambda c, p: np.percentile(v[:, c], p)
    print(f'{label:48s} none fits: {100*len(v)/n_all:3.0f}% | A least minutes: {q(0,50):3.0f} too many in all (middle), up to 15 in {100*np.mean(v[:,0]<=15):3.0f}%, up to 30 in {100*np.mean(v[:,0]<=30):3.0f}%, over 60 in {100*np.mean(v[:,0]>60):3.0f}%; one limit broken in {100*np.mean(v[:,1]==1):3.0f}% | B fewest broken: one limit in {100*np.mean(v[:,2]==1):3.0f}%, {q(3,50):3.0f} min | C by share: {q(5,50):3.0f} min, one limit in {100*np.mean(v[:,4]==1):3.0f}%', flush=True)
T = np.fromfile(P + '/times.f32', np.float32).reshape(23, -1)[:18]
for n in (3, 4, 5, 6):
    tell(f'{n} people meet, limits 3 to 6 h', ((T[r.choice(18, n, False)], r.choice((180, 240, 300, 360), n)) for _ in range(100)))
    tell(f'{n} people meet, one 2 h 30, the others 5 h', ((T[r.choice(18, n, False)], np.r_[150, np.full(n - 1, 300)]) for _ in range(100)))
del T
homes, jobs = np.load(F + '/homes.npy'), np.load(F + '/jobs.npy'); H, J = len(homes), len(jobs); parts = len(glob.glob(F + '/m.*')); T = np.empty((J, H), np.float32)
for p in range(parts): T[p::parts] = np.fromfile(f'{F}/m.{p}', np.float32).reshape(-1, H)
km = lambda a, b: np.hypot((a[0] - b[:, 0]) * 111.2, (a[1] - b[:, 1]) * 111.2 * np.cos(np.radians(51)))
def households(apart, family, work, far, number=400):
    made = 0
    while made < number:
        a = r.integers(J); d = km(jobs[a], jobs); who, L = [a], [work]
        if apart:
            near = np.flatnonzero((d >= apart[0]) & (d < apart[1]) & (np.arange(J) != a))
            if not len(near): continue
            who.append(r.choice(near)); L.append(work)
        if family:
            away = np.flatnonzero((d >= family[0]) & (d < family[1]))
            if not len(away): continue
            who.append(r.choice(away)); L.append(far)
        made += 1; yield T[who], np.array(L)
for work in (45, 60):
    tell(f'1 job {work} min, family 100-250 km 4 h', households(None, (100, 250), work, 240))
    for apart in ((0, 15), (15, 30), (30, 60)):
        tell(f'2 jobs {apart[0]}-{apart[1]} km apart, {work} min', households(apart, None, work, 0)); tell(f'2 jobs {apart[0]}-{apart[1]} km apart, {work} min, family 4 h', households(apart, (100, 250), work, 240))
