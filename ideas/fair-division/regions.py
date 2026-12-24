# Which section would reach another region's sections quicker than its own?   python3 regions.py <numbers with list.f32> ../../docs/lists.json
import json, sys, numpy as np
P = sys.argv[1]; L = json.load(open(sys.argv[2]))['lists']; c = L[0]['places']; n = len(c)
la, lo = np.load(P + '/lat.npy'), np.load(P + '/lon.npy'); T = np.memmap(P + '/list.f32', np.float32, 'r').reshape(n, -1)
at = [int(np.argmin(((la - p['latitude']) * 111.2) ** 2 + ((lo - p['longitude']) * 70) ** 2)) for p in c]
D = np.array(T[:, at], float); D = (D + D.T) / 2; np.fill_diagonal(D, 0)     # average of both directions
name = [p['name'] for p in c]; R = {l['name'].replace('ESN ', ''): [name.index(p['name']) for p in l['places']] for l in L[1:]}
mean = lambda i, g: D[i, [j for j in g if j != i]].mean(); hm = lambda m: f'{int(round(m)) // 60} h {int(round(m)) % 60:02d}'
print('inside each region, average of all pairs:', {k: hm(np.mean([mean(i, g) for i in g])) for k, g in R.items()})
for k, g in R.items():
    for i in g:
        own = mean(i, g); o, best = min(((q, mean(i, h)) for q, h in R.items() if q != k), key=lambda t: t[1])
        if best < own:
            old = np.mean([mean(j, R[o]) for j in R[o] if j != i]); new = np.mean([mean(j, R[o] + [i]) for j in R[o] if j != i]); left = [j for j in g if j != i]
            print(f'{name[i]:24s} {k:18s} {hm(own)}   {o:18s} {hm(best)}   saves {own - best:4.0f} min; hosts {new - old:+.0f} min, those left behind {np.mean([mean(j, left) for j in left]) - np.mean([mean(j, g) for j in left]):+.0f} min')
# From scratch: five groups of the same sizes with the shortest trips inside (exchanges of two from random starts, the number is the third argument, and from today's; not proven best)
def cost(g): return np.mean([D[i, [j for j in np.flatnonzero(g == g[i]) if j != i]].mean() for i in range(n)])
r = np.random.default_rng(58)
def better(g):
    g, now = g.copy(), cost(g)
    while True:
        moved = False
        for i in r.permutation(n):
            for j in r.permutation(n):
                if g[i] == g[j]: continue
                g[i], g[j] = g[j], g[i]; new = cost(g)
                if new < now - 1e-9: now = new; moved = True
                else: g[i], g[j] = g[j], g[i]
        if not moved: return now, g
for home in ('North', 'East'):
    g = np.full(n, -1)
    for k, (q, members) in enumerate(R.items()):
        for i in members:
            if name[i] != 'Greifswald' or q == home: g[i] = k
    assert (g >= 0).all(); runs = [better(g)] + [better(r.permutation(g)) for _ in range(int(sys.argv[3]) if len(sys.argv) > 3 else 20)]; b, h = min(runs, key=lambda t: t[0])
    print(f'Greifswald in {home}: today {hm(cost(g))}, only exchanges from today {hm(runs[0][0])}, best found {hm(b)}')
    for k in range(5): print('   ', ', '.join(name[i] for i in np.flatnonzero(h == k)))
