# The group votes on cities, two at a time, everybody for the quicker one: is there a winner, and does the order matter?   python3 put_to_vote.py <numbers with list.f32> ../../docs/lists.json
import numpy as np, sys, json; P = sys.argv[1]; r = np.random.default_rng(71)
c = json.load(open(sys.argv[2]))['lists'][0]['places']; names = [q['name'] for q in c]; at = np.array([(q['latitude'], q['longitude']) for q in c]); T = np.fromfile(P + '/list.f32', np.float32).reshape(49, -1); la, lo = np.load(P + '/lat.npy'), np.load(P + '/lon.npy')
C = np.stack([T[:, np.hypot((la - y) * 111.2, (lo - x) * 70).argmin()] for y, x in at], 1); del T            # from city (row) to the station tile of city (column)
print('own station, longest:', C.diagonal().max().round(), 'min; order of the list fits:', (C.argmin(1) == np.arange(49)).mean())
def beats(X, d): w = (X[:, :, None] <= X[:, None, :] - d).sum(0); return w > w.T                              # [a, b]: more people save d minutes or more by a than by b
for where in ('any of the 49 cities', 'only cities where nobody lives'):
    for n in (3, 4, 5, 7, 10):
        for d in (1, 10):
            v = []; ex = None
            for _ in range(2000):
                g = r.choice(49, n, False); q = np.arange(49) if where[0] == 'a' else np.setdiff1d(np.arange(49), g); X = C[np.ix_(g, q)]; B = beats(X, d); m = X.mean(0); a = m.argmin(); s = np.sort(X, 0); f = (m * (1 + (2 * np.arange(1, n + 1) - n - 1) @ s / (n * s.sum(0)))).argmin()
                free = ~B.any(0); ends = []
                for _ in range(20):                                                                          # 6 of the 15 best cities by average are proposed in random order; the winner stays until beaten
                    six = r.choice(np.argsort(m)[:15], 6, False) if not ends else r.permutation(six); now = six[0]
                    for o in six[1:]: now = o if B[o, now] else now
                    ends.append(now)
                worse = m[ends].max() - m[ends].min(); v.append((free.any(), free[a], free[f], len(set(ends)) > 1, worse, len(set(ends)) > 1 and worse > 15, free.sum()))
            v = np.array(v, float); print(f'{where:31s} {n:2d} people, votes from {d:2d} min on: an unbeaten city exists {100*v[:,0].mean():3.0f}% (how many, middle {np.median(v[:,6]):.0f}) | best average unbeaten {100*v[:,1].mean():3.0f}% | short and fair unbeaten {100*v[:,2].mean():3.0f}% | six proposals: the order changes the result {100*v[:,3].mean():3.0f}%, by over 15 min on average {100*v[:,5].mean():3.0f}%', flush=True)
