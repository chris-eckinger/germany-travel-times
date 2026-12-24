# A shared flat, everybody works somewhere else.   python3 shared_flat.py <folder of workplaces.c: homes.npy, jobs.npy, m.0 to m.3>
import sys, numpy as np
P = sys.argv[1]; H = np.load(P + '/homes.npy'); J = np.load(P + '/jobs.npy'); parts = [np.fromfile(f'{P}/m.{k}', np.float32).reshape(-1, 60000) for k in range(4)]
M = np.empty((len(J), 60000), np.float32)
for k in range(4): M[k::4] = parts[k]
print('homes', H.shape, H.dtype, 'jobs', J.shape, 'check, home nearest to each job, median minutes', np.median([M[j][np.argmin(np.hypot((H[:, 0] - J[j, 0]) * 111.2, (H[:, 1] - J[j, 1]) * 70))] for j in range(0, len(J), 40)]))
r = np.random.default_rng(62)
for size in (2, 3, 4):
    for reach in (10, 20, 30):
        out = []
        while len(out) < 400:
            a = r.integers(len(J)); d = np.hypot((J[:, 0] - J[a, 0]) * 111.2, (J[:, 1] - J[a, 1]) * 70); near = np.flatnonzero((d > 1) & (d < reach))
            if len(near) < size: continue
            g = np.r_[a, r.choice(near, size - 1, False)]; m = M[g]; avg = m.mean(0); gini = np.abs(m[:, None] - m[None]).sum((0, 1)) / (2 * size ** 2 * avg); A, F = int(avg.argmin()), int((avg * (1 + gini)).argmin())
            out.append([avg[A], m[:, A].min(), m[:, A].max(), avg[F], m[:, F].min(), m[:, F].max(), m[:, A].max() <= 45, m[:, F].max() <= 45, (m.max(0) <= 45).any()])
        o = np.mean(out, 0); month = lambda x: x * 40 / 60
        print(f'{size} people, work within {reach} km: best average {o[0]:.0f} ({o[1]:.0f} to {o[2]:.0f}), {month(o[2] - o[1]):.0f} h a month apart, all within 45: {100 * o[6]:.0f}%;  short and fair {o[3]:.0f} ({o[4]:.0f} to {o[5]:.0f}), {month(o[5] - o[4]):.0f} h apart, {100 * o[7]:.0f}%;  any home at all {100 * o[8]:.0f}%')
