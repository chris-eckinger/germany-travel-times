# Golden order (golden_order.py) and different hours for each place (different_hours.py) together. golden_and_hours.py FOLDER wf|wt
from common import *
from golden_order import order
F = field(sys.argv[2]).astype('f4'); T = F @ WEIGHTS['overall'].astype('f4'); sets = [[8, 14, 17, 19], [7, 11, 16, 18], [6, 10, 15, 19], [9, 13, 16, 18]]; two = [[9, 18], [7, 16], [8, 17], [6, 14]]
judge = lambda v, t: 100 * (step(v) == step(t)).mean()
def learn(rows, h):
    A = F[rows][:, ::7][:, :, h].reshape(-1, len(h)); y = T[rows][:, ::7].ravel(); ok = A.max(1) < 1440; s = 1 / (y[ok] + 10); return np.linalg.lstsq(A[ok] * s[:, None], y[ok] * s, rcond=None)[0]
rows = {}
for seed in range(15):
    rng = np.random.default_rng(seed); mix = rng.permutation(len(F)); lst, rest = mix[:47], mix[47:][:40]; A = T[lst].T; t = A.mean(1); got, w = order(A[rng.integers(len(A), size=16)], 12)
    c4, c2 = [learn(rest, h) for h in sets], [learn(rest, h) for h in two]
    for k in (4, 6, 8, 10, 12):
        def value(sets_, c, same): return sum(w[k - 1][i] * (F[lst[p]][:, sets_[0 if same else i % 4]] @ c[0 if same else i % 4]) for i, p in enumerate(got[:k]))
        rows.setdefault(k, []).append((judge(A[:, got[:k]] @ w[k - 1], t), judge(value(sets, c4, 1), t), judge(value(sets, c4, 0), t), judge(value(two, c2, 1), t), judge(value(two, c2, 0), t)))
print(sys.argv[2], 'same colour %: places | all hours | 4 hours, the same | 4, others for each | 2, the same | 2, others for each')
for k, r in rows.items(): print(k, '|', ' | '.join(f'{v:.1f}' for v in np.mean(r, 0)))
