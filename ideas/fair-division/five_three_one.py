# Two people: one names five places, the other keeps three, the first picks one.   python3 five_three_one.py <numbers with list.f32> ../../docs/lists.json
# Everybody also likes some places more than others: a liking in minutes, drawn by lot, which the map cannot know. Everybody thinks only of themselves.
import json, sys, numpy as np
P = sys.argv[1]; c = json.load(open(sys.argv[2]))['lists'][0]['places']; name = [p['name'] for p in c]
la, lo = np.load(P + '/lat.npy'), np.load(P + '/lon.npy'); T = np.memmap(P + '/list.f32', np.float32, 'r').reshape(len(c), -1)
keep = [i for i in range(len(c)) if name[i] not in {'HTW Dresden', 'TUMi München', 'Witten'}]
at = [int(np.argmin(((la - c[i]['latitude']) * 111.2) ** 2 + ((lo - c[i]['longitude']) * 70) ** 2)) for i in keep]
D = np.array(T[keep][:, at], float); np.fill_diagonal(D, 15); n = len(keep); r = np.random.default_rng(61)
def strike(u):                 # in turn, everybody the place that is worst for them, until one is left
    left, k = list(range(n)), 0
    while len(left) > 1: left.remove(max(left, key=lambda j: u[k][j])); k = 1 - k
    return left[0]
def ways(m, u):
    avg = m.mean(0); order = lambda x, s, k: [s[j] for j in np.argsort(x[s])[:k]]; every = np.arange(n); quick = np.argsort(avg)
    return {'the best average of the map': quick[0], 'one names the place': int(u[0].argmin()),
            'one names two, the other picks': order(u[1], order(u[0], every, 2), 1)[0],
            'five, three, one': order(u[0], order(u[1], order(u[0], every, 5), 3), 1)[0],
            'five, the other picks': order(u[1], order(u[0], every, 5), 1)[0],
            'half of all, the other picks': order(u[1], order(u[0], every, n // 2), 1)[0], 'strike out in turn': strike(u),
            'the five best averages, then three, one': order(u[0], order(u[1], quick[:5], 3), 1)[0],
            'the ten best averages, one keeps five, the other picks': order(u[1], order(u[0], quick[:10], 5), 1)[0]}
for liking in (0, 20, 40):
    out = {}
    for _ in range(6000):
        g = r.choice(n, 2, False); m = D[g]
        if m[0, g[1]] < 45: continue
        u = m + r.normal(0, liking, (2, n)); best = u.mean(0).min()
        for w, j in ways(m, u).items(): out.setdefault(w, []).append((m[:, j].mean(), u[:, j].mean() - best, u[1, j] - u[0, j], abs(m[0, j] - m[1, j])))
    print(f'\nliking {liking} min; {len(out["strike out in turn"])} pairs\n' + ' ' * 56 + 'trip   lost  second worse off by  trips differ by')
    for w, v in out.items(): v = np.mean(v, 0); print(f'   {w:52s} {v[0]:4.0f}  {v[1]:4.0f}  {v[2]:+5.0f}  {v[3]:14.0f}')
