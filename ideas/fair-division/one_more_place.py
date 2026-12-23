# One job, and one friend after the other is added: how far does the best home move from work?   python3 one_more_place.py <folder with homes.npy, jobs.npy, m.0 ... from workplaces.c>
import numpy as np, glob, sys
F = sys.argv[1]; r = np.random.default_rng(51); homes, jobs = np.load(F + '/homes.npy'), np.load(F + '/jobs.npy'); H, J = len(homes), len(jobs); parts = len(glob.glob(F + '/m.*')); T = np.empty((J, H), np.float32)
for p in range(parts): T[p::parts] = np.fromfile(f'{F}/m.{p}', np.float32).reshape(-1, H)
km = lambda a, b: np.hypot((a[0] - b[:, 0]) * 111.2, (a[1] - b[:, 1]) * 111.2 * np.cos(np.radians(51)))
views = ('average, all equal', 'short and fair, all equal', 'how often: job 5 x a week, others 1 x a month')
for lo, hi in ((20, 60), (60, 150), (150, 400), (20, 400)):
    got = {(v, k): [] for v in views for k in range(1, 6)}
    for _ in range(400):
        near = []
        while len(near) < 5: a = r.integers(J); d = km(jobs[a], jobs); near = np.flatnonzero((d >= lo) & (d < hi))
        f = r.choice(near, 5, False)
        for k in range(1, 6):
            X = T[np.r_[a, f[:k]]]; m = X.mean(0); s = np.sort(X, 0); n = k + 1; g = (2 * np.arange(1, n + 1) - n - 1) @ s / (n * np.maximum(s.sum(0), 1e-6)); w = np.r_[5, np.full(k, .25)]
            for v, y in zip(views, (m, m * (1 + g), w @ X / w.sum())): got[v, k].append(X[0, y.argmin()])
    for v in views: print(f'friends {lo}-{hi} km away, {v:46s} way to work (middle; over 60 min) with 1 to 5 friends: ' + ', '.join(f'{np.median(got[v,k]):3.0f} ({100*np.mean(np.array(got[v,k])>60):2.0f}%)' for k in range(1, 6)), flush=True)
