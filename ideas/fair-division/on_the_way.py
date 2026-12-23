# Meeting on the way home: each person comes from work and goes on home. How much is lost when only the homes are entered, or when both are entered as if they were separate people?
# python3 on_the_way.py <numbers of prepare.py, with list.f32 from cases.py> ../../docs/lists.json
import numpy as np, sys, json
P = sys.argv[1]; r = np.random.default_rng(5); la, lo = np.load(P + '/lat.npy'), np.load(P + '/lon.npy'); pop = np.fromfile(P + '/residents.u32', np.uint32).astype(float)
L = np.fromfile(P + '/list.f32', np.float32).reshape(49, -1); pl = json.load(open(sys.argv[2]))['lists'][0]['places']
t = np.array([np.argmin((la - p['latitude']) ** 2 + ((lo - p['longitude']) * .63) ** 2) for p in pl]); D = L[:, t]; D = (D + D.T) / 2
X = L[:, np.r_[r.choice(len(pop), 60000, p=pop / pop.sum()), t]]
def sf(S): n = len(S); return ((2 * np.arange(n) + 1) / n ** 2) @ np.sort(S, 0)
pairs = [(a, b) for a in range(49) for b in range(49) if a != b and D[a, b] <= 75]                         # work and home up to 75 minutes apart
print(len(pairs), 'pairs of work and home, on average %.0f minutes apart' % np.mean([D[p] for p in pairs]))
for spread in (120, 1e9):                                                                                 # everybody within two hours of the first person, or anywhere
    for n in (2, 3, 4, 6):
        out = []
        for _ in range(300):
            while True:
                g = [pairs[i] for i in r.choice(len(pairs), n, False)]
                if all(D[g[0][1], b] <= spread for _, b in g): break
            w, h = map(list, zip(*g)); own = X[w] + X[h]; extra = own - D[w, h][:, None]                    # minutes on the way, and the detour against going straight home
            pick = {'homes only': sf(X[h]), 'both, as separate people': sf(X[w + h]), 'per person, whole way': sf(own), 'average of all': own.mean(0), 'per person, detour': sf(np.maximum(extra, 0))}
            out.append([(own[:, k].mean(), own[:, k].max(), np.maximum(extra[:, k], 0).mean(), np.maximum(extra[:, k], 0).max()) for k in (int(q.argmin()) for q in pick.values())])
        m = np.mean(out, 0); print('%d people, %s' % (n, 'near each other' if spread < 1e3 else 'anywhere')); [print('  %-26s way %4.0f, longest %4.0f | detour %4.0f, longest %4.0f' % (a, *v)) for a, v in zip(pick, m)]
