# One member moves further out, past the old home on the same line: does the best place change?   python3 further_out.py <numbers with list.f32> ../../docs/lists.json
import numpy as np, sys, json; P = sys.argv[1]; r = np.random.default_rng(121); names = [q['name'] for q in json.load(open(sys.argv[2]))['lists'][0]['places']]
F = np.fromfile(P + '/list.f32', np.float32).reshape(49, -1); la, lo = np.load(P + '/lat.npy'), np.load(P + '/lon.npy'); home = F.argmin(1); C = F[:, home]; A = F[:, ::9]; del F; short = lambda n: {'MESA München': 'München', 'TU Dresden': 'Dresden', 'Nürnberg-Erlangen-Fürth': 'Nürnberg'}.get(n, n)
def best(X):
    n = len(X); m = X.mean(0); s = np.sort(X, 0); return m.argmin(), (m * (1 + (2 * np.arange(1, n + 1) - n - 1) @ s / (n * np.maximum(s.sum(0), 1e-6)))).argmin(), (X.max(0) + m * 1e-4).argmin()
for n in (3, 5):
    v = []; show = []
    for _ in range(40000):
        g = r.choice(49, n + 1, False); a, b, rest = g[0], g[1], g[2:]
        if not 45 <= C[b, a] <= 180: continue                                              # b lives 45 min to 3 h beyond a ...
        if np.abs(C[b, rest] - C[b, a] - C[a, rest]).max() > 15: continue                  # ... and for all others a lies on the way
        o, w = best(A[np.r_[a, rest]]), best(A[np.r_[b, rest]]); X = A[np.r_[b, rest]]
        gap = [np.hypot((la[::9][o[k]] - la[::9][w[k]]) * 111.2, (lo[::9][o[k]] - lo[::9][w[k]]) * 70) for k in range(3)]; v.append(gap + [C[b, a]])
        if short(names[a]) in ('Hamburg', 'München', 'Berlin', 'Köln', 'Hannover', 'Stuttgart', 'Frankfurt (Main)', 'Dresden', 'Nürnberg'): show.append((gap[0], -gap[1], [short(names[i]) for i in g], [short(names[A[:, t].argmin()]) for t in o + w], C[b, a].round()))
        if len(v) == 400: break
    v = np.array(v); print(f'{n} people, {len(v)} cases, further out by {np.median(v[:,3]):.0f} min (middle)')
    for k, x in enumerate(('average', 'short and fair', 'longest trip')): print(f'    {x:14s}: place moves by under 5 km in {100*np.mean(v[:,k]<5):3.0f}%, by over 50 km in {100*np.mean(v[:,k]>50):3.0f}%; middle {np.median(v[:,k]):.0f} km')
    for s in sorted(show, key=lambda s: s[:2])[:6]: print('      ', s)
