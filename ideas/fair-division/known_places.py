# What does it cost to meet in a city everybody knows instead of at the best tile?   python3 known_places.py <folder with homes.npy, jobs.npy, m.0 ... from workplaces.c> <numbers of prepare.py> ../../docs/lists.json
import numpy as np, glob, sys, json
F, P = sys.argv[1:3]; homes, people = np.load(F + '/homes.npy'), np.load(F + '/jobs.npy'); H, J = len(homes), len(people); parts = len(glob.glob(F + '/m.*'))
T = np.empty((J, H), np.float32)
for p in range(parts): T[p::parts] = np.fromfile(f'{F}/m.{p}', np.float32).reshape(-1, H)
c = json.load(open(sys.argv[3]))['lists'][0]['places']; at = np.array([(q['latitude'], q['longitude']) for q in c]); names = [q['name'] for q in c]
km = lambda a, b: np.hypot((a[:, None, 0] - b[None, :, 0]) * 111.2, (a[:, None, 1] - b[None, :, 1]) * 111.2 * np.cos(np.radians(51)))
def report(label, X, tiles, D, sizes=(2, 3, 5), number=1500, seed=7):       # X: minutes, people x tiles; tiles: per city the tiles that stand for it
    r = np.random.default_rng(seed); n = len(X); city = np.stack([X[:, t].min(1) for t in tiles], 1)
    for size in sizes:
        for lo, hi in ((0, 60), (60, 150), (150, 400), (400, 900)):
            rows = []; seen = set()
            for _ in range(60 * number):
                a = r.integers(n); near = np.flatnonzero((D[a] < hi) & (np.arange(n) != a))
                if len(near) < size - 1: continue
                g = np.sort(np.r_[a, r.choice(near, size - 1, False)])
                if not lo <= D[np.ix_(g, g)].max() < hi or tuple(g) in seen: continue
                seen.add(tuple(g)); m = X[g].mean(0); v = city[g].mean(0); k = v.argmin(); b = m.argmin(); rows.append((m[b], v[k] - m[b], city[g, k].max() - X[g, b].max(), (v <= m[b] + 10).sum()))
                if len(rows) == number: break
            if len(rows) < 100: print(f'{label}, {size} people, furthest {lo} to {hi} km apart: only {len(rows)} groups'); continue
            x = np.array(rows); d = x[:, 1]; print(f'{label}, {size} people, furthest {lo:3d} to {hi} km apart, {len(x):4d} groups | best tile {np.median(x[:,0]):4.0f} min | best known city: {np.median(d):5.1f} min more (middle), at most 5: {100*np.mean(d<=5):3.0f}%, at most 10: {100*np.mean(d<=10):3.0f}%, over 20: {100*np.mean(d>20):3.0f}% | longest trip {np.median(x[:,2]):+.0f} | cities within 10 min of the best tile: {np.median(x[:,3]):.0f}')
near = km(at, homes); tiles = [np.flatnonzero(d < 1.0) if (d < 1.0).sum() >= 1 else np.array([d.argmin()]) for d in near]; print(len(c), 'cities, tiles around their stations', min(map(len, tiles)), 'to', max(map(len, tiles)), '; furthest stand-in', round(max(near[i, t].min() for i, t in enumerate(tiles)), 1), 'km')
report('anywhere', T, tiles, km(people, people))
X = np.fromfile(P + '/times.f32', np.float32).reshape(23, -1)[:18]; la, lo = np.load(P + '/lat.npy'), np.load(P + '/lon.npy'); all_tiles = np.c_[la, lo]; d = km(at, all_tiles); order = open(P + '/order').read().split()[:18]
key = lambda s: s.lower().replace('ü', 'ue').replace('ö', 'oe').replace('ä', 'ae'); where = {}
seat = X.argmin(1); tiles2 = [np.flatnonzero(q < .5) if (q < .5).any() else np.array([q.argmin()]) for q in d]
report('from cities', X, tiles2, km(all_tiles[seat], all_tiles[seat]), (2, 3, 5))
