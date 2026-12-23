# Idea: every single place of a list from k calculated places and m opposite searches (skeleton / GRAPPA), not only their average.
from common import *
def spread(points, k, rng):
    s = [rng.integers(len(points))]
    while len(s) < k: s.append(np.linalg.norm(points[:, None] - points[s][None], axis=2).min(1).argmax())
    return np.array(s)
if __name__ == '__main__':
    xy = tiles(); q = xy[P]; tilexy = xy[::81]; name = sys.argv[2]; w = WEIGHTS['overall']; F = field(name) @ w.astype('f4')      # [place][tile]
    for label, rows in (('ESN 49', np.arange(49)), ('47 random', np.arange(49, 96))):
        A = F[rows]; n = len(rows); truth = A.mean(0); longest = A.max(0)
        for k, m in ((8, 16), (12, 16), (12, 32), (16, 16), (16, 32), (16, 64), (24, 64)):
            out = []
            for seed in range(3):
                rng = np.random.default_rng(seed); c = spread(q[rows], k, rng); t = spread(tilexy[(cand := rng.integers(len(tilexy), size=3000))], m, rng); t = cand[t]
                R = A[:, t]                                                    # known from m opposite searches: all places at m tiles
                near = np.exp(-np.linalg.norm(q[rows][:, None] - q[rows][c][None], axis=2) / 60); near /= near.sum(1, keepdims=True)
                C = R[c]; K = np.linalg.solve(C @ C.T + np.eye(k) * (60 ** 2) * m / 4, C)                # ridge towards "the nearest calculated places"
                X = near + ((R - near @ C) @ K.T); X[c] = np.eye(k)
                Z = np.clip(X @ A[c], 0, 1440); left = np.setdiff1d(np.arange(n), c)
                single = (step(Z[left]) == step(A[left])).mean(); e = np.abs(Z[left] - A[left])
                nearest = (step(A[c][near[left].argmax(1)]) == step(A[left])).mean()
                best = truth.argsort()[:200]
                out.append([100 * single, e.mean(), np.quantile(e, .99), 100 * nearest, 100 * (step(Z.mean(0)) == step(truth)).mean(), 100 * (step(Z.max(0)) == step(longest)).mean(), np.abs(Z.max(0) - longest).mean(), longest[Z.max(0).argmin()] - longest.min()])
            o = np.mean(out, 0); print(f'{label} k={k} m={m}: single place same colour {o[0]:.1f}% (mean {o[1]:.0f} min, 99% {o[2]:.0f}; nearest place alone {o[3]:.1f}%) | average {o[4]:.1f}% | longest trip {o[5]:.1f}% (mean {o[6]:.0f}), chosen best tile {o[7]:.0f} min worse')
