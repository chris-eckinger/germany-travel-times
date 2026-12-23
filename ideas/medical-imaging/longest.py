# Idea: the longest trip of a long list is decided by few places. Opposite searches from m control tiles say which; only those are calculated.
# Rule: the winner at each control tile, and whoever comes within 10 minutes of it, unless more than 6 do (a remote tile where all are alike).
from common import *
from scipy.spatial import ConvexHull
def choose(R, slack=10, crowd=6):      # R: [place][control tile]
    close = R >= R.max(0) - slack; close[:, close.sum(0) > crowd] = False; chosen = set(np.where(close.any(1))[0])
    for t in np.argsort((R >= R.max(0) - .5).sum(0)):
        ties = np.where(R[:, t] >= R[:, t].max() - .5)[0]
        if not chosen & set(ties): chosen.add(ties[0])
    return np.array(sorted(chosen))
if __name__ == '__main__':
    xy = tiles(); q = xy[P]; tilexy = xy[::81]; w = WEIGHTS['overall'].astype('f4')
    def line(label, sizes, out): o = np.array(out); print(f'  {label}: {np.mean(sizes):.1f} places (most {max(sizes)}), same colour {o[:, 0].mean():.2f}% (worst {o[:, 0].min():.2f}), mean {o[:, 1].mean():.2f} min, largest {o[:, 2].max():.0f}, best tile up to {o[:, 3].max():.0f} min worse', flush=True)
    for name in sys.argv[2:]:
        F = field(name) @ w
        for label, rows in (('ESN 49', np.arange(49)), ('47 random', np.arange(49, 96)), ('ESN first 25', np.arange(25)), ('25 random', np.arange(49, 74)), ('ESN first 14', np.arange(14))):
            A = F[rows]; longest = A.max(0); print(name, label)
            judge = lambda c: [100 * (step(A[c].max(0)) == step(longest)).mean(), (longest - A[c].max(0)).mean(), (longest - A[c].max(0)).max(), longest[A[c].max(0).argmin()] - longest.min()]
            hull = ConvexHull(q[rows]).vertices; line('outermost places on the map, no control', [len(hull)], [judge(hull)])
            for m in (8, 16, 32):
                out, sizes = [], []
                for seed in range(12):
                    rng = np.random.default_rng(seed); cand = rng.integers(len(tilexy), size=3000); s = [0]
                    while len(s) < m: s.append(np.linalg.norm(tilexy[cand][:, None] - tilexy[cand][s][None], axis=2).min(1).argmax())
                    c = choose(A[:, cand[s]]); sizes.append(len(c)); out.append(judge(c))
                line(f'{m} control', sizes, out)
                if m == 16:
                    out = []
                    for seed in range(12): c = np.union1d(hull, choose(A[:, np.random.default_rng(seed).integers(A.shape[1], size=m)])); sizes[seed] = len(c); out.append(judge(c))
                    line('16 random control and the outermost', sizes, out)
