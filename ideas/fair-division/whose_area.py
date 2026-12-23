# Which of many places is quickest from here, and is it the nearest one?   python3 whose_area.py <numbers with list.f32, residents.u32> ../../docs/lists.json
import numpy as np, sys, json; P = sys.argv[1]; r = np.random.default_rng(161); c = json.load(open(sys.argv[2]))['lists'][0]['places']; names = [q['name'] for q in c]
T = np.fromfile(P + '/list.f32', np.float32).reshape(49, -1)[:, ::3]; la, lo, w = np.load(P + '/lat.npy')[::3], np.load(P + '/lon.npy')[::3], np.fromfile(P + '/residents.u32', np.uint32)[::3].astype(float)
D = np.stack([np.hypot((la - q['latitude']) * 111.2, (lo - q['longitude']) * 111.2 * np.cos(np.radians(la))) for q in c]); share = lambda x: 100 * w[x].sum() / w.sum()
X = np.array([[np.hypot((a['latitude'] - b['latitude']) * 111.2, (a['longitude'] - b['longitude']) * 70) for b in c] for a in c]); keep = []
for i in range(49):
    if all(X[i, j] > 8 for j in keep): keep.append(i)                                      # one place per city
print(len(keep), 'cities')
def show(k, label):
    t, d = T[k], D[k]; q, n = t.argmin(0), d.argmin(0); at = np.arange(t.shape[1]); loss = t[n, at] - t[q, at]
    return [share(q != n), share(loss > 10), share(loss > 30), np.average(t[q, at], weights=w), np.average(loss[loss > 10], weights=w[loss > 10]) if (loss > 10).any() else 0]
print('all: nearest is not quickest %.0f%% of residents, over 10 min lost %.0f%%, over 30 min %.0f%%; mean time to the quickest %.0f min, mean loss where over 10: %.0f' % tuple(show(np.array(keep), '')))
for m in (3, 5, 10, 20): v = np.array([show(r.choice(keep, m, False), '') for _ in range(40)]).mean(0); print(f'{m:2d} random ones: ' + 'not quickest %.0f%%, over 10 min %.0f%%, over 30 min %.0f%%; quickest %.0f min, loss %.0f' % tuple(v), flush=True)
