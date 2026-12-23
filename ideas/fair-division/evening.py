# An evening together: leave home at 18:00, be home by midnight. Does the usual average lead to a place where everybody can stay long enough?
# python3 evening.py <folder with from/*.u16 and to/*.u16 of the list, lat.i32, lon.i32, residents.u32> ../../docs/lists.json
import numpy as np, sys, json, glob, os
S = sys.argv[1]; r = np.random.default_rng(7); pop = np.fromfile(S + '/residents.u32', np.uint32).astype(float); la, lo = (np.fromfile(f'{S}/{x}.i32', np.int32) / 1e7 for x in ('lat', 'lon'))
pl = json.load(open(sys.argv[2]))['lists'][0]['places']; f = sorted(glob.glob(S + '/from/*.u16'), key=lambda x: int(x[:-4].rsplit('_', 1)[1])); assert len(f) == 49
ll = np.array([(p['latitude'], p['longitude']) for p in pl]); far = np.hypot((ll[:, None, 0] - ll[None, :, 0]) * 111, (ll[:, None, 1] - ll[None, :, 1]) * 70)
c = np.unique(np.r_[r.choice(len(pop), 60000, p=pop / pop.sum()), [np.argmin((la - a) ** 2 + ((lo - b) * .63) ** 2) for a, b in ll]])   # tiles drawn by residents, and the cities
read = lambda n: np.array(np.memmap(n, np.uint16, 'r').reshape(-1, 24)[c], np.float32)
F = np.stack([read(n) for n in f]); B = np.stack([read(n.replace('/from/', '/to/')) for n in f])         # person, tile, hour of departure
w = np.zeros(24); w[6:10] = 1 / 2; w[10:16] = 1 / 6; w[16:20] = 1 / 2; w /= w.sum()                        # the average of the page
day, back = F @ w, B @ w
START, HOME = 18, 24
arrive = START * 60 + (F[..., START - 1] + F[..., START]) / 2                                             # leaving at 18:00 sharp: halfway between the hourly means
leave = np.full(day.shape, -1e4, np.float32)                                                              # the latest departure that is home in time
for q in range(START * 60, HOME * 60, 5):
    p = (q - 30) / 60; h = int(p); x = B[..., h] * (1 - p + h) + B[..., min(h + 1, 23)] * (p - h); leave[q + x <= HOME * 60] = q
def sf(X): n = len(X); return ((2 * np.arange(n) + 1) / n ** 2) @ np.sort(X, 0)
print('way home against the average of the day, minutes longer (median over people and tiles within 2 h):', {h: int(np.median((B[..., h] - back)[back < 120])) for h in (18, 20, 21, 22, 23)})
for km in (60, 100, 200):
    for n in (2, 3, 4, 6):
        out = []
        for _ in range(200):
            while True:
                near = np.flatnonzero(far[r.integers(49)] <= km)
                if len(near) >= n: break
            g = r.choice(near, n, False); hours = (leave[g].min(0) - arrive[g].max(0)) / 60
            pick = [sf(day[g]), sf((F[g] + B[g])[..., 16:20].mean(-1)), sf(F[g][..., 17:19].mean(-1) + B[g][..., 21:23].mean(-1)), -hours]
            k = [int(q.argmin()) for q in pick]; out.append([max(hours[i], 0) for i in k] + [day[g][:, i].mean() for i in k])
        o = np.array(out); print(f'{n} people within {km} km: hours together, middle: day average {np.median(o[:,0]):.1f}, evening hours {np.median(o[:,1]):.1f}, there 17-19 and back 21-23 {np.median(o[:,2]):.1f}, best {np.median(o[:,3]):.1f} | '
            f'over 1 h short of the best: {100*np.mean(o[:,3]-o[:,0]>1):.0f}%, {100*np.mean(o[:,3]-o[:,1]>1):.0f}%, {100*np.mean(o[:,3]-o[:,2]>1):.0f}% | under 2 h: {100*np.mean(o[:,0]<2):.0f}%, {100*np.mean(o[:,2]<2):.0f}%, best {100*np.mean(o[:,3]<2):.0f}% | average way {o[:,4].mean():.0f}, {o[:,5].mean():.0f}, {o[:,6].mean():.0f}, {o[:,7].mean():.0f}')
