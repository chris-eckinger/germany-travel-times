# Idea: double reading. A list is estimated twice from two separate halves of the chosen places; where the halves disagree, the estimate is doubtful.
from common import *
from each_place import spread
xy = tiles(); q = xy[P]; tilexy = xy[::81]; w = WEIGHTS['overall'].astype('f4')
for name in sys.argv[2:]:
    F = field(name) @ w
    for label, rows in (('ESN 49', np.arange(49)), ('47 random', np.arange(49, 96))):
        A = F[rows]; truth = A.mean(0); n = len(rows); rec = []
        for seed in range(6):
            rng = np.random.default_rng(seed); c = spread(q[rows], 16, rng); cand = rng.integers(len(tilexy), size=3000); R = A[:, cand[spread(tilexy[cand], 16, rng)]]; y = R.mean(0)
            def fit(c):
                k = len(c); w0 = np.bincount(np.linalg.norm(q[rows][:, None] - q[rows][c][None], axis=2).argmin(1), minlength=k) / n; C = R[c].T
                return w0 + np.linalg.solve(C.T @ C + np.eye(k) * (32 * k) ** 2, C.T @ (y - C @ w0))
            order = np.argsort(q[rows][c] @ rng.normal(size=2)); one, two = c[order[::2]], c[order[1::2]]
            a, b, z = fit(one) @ A[one], fit(two) @ A[two], fit(c) @ A[c]; wrong = step(z) != step(truth); gap = np.abs(a - b)
            border = np.abs(z[:, None] - B[None]).min(1); agree = step(a) == step(b)
            r = [100 * (~wrong).mean(), 100 * agree.mean(), 100 * (~wrong)[agree].mean(), np.corrcoef(gap, np.abs(z - truth))[0, 1], np.abs(z - truth).mean(), gap.mean()]
            for score in (border, border / (gap + 2)):
                for share in (.05, .1, .2): r.append(100 * wrong[np.argsort(score)[:int(share * len(z))]].sum() / wrong.sum())
            rec.append(r)
        o = np.mean(rec, 0); print(name, label, f'right {o[0]:.1f}% | halves agree on {o[1]:.0f}% of the tiles, there right {o[2]:.2f}% | gap against true error: correlation {o[3]:.2f}, mean error {o[4]:.1f}, mean gap {o[5]:.1f} | wrong tiles found in the most doubtful 5/10/20%: by nearness to a border {np.round(o[6:9])}, with the gap {np.round(o[9:12])}')
