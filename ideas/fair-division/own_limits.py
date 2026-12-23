# Everybody names the longest trip they accept.   python3 own_limits.py <numbers of prepare.py>
import numpy as np, sys; P = sys.argv[1]
T = np.fromfile(P + '/times.f32', np.float32).reshape(23, -1)[:18]; names = open(P + '/order').read().split()[:18]; r = np.random.default_rng(3)
def fair(X): x = np.sort(X, 0); n = len(x); s = x.sum(0); g = 2 * (np.arange(1, n + 1)[:, None] * x).sum(0) / (n * np.maximum(s, 1e-6)) - (n + 1) / n; return s / n * (1 + g)
for n in (3, 4, 5, 6):
    for label, choice in (('limits 3, 4, 5 or 6 h', (180, 240, 300, 360)), ('one 2 h 30, the others 5 h', None)):
        rows = []
        for _ in range(100):
            X = T[r.choice(18, n, False)]; L = r.choice(choice, n) if choice else np.r_[150, np.full(n - 1, 300)]
            ok = (X <= L[:, None]).sum(0); a, f, t = X.mean(0).argmin(), fair(X).argmin(), X.max(0).argmin(); good = ok == n
            cost = X.mean(0)[good].min() - X.mean(0).min() if good.any() else np.nan
            rows.append((good.any(), ok[a] == n, ok[f] == n, ok[t] == n, cost, ok.max(), good.mean()))
        x = np.array(rows, float); y = x[x[:, 0] == 1]
        print(f'{n} people, {label:28s}: a place inside all limits exists in {100*x[:,0].mean():3.0f}% | of these, the best tile keeps all limits: average {100*y[:,1].mean():3.0f}%, short and fair {100*y[:,2].mean():3.0f}%, longest trip {100*y[:,3].mean():3.0f}% | the best place inside costs {np.median(y[:,4]):3.0f} min more average (worst tenth {np.percentile(y[:,4],90):3.0f}) | where none exists, all but one keep it in {100*np.mean(x[x[:,0]==0,5]==n-1) if (x[:,0]==0).any() else 0:3.0f}%')
