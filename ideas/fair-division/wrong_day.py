# Meeting on a weekend, but the map stands on Mon-Thu: python3 wrong_day.py <folder with <kind>/<station>.u16, residents.u32, lat.i32, lon.i32> ../../docs/lists.json
import numpy as np, sys, json, glob
S = sys.argv[1]; r = np.random.default_rng(52); pl = json.load(open(sys.argv[2]))['lists'][0]['places']; ll = np.array([(p['latitude'], p['longitude']) for p in pl]); name = [p['name'] for p in pl]
la, lo = (np.fromfile(f'{S}/{x}.i32', np.int32) / 1e7 for x in ('lat', 'lon')); pop = np.fromfile(S + '/residents.u32', np.uint32).astype(float)
st = np.array([np.argmin(((la - a) * 111) ** 2 + ((lo - b) * 70) ** 2) for a, b in ll]); c = np.unique(np.r_[r.choice(len(pop), 150000, p=pop / pop.sum()), st]); w = np.zeros(24); w[6:10] = 1 / 2; w[10:16] = 1 / 6; w[16:20] = 1 / 2; w /= w.sum()
K = {}
for k in ('weekday', 'saturday', 'sunday'):
    f = sorted(glob.glob(f'{S}/{k}/*.u16'), key=lambda x: int(x[:-4].rsplit('_', 1)[1])); assert len(f) == 49, (k, len(f)); K[k] = np.minimum(np.stack([np.memmap(n, np.uint16, 'r').reshape(-1, 24)[c].astype(np.float32) @ w.astype(np.float32) for n in f]), 1440)
def fair(x): k = len(x); s = np.sort(x, 0); return x.mean(0) * (1 + ((2 * np.arange(k) - k + 1) @ s) / (k * np.maximum(s.sum(0), 1e-6)))
far = np.hypot((ll[:, None, 0] - ll[None, :, 0]) * 111, (ll[:, None, 1] - ll[None, :, 1]) * 70); print(len(c), 'tiles; extra minutes on that day if the place was chosen on Mon-Thu')
for km in (100, 200, 2000):
    for n in (3, 5):
        G = []
        while len(G) < 300:
            q = np.flatnonzero(far[r.integers(49)] <= km)
            if len(q) >= n: G.append(r.choice(q, n, False))
        for view, rule in (('average', lambda x: x.mean(0)), ('short and fair', fair)):
            for k in ('saturday', 'sunday'):
                R = []; W = []
                for g in G:
                    a, b = K['weekday'][g], K[k][g]; i, j = rule(a).argmin(), rule(b).argmin(); R.append([b[:, i].mean() - b[:, j].mean(), b[:, i].max() - b[:, j].max(), (b[:, i] - b[:, j]).max(), b[:, j].mean() - a[:, i].mean(), rule(b)[i] - rule(b)[j], np.hypot((la[c[i]] - la[c[j]]) * 111, (lo[c[i]] - lo[c[j]]) * 70)]); W.append((R[-1][4], [name[z] for z in g], c[i], c[j]))
                R = np.array(R); print(f'{km} km, {n} people, {view}, {k}: by the view itself {np.median(R[:,4]):.1f} middle, {R[:,4].mean():.1f} mean, over 10: {100*(R[:,4]>10).mean():.0f}%, over 20: {100*(R[:,4]>20).mean():.0f}% | average {R[:,0].mean():+.1f} longest {R[:,1].mean():+.1f} | that day itself longer by {np.median(R[:,3]):.0f} | moved over 20 km {100*(R[:,5]>20).mean():.0f}%', max(W, key=lambda t: t[0])[1] if km < 2000 else '')
