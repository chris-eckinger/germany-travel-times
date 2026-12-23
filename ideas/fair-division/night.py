# How late can people stay? The way home in the night, by kind of day. A night runs from 18 h of one kind of day to 6 h of the next.
# python3 night.py <folder with <kind>/<station>.u16, times TO the stations of the list, residents.u32> ../../docs/lists.json
import numpy as np, sys, json, glob
S = sys.argv[1]; r = np.random.default_rng(5); pl = json.load(open(sys.argv[2]))['lists'][0]['places']; ll = np.array([(p['latitude'], p['longitude']) for p in pl])
pop = np.fromfile(S + '/residents.u32', np.uint32).astype(float); la, lo = (np.fromfile(f'{S}/{x}.i32', np.int32) / 1e7 for x in ('lat', 'lon'))
st = np.array([np.argmin(((la - a) * 111) ** 2 + ((lo - b) * 70) ** 2) for a, b in ll]); c = np.unique(np.r_[r.choice(len(pop), 50000, p=pop / pop.sum()), st]); at = np.searchsorted(c, st)
def load(kind):
    f = sorted(glob.glob(f'{S}/{kind}/*.u16'), key=lambda x: int(x[:-4].rsplit('_', 1)[1])); assert len(f) == 49, (kind, len(f))
    return np.stack([np.array(np.memmap(n, np.uint16, 'r').reshape(-1, 24)[c], np.float32) for n in f])
K = {k: load(k) for k in ('weekday', 'friday', 'saturday', 'sunday')}
NIGHTS = {'Mon-Thu': ('weekday', 'weekday'), 'Fri to Sat': ('friday', 'saturday'), 'Sat to Sun': ('saturday', 'sunday'), 'Sun to Mon': ('sunday', 'weekday')}
w = np.zeros(24); w[6:10] = 1 / 2; w[10:16] = 1 / 6; w[16:20] = 1 / 2; w /= w.sum(); day = K['weekday'] @ w
far = np.hypot((ll[:, None, 0] - ll[None, :, 0]) * 111, (ll[:, None, 1] - ll[None, :, 1]) * 70); N = {k: np.concatenate([K[a][..., 18:], K[b][..., :6]], -1) for k, (a, b) in NIGHTS.items()}   # person, tile, 18 h ... 5 h
def last(X, most):   # the last hour of departure, 18 to 29, from which the way home still takes at most `most` minutes, without a gap before it
    ok = X <= most; return 17 + np.cumprod(ok, -1).sum(-1)
near = day <= 90
print('minutes longer than the average of the day (Mon-Thu), tiles within 90 min of a place, middle, by hour of departure')
for k, X in N.items(): print(f'  {k:11s}', ' '.join(f'{(h + 18) % 24:02d}h {np.median((X[..., h] - day)[near]):4.0f}' for h in range(12)))
print('last hour from which the way home takes at most 30 min more than by day: share of pairs that can still leave in that hour')
for k, X in N.items(): z = last(X, (day + 30)[..., None])[near]; print(f'  {k:11s}', ' '.join(f'{h % 24:02d}h {100 * np.mean(z >= h):3.0f}%' for h in range(20, 30)))
def short_and_fair(d): n = len(d); return d.mean(0) + sum(np.abs(d[i] - d[j]) for i in range(n) for j in range(n)) / (2 * n * n)   # = average x (1 + Gini)
def groups(n, km):
    while True:
        q = np.flatnonzero(far[r.integers(49)] <= km)
        if len(q) >= n: return r.choice(q, n, False)
for km, most in ((60, 90), (100, 120), (200, 180)):
    for n in (3, 4):
        G = [groups(n, km) for _ in range(200)]
        for k, X in N.items():
            out = []
            for g in G:
                z = last(X[g], most).min(0); d = day[g]; q = short_and_fair(d); i = q.argmin()
                e = z.max(); j = np.where(z == e, q, np.inf).argmin(); out.append((z[i], e, q[j] - q[i], z[at[g]].max()))
            o = np.array(out); print(f'{n} within {km} km, home in {most} min, {k:11s} last hour at the usual place: 22 h or later {100*np.mean(o[:,0]>=22):3.0f}%, 23 {100*np.mean(o[:,0]>=23):3.0f}%, 0 h {100*np.mean(o[:,0]>=24):3.0f}%, 1 h {100*np.mean(o[:,0]>=25):3.0f}%'
                  f' | best place: {100*np.mean(o[:,1]>=22):3.0f}, {100*np.mean(o[:,1]>=23):3.0f}, {100*np.mean(o[:,1]>=24):3.0f}, {100*np.mean(o[:,1]>=25):3.0f}% | an hour or more gained {100*np.mean(o[:,1]>o[:,0]):3.0f}%, two or more {100*np.mean(o[:,1]>o[:,0]+1):3.0f}%, costs then {np.median(o[o[:,1]>o[:,0]][:,2]) if (o[:,1]>o[:,0]).any() else 0:.0f} min')
# One picture for both: hours together = from the arrival of the last one (all leave at 18:00) to the earliest last departure from which the way home stays within the limit. Read in 5-minute steps on a straight line between the hours.
if len(sys.argv) > 3:   # third argument: folder with the times FROM the stations, Mon-Thu, used for every kind of day
    f = sorted(glob.glob(sys.argv[3] + '/*.u16'), key=lambda x: int(x[:-4].rsplit('_', 1)[1])); assert len(f) == 49
    F = np.stack([np.array(np.memmap(n, np.uint16, 'r').reshape(-1, 24)[c][:, 17:19], np.float32).mean(-1) for n in f]); arrive = 18 + F / 60
    def leave(X, most):   # hours; the first time the way home becomes longer than the limit, at the latest 1 h
        z = np.full(X.shape[:2], 18., np.float32); on = np.ones(X.shape[:2], bool)
        for t in np.arange(18.5, 25.01, 1 / 12):
            h = min(int(t - 18.5), 10); p = t - 18.5 - h; on &= X[..., h] * (1 - p) + X[..., h + 1] * p <= most; z[on] = t
        return z
    print('\nhours together, all leave home at 18:00, 1 h at the latest: middle at the usual place / best place | usual place over 1 h short')
    for km, most in ((60, 90), (100, 120), (200, 180)):
        E = {k: leave(X, most) for k, X in N.items() if k != 'Sun to Mon'}
        for n in (2, 3, 4, 6):
            G = [groups(n, km) for _ in range(300)]; row = []
            for k, Z in E.items():
                o = []
                for g in G:
                    d = day[g]; q = short_and_fair(d); y = Z[g].min(0) - arrive[g].max(0); i = q.argmin(); j = y.argmax()
                    good = np.flatnonzero(y >= y.max() - .25); j = good[q[good].argmin()]; o.append((max(y[i], 0), max(y[j], 0), q[j] - q[i]))
                o = np.array(o); s = o[:, 1] - o[:, 0] > 1; row.append(f'{k}: {np.median(o[:,0]):.1f} / {np.median(o[:,1]):.1f} | {100*s.mean():2.0f}% (then {np.median(o[s,2]) if s.any() else 0:.0f} min more on the way)')
            print(f'  {n} within {km} km, home in {most} min  ', '   '.join(row))
