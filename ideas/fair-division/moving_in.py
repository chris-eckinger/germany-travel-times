# Moving in together: your place, my place, or a third one?   python3 moving_in.py <folder with homes.npy, jobs.npy, m.0 ... from workplaces.c>
# Everybody lives up to 60 minutes from work (a home drawn by residents); the couples are sorted by how far the two workplaces lie apart. A third place is one of the 60,000 drawn homes.
import numpy as np, glob, sys
F = sys.argv[1]; H, J = np.load(F + '/homes.npy'), np.load(F + '/jobs.npy'); n = len(glob.glob(F + '/m.*')); T = np.empty((len(J), len(H)), np.float32)
for p in range(n): T[p::n] = np.fromfile(f'{F}/m.{p}', np.float32).reshape(-1, len(H))
r = np.random.default_rng(23); km = lambda a, b: np.hypot((a[..., 0] - b[..., 0]) * 111.2, (a[..., 1] - b[..., 1]) * 70)
def couples(low, high, number=3000):
    out = []
    while len(out) < number:
        a, b = r.integers(len(J), size=2); d = km(J[a], J[b])
        if a == b or not low <= d < high: continue
        own = [np.flatnonzero((T[j] <= 60) & (T[j] >= 10)) for j in (a, b)]
        if min(map(len, own)) < 5: continue
        x, y = r.choice(own[0]), r.choice(own[1]); ta, tb = T[a], T[b]
        before = np.array([ta[x], tb[y]]); mine, yours = np.array([ta[x], tb[x]]), np.array([ta[y], tb[y]])
        s = ta + tb; more = np.maximum(ta - before[0], tb - before[1]); t = s.argmin(); m = more.argmin()          # t: least together, m: the largest extra time as small as possible
        fair = (s / 2 + abs(ta - tb) / 4).argmin()                                       # what "Short and fair" shows as best, with the two workplaces entered
        keep = min(mine.sum(), yours.sum()); even = np.flatnonzero(s <= keep); e = even[more[even].argmin()]        # e: together no longer than the better of the two homes, burden shared best
        out.append((before.sum(), mine.sum(), yours.sum(), s[t], s[m], s[e], max(mine - before), max(yours - before), more[t], more[m], more[e], more[fair], s[fair]))
    return np.array(out)
for low, high in ((10, 30), (30, 60), (60, 100), (100, 200)):
    c = couples(low, high); q = np.median; better = np.minimum(c[:, 1], c[:, 2]); extra = np.minimum(c[:, 6], c[:, 7])
    print(f'workplaces {low}-{high} km apart, {len(c)} couples. Both trips together today {q(c[:,0]):.0f} min, in the better of the two homes {q(better):.0f}, best third place {q(c[:,3]):.0f} (saves {q(better-c[:,3]):.0f}; over 20 min for {(better-c[:,3]>20).mean():.0%})')
    print(f'   who gives most: better home +{q(np.where(c[:,1]<c[:,2],c[:,6],c[:,7])):.0f} min one way, least together +{q(c[:,8]):.0f}, together no longer than the better home but shared +{q(c[:,10]):.0f}, most even +{q(c[:,9]):.0f}')
    print(f'   "Short and fair": who gives most +{q(c[:,11]):.0f}, together {q(c[:,12]):.0f} min; no longer together than the better home for {(c[:,12]<=better).mean():.0%}, less for the one who gives most than there for {(c[:,11]<np.where(c[:,1]<c[:,2],c[:,6],c[:,7])).mean():.0%}')
    for lim in (15, 30): print(f'   nobody more than {lim} min longer: in one of the two homes {(extra<=lim).mean():.0%}, in some third place {(c[:,9]<=lim).mean():.0%}')
    print(f'   the wrong one of the two homes costs {q(abs(c[:,1]-c[:,2])):.0f} min more')
