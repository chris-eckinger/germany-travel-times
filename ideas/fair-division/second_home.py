# After a separation one parent looks for a second home: the child's school stays, the parent's work stays.   python3 second_home.py <folder with homes.npy, jobs.npy, m.0 ... from workplaces.c>
# School and work: two of the 1,200 points drawn by residents, the present home is at most 20 minutes from school and 20 to 120 minutes from work. New homes: the 60,000 drawn ones. One way, Mon-Thu, waiting included.
import numpy as np, glob, sys
F = sys.argv[1]; J = np.load(F + '/jobs.npy'); n = len(glob.glob(F + '/m.*')); T = np.empty((len(J), 60000), np.float32)
for p in range(n): T[p::n] = np.fromfile(f'{F}/m.{p}', np.float32).reshape(-1, 60000)
r = np.random.default_rng(45); q = np.median
for low, high in ((20, 45), (45, 75), (75, 120)):
    out = []
    while len(out) < 1500:
        s, w = r.integers(len(J), size=2); old = np.flatnonzero(T[s] <= 20)
        if s == w or not len(old): continue
        h = r.choice(old); now = T[w, h]
        if not low <= now < high: continue
        a, b = T[s], T[w]; near = old[b[old].argmin()]; mid = np.flatnonzero(a <= 30); mid = mid[b[mid].argmin()]
        picks = [(a + b).argmin(), ((a + b) / 2 + abs(a - b) / 4).argmin(), (3 * a + b).argmin(), near, mid]; out.append([[a[i], b[i] - now] for i in picks] + [[(a <= 30).sum() / 6e4 * 100, ((a <= 30) & (b <= now)).sum() / max(1, (a <= 30).sum()) * 100]])
    x = np.array(out); print(f'way to work today {low} to {high} min: child to school / parent to work against today; child over 30 min')
    for i, name in enumerate(('best average', '"Short and fair"', 'school counted 3 times', 'at most 20 min to school', 'at most 30 min to school')): print(f'   {name:26} {q(x[:,i,0]):4.0f} / {q(x[:,i,1]):+4.0f}   {(x[:,i,0]>30).mean():4.0%}')
    print(f'   of the homes within 30 min of the school, no longer to work than today: {q(x[:,5,1]):.0f}%')
