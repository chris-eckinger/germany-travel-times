# If fewer come the longer the trip: where do most people come, and who then stays at home?   python3 who_stays_away.py <numbers of prepare.py>
import numpy as np, sys; P = sys.argv[1]; r = np.random.default_rng(61); A = np.fromfile(P + '/list.f32', np.float32).reshape(49, -1)[:, ::9]
rules = {'half come at 3 h': lambda t: 1 / (1 + np.exp((t - 180) / 45)), 'half come at 5 h': lambda t: 1 / (1 + np.exp((t - 300) / 60)), 'falls evenly, 1/3 left at 6 h': lambda t: np.exp(-t / 330), 'falls fast, 1/3 left at 3 h': lambda t: np.exp(-t / 164)}
for n in (3, 5, 10, 49):
    out = {k: [] for k in rules}
    for _ in range(200 if n < 49 else 1):
        X = A[r.choice(49, n, False)]; m = X.mean(0); s = np.sort(X, 0); g = (2 * np.arange(1, n + 1) - n - 1) @ s / (n * np.maximum(s.sum(0), 1e-6)); a, f = m.argmin(), (m * (1 + g)).argmin()
        for k, rule in rules.items():
            p = rule(X); e = p.sum(0); b = e.argmax(); out[k].append((e[b], e[a], e[f], p[:, b].min(), p[:, a].min(), p[:, f].min(), X[:, b].max() - X[:, a].max(), m[b] - m[a]))
    for k in rules:
        o = np.array(out[k]); q = o.mean(0); print(f'{n:2d} places, {k:30s} come of {n}: where most come {q[0]:5.2f} | best average {q[1]:5.2f} | short and fair {q[2]:5.2f} | loss over 5% of the group: average {100*np.mean(o[:,0]-o[:,1]>.05*n):3.0f}%, fair {100*np.mean(o[:,0]-o[:,2]>.05*n):3.0f}% | the least likely comes with {100*q[3]:3.0f} / {100*q[4]:3.0f} / {100*q[5]:3.0f}% | average trip {q[7]:+.0f} min, longest {q[6]:+.0f} min against best average', flush=True)
