# "Whoever travels longest chooses": python3 farthest_chooses.py <folder of prepare.py with list.f32, lat.npy, lon.npy> ../../docs/lists.json
import numpy as np, sys, json
P, L = sys.argv[1:3]; la, lo = np.load(P + '/lat.npy'), np.load(P + '/lon.npy'); c = [q['name'] for q in json.load(open(L))['lists'][0]['places']]
X = np.minimum(np.fromfile(P + '/list.f32', np.float32).reshape(len(c), -1), 1440); r = np.random.default_rng(51); N = 300
def fair(x): k = len(x); s = np.sort(x, 0); return x.mean(0) * (1 + ((2 * np.arange(k) - k + 1) @ s) / (k * np.maximum(s.sum(0), 1e-6)))
far = lambda i, j: np.hypot((la[i] - la[j]) * 111.2, (lo[i] - lo[j]) * 70)
print(len(c), 'cities; per line', N, 'random groups; middle values; average / longest trip in minutes')
for k in (3, 4, 5, 6, 8):
    G = [r.choice(len(c), k, False) for _ in range(N)]
    for room in (5, 10, 15, 30):
        R = []
        for g in G:
            x = X[g]; m = x.mean(0); b = m.argmin(); f = fair(x).argmin(); q = np.flatnonzero(m <= m[b] + room); y = x[:, q]; w = x[:, b].argmax(); t = q[np.lexsort((m[q], y[w]))[0]]; a = r.integers(k); u = q[np.lexsort((m[q], y[a]))[0]]
            R.append([m[b], x[:, b].max(), m[t], x[:, t].max(), m[f], x[:, f].max(), m[u], x[:, u].max(), (y.max(1) - y.min(1)).max(), x[w, b] - x[w, t], (x[:, t] - x[:, b]).max(), far(b, t)])
        R = np.array(R); z = np.median(R, 0); d = R[:, 1] - R[:, 3]
        print(f'{k} people, up to {room} min more: best average {z[0]:.0f}/{z[1]:.0f} | longest traveller chooses {z[2]:.0f}/{z[3]:.0f} (longest trip shorter by 10+ in {100*(d>=10).mean():.0f}%, longer by 10+ in {100*(d<=-10).mean():.0f}%; saves {z[9]:.0f}, mean {R[:,9].mean():.0f}; most lost by another {z[10]:.0f}) | short and fair {z[4]:.0f}/{z[5]:.0f} | anybody chooses {z[6]:.0f}/{z[7]:.0f} | same average, one person differs by {z[8]:.0f}, 60+ in {100*(R[:,8]>=60).mean():.0f}% | moved over 50 km {100*(R[:,11]>50).mean():.0f}%; means {R[:,0].mean():.0f}/{R[:,1].mean():.0f} {R[:,2].mean():.0f}/{R[:,3].mean():.0f} {R[:,4].mean():.0f}/{R[:,5].mean():.0f}')
