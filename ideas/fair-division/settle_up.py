# Meet where the average is lowest and settle the difference otherwise (share the tickets, bring the cake), or meet at a fairer place?   python3 settle_up.py <numbers with list.f32> ../../docs/lists.json
import numpy as np, sys, json; P = sys.argv[1]; r = np.random.default_rng(171); names = [{'MESA München': 'München', 'TU Dresden': 'Dresden', 'Nürnberg-Erlangen-Fürth': 'Nürnberg'}.get(q['name'], q['name']) for q in json.load(open(sys.argv[2]))['lists'][0]['places']]
A = np.fromfile(P + '/list.f32', np.float32).reshape(49, -1)[:, ::9]
def places(X):
    n = len(X); m = X.mean(0); s = np.sort(X, 0); return m.argmin(), (m * (1 + (2 * np.arange(1, n + 1) - n - 1) @ s / (n * np.maximum(s.sum(0), 1e-6)))).argmin(), (X.max(0) + m * 1e-4).argmin(), (np.where(X.max(0) - X.min(0) <= 15, m, 1e9)).argmin()
for n in (2, 3, 4, 6, 10):
    v = []
    for _ in range(500):
        X = A[r.choice(49, n, False)]; t = places(X); m = X.mean(0); x = X[:, t[0]]; v.append([m[t[0]]] + [m[k] - m[t[0]] for k in t[1:]] + [x.max() - x.min(), np.abs(x - x.mean()).sum() / 2 / n] + [X[:, t[1]].max() - X[:, t[1]].min(), (X[:, t[3]] > x).all()])
    v = np.array(v); a = v.mean(0); print(f'{n:2d} people: best average {a[0]:3.0f} min; more per person at short and fair {a[1]:3.0f}, at the shortest longest trip {a[2]:3.0f}, where all within 15 min of each other {np.median(v[:,3]):4.0f} (middle); at the best average longest minus shortest {a[4]:3.0f}, to settle {a[5]:3.0f} per person; short and fair: longest minus shortest {a[6]:3.0f}; where all are alike everybody travels longer than at the best average: {100*a[7]:3.0f}%', flush=True)
for f in (['Hamburg', 'Köln', 'München'], ['Berlin', 'Stuttgart', 'Köln'], ['Hamburg', 'Dresden', 'Frankfurt (Main)', 'München']):
    X = A[[names.index(q) for q in f]]; print(', '.join(f)); [print('   ', l, 'near', names[A[:, k].argmin()], X[:, k].round().astype(int).tolist(), 'average', round(float(X[:, k].mean()))) for l, k in zip(('best average  ', 'short and fair', 'longest trip  ', 'all alike     '), places(X))]
