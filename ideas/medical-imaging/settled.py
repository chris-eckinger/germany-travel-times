# Which tiles are settled after k places of the golden order? A tile's own movement over the last stages against its distance to the next colour border.
# settled.py FOLDER wf|wt : limits are set on 15 lists and judged on 15 others.
import sys; sys.argv = sys.argv[:3] + ['16', '8']
from golden_order import *
F = (field(sys.argv[2]) @ WEIGHTS['overall'].astype('f4')).T; xy = tiles()[::81]; n = len(F); edges = np.r_[0, B, 1e9]
def one(seed, k):
    rng = np.random.default_rng(seed); size = [49, 49, 30, 20][seed % 4]; rows = np.arange(49) if seed % 4 == 0 else np.sort(rng.choice(96, size, replace=False)); A = F[:, rows]; t = A.mean(1)
    cand = rng.integers(n, size=2000); s = [cand[0]]; d = np.linalg.norm(xy[cand] - xy[s[0]], axis=1)
    while len(s) < 16: j = d.argmax(); s.append(cand[j]); d = np.minimum(d, np.linalg.norm(xy[cand] - xy[cand[j]], axis=1))
    got, w = order(A[np.array(s)], k); V = np.array([A[:, got[:i]] @ w[i - 1] for i in range(k - 2, k + 1)]); v = V[-1]; c = step(v); room = np.minimum(v - edges[c], edges[c + 1] - v)
    return room, np.ptp(V, axis=0), v, c == step(t)
for k in (4, 6, 8, 12):
    runs = [one(s, k) for s in range(30)]; print(f'{sys.argv[2]} after {k} places: right {np.mean([r[3].mean() for r in runs]) * 100:.1f}%')
    for name, score in (('distance to the border alone', lambda r: r[0]), ('distance as a share of the time', lambda r: r[0] / r[2]), ('distance against its own movement', lambda r: r[0] / (r[1] + 1 + .01 * r[2]))):
        s = np.concatenate([score(r) for r in runs[::2]]); ok = np.concatenate([r[3] for r in runs[::2]]); o = np.argsort(-s); share = np.cumsum(ok[o]) / np.arange(1, len(o) + 1); last = np.where(share >= .995)[0]; limit = s[o][last[-1]] if len(last) else np.inf
        test = [(score(r) > limit, r[3]) for r in runs[1::2]]; print(f'   {name}: settled {np.mean([m.mean() for m, _ in test]) * 100:.0f}% of the tiles, of these right {np.mean([y[m].mean() for m, y in test if m.any()]) * 100:.2f}% (worst list {min([y[m].mean() for m, y in test if m.any()], default=0) * 100:.2f}%)')
