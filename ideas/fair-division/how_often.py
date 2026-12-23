# Homes for a frequent short trip and a rare long one: does it matter how the weights are meant?
# python3 how_often.py <numbers of prepare.py, with list.f32 of cases.py> ../../docs/lists.json
import numpy as np, sys, json
P = sys.argv[1]; r = np.random.default_rng(3); pop = np.fromfile(P + '/residents.u32', np.uint32).astype(float); la, lo = np.load(P + '/lat.npy'), np.load(P + '/lon.npy')
pl = json.load(open(sys.argv[2]))['lists'][0]['places']; ll = np.array([(p['latitude'], p['longitude']) for p in pl]); L = np.fromfile(P + '/list.f32', np.float32).reshape(49, -1)
st = np.array([np.argmin(((la - a) * 111) ** 2 + ((lo - b) * 70) ** 2) for a, b in ll]); c = np.unique(np.r_[r.choice(len(pop), 80000, p=pop / pop.sum()), st]); X = L[:, c]
D = L[:, st]; D = (D + D.T) / 2; at = np.searchsorted(c, st); q = c.size // 100          # best hundredth of the drawn tiles = about 1% of the residents
CASES = {'job 5x, second job 5x, family 1x a week': ((5, 5, 1), (20, 60), (90, 240)), 'job 5x, second job 3x, family 1x a week': ((5, 3, 1), (20, 60), (90, 240)), 'job 5x, second job 5x, family 1x a month': ((5, 5, .25), (20, 60), (90, 240)),
         'job 5x, second job 5x, 60 to 150 min apart, family 1x a week': ((5, 5, 1), (60, 150), (60, 240)), 'job 2x, second job 3x, 60 to 150 min apart, family 1x a week': ((2, 3, 1), (60, 150), (60, 240))}
RULES = {'how often': lambda f, t: f @ t, 'all the same': lambda f, t: t.sum(0), 'root of how often': lambda f, t: np.sqrt(f) @ t, 'how often, long trips count more (power 1.5)': lambda f, t: f @ t ** 1.5,
         'how often, long trips count less (power 0.7)': lambda f, t: f @ t ** .7, 'how often, 60 min at most for 3x and more': lambda f, t: f @ t + 1e3 * f[f >= 3] @ np.maximum(t[f >= 3] - 60, 0)}
for name, (f, near, away) in CASES.items():
    f = np.array(f, float); got = {k: [] for k in RULES}
    for _ in range(300):
        while True:
            a, b, z = r.choice(49, 3, False)
            if near[0] <= D[a, b] <= near[1] and away[0] <= min(D[a, z], D[b, z]) <= away[1]: break
        t = X[[a, b, z]]; ref = np.argpartition(RULES['how often'](f, t), q)[:q]
        for k, g in RULES.items():
            s = g(f, t); i = s.argmin(); top = np.argpartition(s, q)[:q]
            got[k].append([*t[:, i], f @ t[:, i] * 2 / 60, min(X[a, i], X[b, i]) <= 15, X[z, i] <= 15, np.intersect1d(ref, top).size / q, (f @ t[:, i] - (f @ t).min()) * 2 / 60])
    print('\n' + name)
    for k, v in got.items():
        v = np.array(v); m = np.median(v[:, :4], 0); print(f'  {k:46s} job {m[0]:3.0f}, second {m[1]:3.0f}, family {m[2]:3.0f} min; {m[3]:4.1f} h a week | home within 15 min of a job {100*v[:,4].mean():3.0f}%, of the family {100*v[:,5].mean():3.0f}% | best 1% shared {100*v[:,6].mean():3.0f}% | more hours a week than needed: mean {v[:,7].mean():.1f}, highest tenth from {np.quantile(v[:,7], .9):.1f}')
