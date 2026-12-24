# Idea from MRI: the coarse part of the picture always, the fine part only where it matters. A few places of the list in golden order are searched to the end,
# every other place only up to L minutes; beyond that its times are put together from the finished places (never below L). near_and_far.py FOLDER wf|wt
from common import *
from golden_order import order, fit
F = field(sys.argv[2]).astype('f4'); W = WEIGHTS['overall'].astype('f4'); T = F @ W; judge = lambda v, t: 100 * (step(v) == step(t)).mean(); limits = (45, 60, 90, 120); rows = {}
share = {L: 100 * (T < L).mean() for L in limits}
for seed in range(15):
    rng = np.random.default_rng(seed); size = [47, 47, 20][seed % 3]; lst = rng.permutation(len(F))[:size]; A = T[lst].T; t = A.mean(1); use = rng.integers(len(A), size=16); got, w = order(A[use], 12 if size == 47 else 8)
    for k in (2, 4, 6, 8, 10, 12):
        if k > len(got): continue
        done = got[:k]; X = A[:, done]; left = [p for p in range(size) if p not in done]; est = np.stack([X @ fit(X[use], A[use, p], .3) for p in left], 1); rest = A[:, left]; base = X @ w[k - 1]; row = [judge(base, t), judge((X.sum(1) + est.sum(1)) / size, t)]
        for L in limits: row.append(judge((X.sum(1) + np.where(rest < L, rest, np.maximum(est, L)).sum(1)) / size, t))
        for L in (60, 90):                                             # only the difference to the estimate, laid on the golden picture
            row.append(judge(base + (np.where(rest < L, rest, np.maximum(est, L)) - est).sum(1) / size, t))
        rows.setdefault((size, k), []).append(row)
print(sys.argv[2], 'share of tiles within L of one place, %:', {L: round(float(v), 1) for L, v in share.items()})
print('list, places | golden | each place put together | others searched to 45 | 60 | 90 | 120 min | golden + correction 60 | 90')
for key in sorted(rows, reverse=True): print(*key, '|', ' | '.join(f'{v:.1f}' for v in np.mean(rows[key], 0)), '| worst', f'{np.min(rows[key], 0)[0]:.0f} {np.min(rows[key], 0)[6]:.0f}')
print('only tiles within 60 min of a place not searched to the end (47 places): share of tiles | golden | golden + correction 60 | each put together, others to 60')
for k in (4, 8, 12):
    r = []
    for seed in range(15):
        rng = np.random.default_rng(seed); lst = rng.permutation(len(F))[:47]; A = T[lst].T; t = A.mean(1); use = rng.integers(len(A), size=16); got, w = order(A[use], k); done = got[:k]; X = A[:, done]; left = [p for p in range(47) if p not in done]
        est = np.stack([X @ fit(X[use], A[use, p], .3) for p in left], 1); rest = A[:, left]; base = X @ w[k - 1]; now = np.where(rest < 60, rest, np.maximum(est, 60)); near = rest.min(1) < 60
        r.append((100 * near.mean(), judge(base[near], t[near]), judge((base + (now - est).sum(1) / 47)[near], t[near]), judge(((X.sum(1) + now.sum(1)) / 47)[near], t[near])))
    print(k, '|', ' | '.join(f'{v:.1f}' for v in np.mean(r, 0)))
