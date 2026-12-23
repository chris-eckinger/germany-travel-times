# Must one enter how many people come from each place?   python3 how_many_come.py <numbers with list.f32> [places [case 0 to 3]]
import numpy as np, sys; P = sys.argv[1]; T = np.fromfile(P + '/list.f32', np.float32).reshape(49, -1); la, lo = np.load(P + '/lat.npy'), np.load(P + '/lon.npy'); r = np.random.default_rng(41)
if T.shape[1] > 200000: keep = np.arange(0, T.shape[1], 9); T, la, lo = T[:, keep], la[keep], lo[keep]
def views(X, w):
    m = w @ X / w.sum(); o = np.argsort(X, 0); s = np.take_along_axis(X, o, 0); c = w[o]; b = np.cumsum(c, 0) - c / 2      # Gini by weight, as in docs/fairness.js
    return m, m * (1 + (2 * (c * s * b).sum(0) / (w.sum() * np.maximum((c * s).sum(0), 1e-6)) - 1))
sizes = {'1 to 3 each': lambda n: r.integers(1, 4, n), '1 to 10 each': lambda n: r.integers(1, 11, n), 'one place 5, others 1 or 2': lambda n: np.r_[5, r.integers(1, 3, n - 1)], 'mostly 1 to 3, some 10 to 20': lambda n: np.where(r.random(n) < .2, r.integers(10, 21, n), r.integers(1, 4, n))}
for n in ((3, 5, 10, 20, 49) if len(sys.argv) < 3 else (int(sys.argv[2]),)):
    for label, draw in (list(sizes.items()) if len(sys.argv) < 4 else [list(sizes.items())[int(sys.argv[3])]]):
        rows = []
        for _ in range(100 if n < 49 else 60):
            X = T[r.choice(49, n, False)]; w = draw(n).astype(float); rough = np.where(w >= 5, 5., 1.) if w.max() >= 5 else np.where(w >= 3, 3., 1.); row = []
            for v in (0, 1):
                true = views(X, w)[v]; b = true.argmin()
                for g in (np.ones(n), np.sqrt(w), rough): i = views(X, g)[v].argmin(); row += [true[i] - true[b], np.hypot((la[i] - la[b]) * 111.2, (lo[i] - lo[b]) * 70)]
            rows.append(row + [w.max() / w.sum()])
        x = np.array(rows); f = lambda c: f'{np.median(x[:,c]):3.0f} min (over 10 in {100*np.mean(x[:,c]>10):3.0f}%, over 30 in {100*np.mean(x[:,c]>30):3.0f}%)'
        print(f'{n:2d} places, {label:29s} largest {100*np.median(x[:,-1]):3.0f}% | AVERAGE all 1: {f(0)}, rough: {f(4)} | SHORT AND FAIR all 1: {f(6)}, root {f(8)}, rough {f(10)}', flush=True)
