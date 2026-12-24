# Idea from MRI, where neighbouring slices measure different lines: each place of a list is calculated for other hours of the day, so that the errors do not add up.
# Against it: the same few hours for all places. Weights are learnt from places that are not in the list. different_hours.py FOLDER wf|wt
from common import *
from itertools import combinations
F = field(sys.argv[2]).astype('f4'); w = WEIGHTS['overall']; hours = np.flatnonzero(w); T = F @ w.astype('f4'); n = F.shape[1]
def learn(rows, h):                                                    # least squares, all tiles of every place in rows; trips without a connection left out
    A = F[rows][:, ::7][:, :, h].reshape(-1, len(h)); y = T[rows][:, ::7].ravel(); ok = (A.max(1) < 1440); A, y = A[ok], y[ok]; s = 1 / (y + 10); return np.linalg.lstsq(A * s[:, None], y * s, rcond=None)[0]
judge = lambda v, t: 100 * (step(v) == step(t)).mean()
for k in (1, 2, 3, 4):
    out = {name: [] for name in ('one place', 'same hours', 'other hours')}; sets = None
    for seed in range(12):
        rng = np.random.default_rng(seed); mix = rng.permutation(len(F)); size = [47, 20, 8][seed % 3]; lst, rest = mix[:size], mix[size:][:30]
        if sets is None:                                               # the good sets of k hours, best first, by the error on other places
            every = list(combinations(hours, k)); every = [every[i] for i in rng.permutation(len(every))[:250]]; score = []
            for h in every: c = learn(rest[:10], list(h)); score.append(np.abs(F[rest[10:16]][:, ::11][:, :, list(h)] @ c / T[rest[10:16]][:, ::11] - 1).mean())
            sets = [every[i] for i in np.argsort(score)]
        t = T[lst].mean(0); c0 = learn(rest, list(sets[0])); same = F[lst][:, :, list(sets[0])] @ c0
        few = sets[:min(12, len(sets))]; cs = [learn(rest, list(h)) for h in few]
        mixed = np.stack([F[p][:, list(few[i % len(few)])] @ cs[i % len(few)] for i, p in enumerate(lst)])
        out['one place'].append((size, np.mean([judge(same[i], T[p]) for i, p in enumerate(lst[:8])]))); out['same hours'].append((size, judge(same.mean(0), t))); out['other hours'].append((size, judge(mixed.mean(0), t)))
    print(k, 'hours of', len(hours), 'best set', [int(h) for h in sets[0]], '; same colour %, lists of 47 / 20 / 8:', '; '.join(name + ' ' + ' / '.join(f'{np.mean([v for s, v in r if s == z]):.1f}' for z in (47, 20, 8)) for name, r in out.items()))
