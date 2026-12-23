# Idea from golden-angle MRI: calculate the places of a list in an order in which EVERY stage is already a balanced picture of the average,
# and stop when control tiles that took no part in choosing agree. Order and weights come from opposite searches at control tiles.
# golden_order.py FOLDER wf|wt [control tiles for the order, 16] [others for stopping, 8]
from common import *
from scipy.optimize import nnls
def fit(A, y, ridge):                                                   # weights not below 0, adding up to 1, drawn a little towards equal shares
    k = A.shape[1]; s = y.std() + 1
    return nnls(np.vstack([A / s, np.eye(k) * ridge, np.full(k, 100.)]), np.r_[y / s, np.full(k, ridge / k), 100.])[0]
def order(R, most, ridge=.3):                                           # R: [control tile][place]
    y = R.mean(1); left = list(range(R.shape[1])); got, weights = [], []
    for _ in range(most):
        best = None
        for p in left:
            c = got + [p]; w = fit(R[:, c], y, ridge); e = ((R[:, c] @ w - y) ** 2).sum() + ridge ** 2 * ((w - 1 / len(c)) ** 2).sum()
            if best is None or e < best[0]: best = (e, p, w)
        got.append(best[1]); left.remove(best[1]); weights.append(best[2])
    return got, weights
if __name__ == '__main__':
    m, extra = [int(a) for a in sys.argv[3:5]] or [16, 8]
    F = (field(sys.argv[2]) @ WEIGHTS['overall'].astype('f4')).T; xy = tiles()[::81]; stages = (1, 2, 3, 4, 6, 8, 10, 12, 16, 20); n = len(F)
    def spread(m, rng):
        cand = rng.integers(n, size=2000); s = [cand[0]]; d = np.linalg.norm(xy[cand] - xy[s[0]], axis=1)
        while len(s) < m: j = d.argmax(); s.append(cand[j]); d = np.minimum(d, np.linalg.norm(xy[cand] - xy[cand[j]], axis=1))
        return np.array(s)
    judge = lambda v, t: 100 * (step(v) == step(t)).mean()
    runs = []
    for seed in range(30):
        rng = np.random.default_rng(seed); size = [49, 49, 30, 20][seed % 4]; rows = np.arange(49) if seed % 4 == 0 else np.sort(rng.choice(96, size, replace=False))
        A = F[:, rows]; t = A.mean(1); c = spread(m + extra, rng); rng.shuffle(c); use, check = c[:m], c[m:]; got, w = order(A[use], 20 if size > 20 else 16); r = rng.permutation(size); row = []
        for k in stages:
            if k > len(got): break
            v = A[:, got[:k]] @ w[k - 1]; plain = A[:, r[:k]].mean(1); same = A[:, got[:k]].mean(1)
            row.append((k, judge(plain, t), judge(same, t), judge(v, t), np.abs(v[check] / t[check] - 1).mean() * 100, np.quantile(np.abs(v - t), .99), 100 * (np.abs(step(v) - step(t)) > 1).mean()))
        runs.append((size, row))
    print(sys.argv[2], '30 lists (the ESN 49, and draws of 49, 30 and 20 out of 96); same colour %: mean (worst list)')
    print('places | any order, plain | this order, plain | this order, weighted | 99% error, min | off by 2 colours %')
    for i, k in enumerate(stages):
        q = np.array([row[i][1:] for size, row in runs if len(row) > i]); print(f'{k:6} | {q[:, 0].mean():.1f} ({q[:, 0].min():.1f}) | {q[:, 1].mean():.1f} ({q[:, 1].min():.1f}) | {q[:, 2].mean():.1f} ({q[:, 2].min():.1f}) | {q[:, 4].mean():.0f} | {q[:, 5].mean():.2f} ({q[:, 5].max():.2f})')
    print('stopping when 8 other control tiles differ by less than x % on average: places used, share of colours right, lists below 95%')
    for x in (.5, 1, 1.5, 2, 3, 4):
        used, right = [], []
        for size, row in runs: s = next((z for z in row if z[4] < x), row[-1]); used.append(s[0]); right.append(s[3])
        right = np.array(right); print(f'  {x} %: {np.mean(used):.1f} places (most {max(used)}), {right.mean():.1f}% (worst {right.min():.1f}), {(right < 95).sum()} of {len(right)} lists')
