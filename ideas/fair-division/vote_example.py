# Clear circles: three people, three proposed cities, each beats the next by 2 to 1.   python3 vote_example.py <numbers with list.f32> ../../docs/lists.json
import numpy as np, sys, json, itertools; P = sys.argv[1]
c = json.load(open(sys.argv[2]))['lists'][0]['places']; names = [q['name'] for q in c]; at = [(q['latitude'], q['longitude']) for q in c]; T = np.fromfile(P + '/list.f32', np.float32).reshape(49, -1); la, lo = np.load(P + '/lat.npy'), np.load(P + '/lon.npy')
C = np.stack([T[:, np.hypot((la - y) * 111.2, (lo - x) * 70).argmin()] for y, x in at], 1)
big = [names.index(k) for k in ('Berlin', 'Bremen', 'Dortmund', 'Frankfurt (Main)', 'Hamburg', 'Hannover', 'Köln', 'MESA München', 'Nürnberg-Erlangen-Fürth', 'Stuttgart', 'Freiburg', 'Rostock', 'TU Dresden', 'Göttingen', 'Mannheim', 'Halle')]
found = []; groups = with_circle = 0
for g in itertools.combinations(big, 3):
    groups += 1; hit = 0
    for t in itertools.permutations([b for b in big if b not in g], 3):
        if t[0] != min(t): continue
        X = C[np.ix_(g, t)]; gain = [np.sort(X[:, (i + 1) % 3] - X[:, i])[1] for i in range(3)]          # the second best saving: two of three save at least this
        if min(gain) >= 10: hit = 1; found.append((min(gain), np.ptp(X.mean(0)), [names[i] for i in g], [names[i] for i in t], X.round().astype(int).tolist()))
    with_circle += hit
print(groups, 'groups of three out of', len(big), 'big cities;', with_circle, 'have a circle among cities where nobody lives, every vote won with 10 min or more')
for f in sorted(found, reverse=True)[:8]: print(f'{f[0]:.0f} min at least, averages differ by {f[1]:.0f}:', *f[2:])
