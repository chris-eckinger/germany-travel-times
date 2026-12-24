# What does it cost to take the first suggestion, and how many suggestions are enough?   python3 first_suggestion.py <numbers with list.f32> ../../docs/lists.json
# The group lives in different cities of the list. Every suggestion is a city of the list, from a member drawn by lot; the group takes the best of the first k.
import json, sys, numpy as np
P = sys.argv[1]; c = json.load(open(sys.argv[2]))['lists'][0]['places']; name = [p['name'] for p in c]
la, lo = np.load(P + '/lat.npy'), np.load(P + '/lon.npy'); T = np.memmap(P + '/list.f32', np.float32, 'r').reshape(len(c), -1)
twin = {'HTW Dresden', 'TUMi München', 'Witten'}; keep = [i for i in range(len(c)) if name[i] not in twin]     # one per city
at = [int(np.argmin(((la - c[i]['latitude']) * 111.2) ** 2 + ((lo - c[i]['longitude']) * 70) ** 2)) for i in keep]
D = np.array(T[keep][:, at], float); np.fill_diagonal(D, 15); n = len(keep); A = np.array(T[keep]); r = np.random.default_rng(59); G = 1000
hm = lambda m: f'{int(round(m)) // 60} h {int(round(m)) % 60:02d}'
print(n, 'cities')
for size in (3, 4, 5, 6):
    out = {}
    for _ in range(G):
        g = r.choice(n, size, False); avg = D[g].mean(0); worst = D[g].max(0); best = avg.min(); every = min(best, float(A[g].mean(0).min()))
        def add(k, pick): out.setdefault(k, []).append((avg[pick] - best, worst[pick], (D[g] < D[g][:, [pick]] - .5).all(0).any()))
        ways = {'own city': lambda i: i, 'anywhere within 2 h of home': lambda i: r.choice(np.flatnonzero(D[i] <= 120)), 'any city of the list': lambda i: r.integers(n)}
        for w, f in ways.items():
            s = [f(i) for i in np.r_[r.permutation(g), r.choice(g, 8)]]
            for k in (1, 2, 3, 4, 5, 8): add((w, k), min(s[:k], key=lambda j: avg[j]))
        out.setdefault('best', []).append((best, best - every, 0))
    b = np.array(out.pop('best')); print(f'\n{size} people: best city {hm(b[:, 0].mean())}, the best tile anywhere {b[:, 1].mean():.0f} min less')
    for (w, k), v in out.items():
        v = np.array(v); print(f'   {w:28s} best of {k}: +{v[:, 0].mean():3.0f} min (over 30 min {100 * (v[:, 0] > 30).mean():3.0f}%), longest trip {hm(v[:, 1].mean())}, another city quicker for all {100 * v[:, 2].mean():3.0f}%')
# Groups within one region: Rhineland and Westphalia, or Rhine, Main and Neckar
W = [i for i in range(n) if name[keep[i]] in ('Aachen', 'Bielefeld', 'Bochum', 'Bonn', 'Dortmund', 'Düsseldorf', 'Koblenz', 'Köln', 'Siegen')]; X = [i for i in range(n) if name[keep[i]] in ('Darmstadt', 'Frankfurt (Main)', 'Gießen', 'Heidelberg', 'Kaiserslautern', 'Karlsruhe', 'Landau', 'Mainz', 'Mannheim', 'Pforzheim', 'Stuttgart')]
print('\nwithin one region, suggestions: any city of the list within an hour of home')
for size in (3, 4, 5):
    R = []
    for _ in range(G):
        area = (W, X)[r.integers(2)]; g = r.choice(area, size, False); avg = D[g].mean(0); s = [r.choice(np.flatnonzero(D[i] <= 60)) for i in g]; R.append([min(avg[s[:k]]) - avg.min() for k in range(1, size + 1)] + [avg.min()])
    print(size, 'people: best city', hm(np.mean([q[-1] for q in R])), 'then best of 1, 2, ...:', np.round(np.mean([q[:-1] for q in R], 0)).astype(int))
