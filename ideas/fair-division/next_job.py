# Does a home that also reaches many other workplaces pay when the job changes?   python3 next_job.py <folder with homes.npy, jobs.npy, m.0 ... from workplaces.c>
# homes, jobs: latitude, longitude, residents. Workplaces are drawn by residents (we have no file of workplaces).
import numpy as np, glob, sys
F = sys.argv[1]; homes, jobs = np.load(F + '/homes.npy'), np.load(F + '/jobs.npy'); H, J = len(homes), len(jobs); parts = len(glob.glob(F + '/m.*'))
T = np.empty((J, H), np.float32)
for p in range(parts): T[p::parts] = np.fromfile(f'{F}/m.{p}', np.float32).reshape(-1, H)
assert np.isfinite(T).all(); print(f'{J} workplaces, {H} homes, middle time {np.median(T):.0f} min')
km = lambda a, b: np.hypot((a[:, None, 0] - b[None, :, 0]) * 111.2, (a[:, None, 1] - b[None, :, 1]) * 111.2 * np.cos(np.radians(51)))
r = np.random.default_rng(5); half = r.permutation(J); shown, hidden = np.sort(half[:J // 2]), np.sort(half[J // 2:])      # "in reach" is counted with one half, next jobs come from the other
reach = {limit: (T[shown] <= limit).sum(0) for limit in (45, 60, 90)}
D = km(jobs, jobs)
crowd = (km(jobs, homes) < 5).sum(1).astype(float)      # homes drawn by residents within 5 km: stands for how much of a centre a workplace is
def trial(extra, limit, radius, workers, number=1500, central=False):
    rows = []
    for _ in range(number * 4):
        a = r.integers(J); team = [a]
        if workers == 2:
            near = np.flatnonzero((D[a] < 60) & (np.arange(J) != a)); 
            if not len(near): continue
            team.append(r.choice(near))
        now = T[team].mean(0); best = now.min()
        if best > 60: continue
        options = np.flatnonzero(now <= best + extra); plain = now.argmin(); wide = options[np.lexsort((now[options], -reach[limit][options]))[0]]; any_one = r.choice(options)
        coming = hidden[(D[a, hidden] < radius) & (hidden != a)]
        if len(coming) < 3: continue
        share = crowd[coming] + 1 if central else np.ones(len(coming)); share = share / share.sum()
        after = lambda home: (T[coming, home] + (T[team[1], home] if workers == 2 else 0)) / workers
        p, w, o = after(plain), after(wide), after(any_one)
        rows.append((now[wide] - now[plain], share @ p, share @ w, share @ o, share @ (T[coming, plain] <= 60), share @ (T[coming, wide] <= 60), share @ (w < p - 5), share @ (w > p + 5), len(options)))
        if len(rows) == number: break
    x = np.array(rows); m = x.mean(0)
    print(f'{workers} working, up to {extra:2d} min more now, reach {limit}, next job within {radius:3d} km{', mostly in centres' if central else ''} | now {m[0]:+.1f} min | after the change: closest home {m[1]:.0f}, wide home {m[2]:.0f}, any of the options {m[3]:.0f} min | next job within 60 min {100*m[4]:.0f}% -> {100*m[5]:.0f}% | wide better {100*m[6]:.0f}%, worse {100*m[7]:.0f}% | pays if a change comes with chance over {100*m[0]/max(m[0]+m[1]-m[2],1e-9):.0f}% | {len(x)} cases')
for workers in (1, 2):
    for extra in (5, 10, 15): 
        for radius in (30, 60, 120): trial(extra, 60, radius, workers)
for limit in (45, 90): trial(10, limit, 60, 1)
for workers in (1, 2):
    for extra in (5, 10): trial(extra, 60, 60, workers, central=True)
