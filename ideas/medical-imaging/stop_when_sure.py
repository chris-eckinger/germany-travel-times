# When may a long list stop? stop_when_sure.py FOLDER wf|wt : after how many places (golden order, 5b) is the picture 95% right, and can a free signal tell?
# The signal: the share of tiles that changed colour in the last stage(s). Its limit is calibrated on other lists (conformal), so that at most 1 list in 10 stops too early.
import sys; sys.argv = sys.argv[:3] + ['16', '8']
from golden_order import *
F = (field(sys.argv[2]) @ WEIGHTS['overall'].astype('f4')).T; xy = tiles()[::81]; n = len(F); LAST = 20; GOAL = .95
def one(seed):
    rng = np.random.default_rng(1000 + seed); size = [45, 36, 28, 22][seed % 4]; rows = np.sort(rng.choice(96, size, replace=False)); A = F[:, rows]; t = step(A.mean(1))
    cand = rng.integers(n, size=2000); s = [cand[0]]; d = np.linalg.norm(xy[cand] - xy[s[0]], axis=1)
    while len(s) < 16: j = d.argmax(); s.append(cand[j]); d = np.minimum(d, np.linalg.norm(xy[cand] - xy[cand[j]], axis=1))
    got, w = order(A[np.array(s)], LAST); C = np.array([step(A[:, got[:k]] @ w[k - 1]) for k in range(1, LAST + 1)]); return (C == t).mean(1), np.r_[1, (C[1:] != C[:-1]).mean(1)]
R = [one(s) for s in range(240)]; right, moved = np.array([r[0] for r in R]), np.array([r[1] for r in R]); two = np.maximum(moved, np.c_[np.ones(len(R)), moved[:, :-1]])
first = np.array([np.flatnonzero(np.r_[r, 1] >= GOAL)[0] + 1 for r in right]); print(f'{sys.argv[2]}: places needed for {GOAL:.0%} right: 10/50/90% of the lists {np.quantile(first, [.1, .5, .9])}; not within {LAST}: {np.mean(first > LAST):.0%}')
score = {'change in the last stage': moved, 'in the last two': two}; rng = np.random.default_rng(1); out = {}
for _ in range(100):                      # half of the lists to calibrate, the other half to judge
    p = rng.permutation(len(R)); a, b = p[:120], p[120:]; need = int(np.ceil(121 * .9))
    k = next((k for k in range(1, LAST + 1) if (right[a, k - 1] >= GOAL).sum() >= need), LAST); out.setdefault('fixed number', []).append((k, (right[b, k - 1] >= GOAL).mean(), right[b, k - 1].mean(), right[b, k - 1].min()))
    for name, v in score.items():
        best = None
        for limit in np.arange(.005, .2, .0025):
            stop = lambda q: np.where((v[q, 2:] <= limit).any(1), (v[q, 2:] <= limit).argmax(1) + 3, LAST); ka = stop(a)
            if (right[a, ka - 1] >= GOAL).sum() >= need: best = limit
        if best is None: continue
        limit = best; kb = stop(b); got = right[b, kb - 1]; out.setdefault(name, []).append((kb.mean(), (got >= GOAL).mean(), got.mean(), got.min()))
for name, v in out.items(): m = np.mean(v, 0); print(f'   {name}: {m[0]:.1f} places, lists that reached the goal {m[1]:.0%}, mean right {m[2]:.1%}, worst list {m[3]:.1%} ({len(v)} splits)')
