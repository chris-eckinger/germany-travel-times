# A home with limits: "work at most 45 min, family at most 4 h".   python3 home_limits.py <folder with homes.npy, jobs.npy, m.0 ... from workplaces.c>
import numpy as np, glob, sys
F = sys.argv[1]; homes, jobs = np.load(F + '/homes.npy'), np.load(F + '/jobs.npy'); H, J = len(homes), len(jobs); parts = len(glob.glob(F + '/m.*'))
T = np.empty((J, H), np.float32)
for p in range(parts): T[p::parts] = np.fromfile(f'{F}/m.{p}', np.float32).reshape(-1, H)
km = lambda a, b: np.hypot((a[0] - b[:, 0]) * 111.2, (a[1] - b[:, 1]) * 111.2 * np.cos(np.radians(51)))
r = np.random.default_rng(27); N = 400; pc = lambda v: f'{100*np.mean(v):3.0f}%' if len(v) else '  - '
def case(apart, family, work, far):      # distance between the jobs (None: one job), distance of the family (None: none), limits in minutes
    rows, tries = [], 0
    while len(rows) < N and tries < 40000:
        tries += 1; a = r.integers(J); d = km(jobs[a], jobs); who, lim, often = [a], [work], [5]
        if apart:
            near = np.flatnonzero((d >= apart[0]) & (d < apart[1]) & (np.arange(J) != a))
            if not len(near): continue
            who.append(r.choice(near)); lim.append(work); often.append(5)
        if family:
            away = np.flatnonzero((d >= family[0]) & (d < family[1]))
            if not len(away): continue
            who.append(r.choice(away)); lim.append(far); often.append(.25)
        X = T[who]; can = (X <= np.array(lim)[:, None]).sum(0); ok = can == len(who); w = np.array(often) / sum(often); plain, weighed = X.mean(0), w @ X; x = np.sort(X, 0); n = len(who)
        fair = plain * (1 + 2 * (np.arange(1, n + 1)[:, None] * x).sum(0) / (n * np.maximum(x.sum(0), 1e-6)) - (n + 1) / n); i, j, f = plain.argmin(), weighed.argmin(), fair.argmin()
        inside = np.where(ok, plain, np.inf).argmin(); inside_w = np.where(ok, weighed, np.inf).argmin(); jobs_only = X[:n - 1 if family else n]
        rows.append((ok.any(), ok[i], ok[f], ok[j], plain[inside] - plain[i] if ok.any() else np.nan, weighed[inside_w] - weighed[j] if ok.any() else np.nan, can.max() == n - 1, ok.sum(), (jobs_only[:, i] > work).any()))
    v = np.array(rows, float); y = v[v[:, 0] == 1]; z = v[v[:, 0] == 0]
    print(f'{"1 job" if not apart else "2 jobs %d-%d km apart" % apart:22s} {"family %d-%d km away, at most %d h" % (*family, far // 60) if family else "":38s} work at most {work}: exists {pc(v[:,0])} | best tile inside: average {pc(y[:,1])}, short and fair {pc(y[:,2])}, by how often {pc(y[:,3])} | costs: average {np.median(y[:,4]):3.0f} (worst tenth {np.percentile(y[:,4],90):3.0f}), by how often {np.median(y[:,5]):3.1f} ({np.percentile(y[:,5],90):3.0f}) | homes inside {np.median(y[:,7]):4.0f} of {H} | none: all but one {pc(z[:,6])}', flush=True)
for work in (45, 60):
    case(None, (100, 250), work, 240); case(None, (250, 450), work, 300)
    for apart in ((0, 15), (15, 30), (30, 60)): case(apart, None, work, 0); case(apart, (100, 250), work, 240)
