# Does the meeting move away from somebody who joins? And do two groups that agree still agree together?   python3 no_show.py <numbers with list.f32> ../../docs/lists.json
import numpy as np, sys, json; P = sys.argv[1]; r = np.random.default_rng(101); names = [q['name'] for q in json.load(open(sys.argv[2]))['lists'][0]['places']]
A = np.fromfile(P + '/list.f32', np.float32).reshape(49, -1)[:, ::9]; la, lo = np.load(P + '/lat.npy')[::9], np.load(P + '/lon.npy')[::9]; near = lambda t: names[A[:, t].argmin()]
def best(X):
    n = len(X); m = X.mean(0); s = np.sort(X, 0); return m.argmin(), (m * (1 + (2 * np.arange(1, n + 1) - n - 1) @ s / (n * np.maximum(s.sum(0), 1e-6)))).argmin(), (X.max(0) + m * 1e-4).argmin()
for n in (2, 3, 4, 6, 9):
    v = [[], [], []]; top = []
    for _ in range(500):
        g = r.choice(49, n + 1, False); X = A[g]; a, b = best(X[:-1]), best(X)
        for k in range(3): v[k].append(X[-1, b[k]] - X[-1, a[k]])
        top.append((v[1][-1], g, a[1], b[1]))
    print(f'{n} people, one joins: the best place moves away from the new one by over 10 min: ' + ', '.join(f'{x} {100*np.mean(np.array(v[k])>10):4.1f}% (over 30: {100*np.mean(np.array(v[k])>30):4.1f}%)' for k, x in enumerate(('average', 'short and fair', 'longest trip'))), flush=True)
    for d, g, a, b in sorted(top, key=lambda q: -q[0])[:3]: print(f'    {d:3.0f} min further for {names[g[-1]]}, joining', [names[i] for i in g[:-1]], f'| before near {near(a)}', A[g, a].round().astype(int), f'| after near {near(b)}', A[g, b].round().astype(int))
