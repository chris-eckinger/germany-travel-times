# A year of meetings: chosen one by one looking back (idea 2), or all planned at once; anywhere, or only in the members' own cities.
# python3 season.py <numbers of prepare.py, with list.f32 from cases.py> ../../docs/lists.json
import numpy as np, sys, json, itertools
P = sys.argv[1]; r = np.random.default_rng(3); pop = np.fromfile(P + '/residents.u32', np.uint32).astype(float); la, lo = np.load(P + '/lat.npy'), np.load(P + '/lon.npy')
T = np.fromfile(P + '/times.f32', np.float32).reshape(23, -1)[:18]; st = np.fromfile(P + '/stations.i32', np.int32)[:18]; L = np.fromfile(P + '/list.f32', np.float32).reshape(49, -1)
places = json.load(open(sys.argv[2]))['lists'][0]['places']; lt = np.array([np.argmin((la - p['latitude']) ** 2 + ((lo - p['longitude']) * .63) ** 2) for p in places])
draw = r.choice(len(pop), 40000, p=pop / pop.sum())                                                       # 40,000 tiles drawn by residents, and the cities
def at_home(X, tiles): H = X[:, tiles].copy(); np.fill_diagonal(H, 0); return H                           # the host does not travel
def sf(S): n = len(S); return ((2 * np.arange(n) + 1) / n ** 2) @ np.sort(S, 0)                           # "short and fair" of the minutes so far
def steps(X, k, once):
    s, used = np.zeros(len(X)), []
    for _ in range(k):
        q = sf(X + s[:, None]); q[used if once else []] = 1e9; b = int(q.argmin()); used.append(b); s = s + X[:, b]
    return s, used
def planned(X, k, once, starts=12):                                                                       # improve one meeting at a time until nothing changes, from several starts
    best = (1e9, None, None)
    for i in range(starts):
        w = steps(X, k, once)[1] if i == 0 else list(r.choice(X.shape[1], k, False)); old = 1e9
        while True:
            for j in range(k):
                rest = [w[m] for m in range(k) if m != j]; q = sf(X + X[:, rest].sum(1)[:, None]); q[rest if once else []] = 1e9; w[j] = int(q.argmin()); v = q[w[j]]
            if v > old - 1e-3: break
            old = v
        if v < best[0]: best = (v, X[:, w].sum(1), w)
    return best[1], best[2]
def figures(s, k): return s.mean() / k, s.max() / k, 100 * (2 - sf(s[:, None])[0] / s.mean())
def study(X, H, k):
    n = len(X); m = H.mean(0); near = np.argsort(m)[:k]; rnd = np.mean([figures(H[:, r.choice(n, k, False)].sum(1), k) for _ in range(20)], 0)
    return {'anywhere, always "short and fair"': figures(X[:, sf(X).argmin()] * k, k), 'anywhere, one by one looking back': figures(steps(X, k, False)[0], k), 'anywhere, planned at once': figures(planned(X, k, False)[0], k),
            'hosts drawn by lot': rnd, 'the k most central hosts': figures(H[:, near].sum(1), k), 'the k best hosts by "short and fair"': figures(H[:, np.argsort(sf(H))[:k]].sum(1), k), 'hosts, one by one looking back': figures(steps(H, k, True)[0], k), 'hosts, planned at once': figures(planned(H, k, True, 40)[0], k)}
print('per meeting: average, person with the most, fairness %')
for n, k in ((4, 2), (4, 4), (12, 2), (12, 4)):
    out = {}
    for _ in range(40):
        g = r.choice(18, n, False)
        for a, v in study(T[g][:, np.r_[draw, st]], at_home(T[g], st[g]), k).items(): out.setdefault(a, []).append(v)
    print(n, 'people,', k, 'meetings'); [print('  %-36s %4.0f %4.0f %3.0f' % (a, *np.mean(v, 0))) for a, v in out.items()]
H = at_home(L, lt); X = L[:, np.r_[draw, lt]]
for k in (2, 3, 4):
    print('the list of 49,', k, 'meetings'); [print('  %-36s %4.0f %4.0f %3.0f' % (a, *v)) for a, v in study(X, H, k).items()]
    print('   one by one:', [places[i]['name'] for i in steps(H, k, True)[1]], '| planned:', [places[i]['name'] for i in planned(H, k, True, 40)[1]])
    if k < 4:                                                                                             # check of the search: every choice of hosts
        c = np.array(list(itertools.combinations(range(49), k))); q = np.concatenate([sf(H[:, b].sum(2)) for b in np.array_split(c, 20)]); print('   check, all choices: %.2f, search: %.2f' % (q.min(), sf(planned(H, k, True, 40)[0][:, None])[0]))
