# Friends strike out one city after the other, each the one furthest away; the last one left wins. Is it a good place, and does the order matter?   python3 strike_out.py <numbers with list.f32> ../../docs/lists.json
import numpy as np, sys, json, itertools; P = sys.argv[1]; r = np.random.default_rng(131); c = json.load(open(sys.argv[2]))['lists'][0]['places']; names = [q['name'] for q in c]
T = np.fromfile(P + '/list.f32', np.float32).reshape(49, -1); la, lo = np.load(P + '/lat.npy'), np.load(P + '/lon.npy'); C = np.stack([T[:, np.hypot((la - q['latitude']) * 111.2, (lo - q['longitude']) * 70).argmin()] for q in c], 1); del T
def strike(X, order):
    left = list(range(X.shape[1])); i = 0
    while len(left) > 1: left.remove(max(left, key=lambda j: X[order[i % len(order)], j])); i += 1
    return left[0]
def scores(X): n = len(X); m = X.mean(0); s = np.sort(X, 0); return m, m * (1 + (2 * np.arange(1, n + 1) - n - 1) @ s / (n * np.maximum(s.sum(0), 1e-6)))
def vote(X, order):                                                             # winner stays until beaten by more votes
    now = order[0]
    for o in order[1:]: now = o if (X[:, o] < X[:, now]).sum() > (X[:, now] < X[:, o]).sum() else now
    return now
for n in (2, 3, 4, 5):
    for k in (5, 9, 15):
        v = []
        for _ in range(1500):
            g = r.choice(49, n, False); q = r.choice(np.setdiff1d(np.arange(49), g), k, False); X = C[np.ix_(g, q)]; m, f = scores(X)
            ends = [strike(X, o) for o in itertools.permutations(range(n))]; e = strike(X, r.permutation(n)); w = vote(X, r.permutation(k)); z = r.integers(k)
            v.append([len(set(ends)) > 1] + [x[y] - x.min() for x in (m, f) for y in (e, w, z)] + [X[:, e].max() - X.max(0).min(), X[:, w].max() - X.max(0).min(), X[:, z].max() - X.max(0).min(), (m[ends].max() - m[ends].min()), (X[:, [e]] >= X + 1).all(0).any(), len({vote(X, r.permutation(k)) for _ in range(12)}) > 1])
        v = np.array(v, float); a = v.mean(0); print(f'{n} friends, {k:2d} cities: who starts changes the result {100*a[0]:3.0f}% (then by {v[v[:,0]>0,10].mean():3.0f} min on average) | minutes worse than the best of these cities, strike out / vote / any: average {a[1]:3.0f} / {a[2]:3.0f} / {a[3]:3.0f}, short and fair {a[4]:3.0f} / {a[5]:3.0f} / {a[6]:3.0f}, longest trip {a[7]:3.0f} / {a[8]:3.0f} / {a[9]:3.0f} | another city at least 1 min quicker for all after striking out {100*a[11]:4.1f}% | vote in 12 orders: more than one result {100*a[12]:3.0f}%', flush=True)
