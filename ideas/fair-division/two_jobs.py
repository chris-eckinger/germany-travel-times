# Two jobs, one home: who carries the way to work?   python3 two_jobs.py <folder with homes.npy, jobs.npy, m.0 ... from workplaces.c>
import numpy as np, glob, sys
F = sys.argv[1]; homes, jobs = np.load(F + '/homes.npy'), np.load(F + '/jobs.npy'); H, J = len(homes), len(jobs); parts = len(glob.glob(F + '/m.*'))
T = np.empty((J, H), np.float32)
for p in range(parts): T[p::parts] = np.fromfile(f'{F}/m.{p}', np.float32).reshape(-1, H)
km = lambda a, b: np.hypot((a[0] - b[:, 0]) * 111.2, (a[1] - b[:, 1]) * 111.2 * np.cos(np.radians(51)))
r = np.random.default_rng(9)
def pairs(low, high, number=600, best_under=75):
    out = []
    for _ in range(60000):
        a = r.integers(J); d = km(jobs[a], jobs); near = np.flatnonzero((d >= low) & (d < high) & (np.arange(J) != a))
        if not len(near): continue
        b = r.choice(near)
        if (T[a] + T[b]).min() / 2 > best_under: continue
        out.append((a, b))
        if len(out) == number: break
    return out
def show(label, rows): q = np.array(rows, float); print(f'   {label:44s} average {np.median(q[:,0]):4.0f} | shorter {np.median(q[:,1]):4.0f}, longer {np.median(q[:,2]):4.0f} min | one has at least twice the other\'s way in {100*np.mean(q[:,2] >= 2*q[:,1]):3.0f}%, over 30 min more in {100*np.mean(q[:,2]-q[:,1] > 30):3.0f}%')
for low, high in ((0, 15), (15, 30), (30, 60), (60, 100)):
    P = pairs(low, high); print(f'jobs {low} to {high} km apart, {len(P)} couples'); rows = {k: [] for k in ('best average', 'short and fair', 'longest', 'most equal within 5 min of best average', 'most equal within 10 min', 'any one within 5 min')}; many = []
    for a, b in P:
        x, y = T[a], T[b]; m = (x + y) / 2; hi, lo = np.maximum(x, y), np.minimum(x, y); g = hi - lo
        five, ten = np.flatnonzero(m <= m.min() + 5), np.flatnonzero(m <= m.min() + 10); many.append((len(five), lo[five].min(), len(np.unique((x[five] < y[five])))))
        for k, h in zip(rows, (m.argmin(), (.75 * hi + .25 * lo).argmin(), hi.argmin(), five[g[five].argmin()], ten[g[ten].argmin()], r.choice(five))): rows[k].append((m[h], lo[h], hi[h]))
    for k in rows: show(k, rows[k])
    many = np.array(many); base, eq = np.array(rows['best average']), np.array(rows['most equal within 5 min of best average'])
    print(f'   homes within 5 min of the best: {np.median(many[:,0]):.0f} of {H} (middle); some favour each side in {100*np.mean(many[:,2] == 2):.0f}% | longer way shorter by over 10 min at the most equal one in {100*np.mean(base[:,2]-eq[:,2] > 10):.0f}%, middle {np.median(base[:,2]-eq[:,2]):.0f} min')
