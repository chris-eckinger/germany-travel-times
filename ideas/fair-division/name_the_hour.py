# Whoever travels longest names the hour: what does it bring them, what does it cost the others?   python3 name_the_hour.py <folder of collect_times.js, DAY=saturday DIRECTION=from>
# A person leaves in the latest hour (its middle, average trip of that hour) that still arrives in time.
import glob, os, sys, numpy as np
P = sys.argv[1]; F = sorted(glob.glob(P + '/*.u16')); name = [os.path.basename(f)[:-4] for f in F]
near = {'Leverkusen', 'Uerdingen', 'Duisburg', 'Essen', 'Gelsenkirchen', 'Bochum', 'Moenchengladbach'}     # one city for each area is enough
F = [f for f, n in zip(F, name) if n not in near]; n = len(F); r = np.random.default_rng(60)
pop = np.fromfile(P + '/residents.u32', np.uint32); pick = np.sort(r.choice(np.flatnonzero(pop > 300), 60000, False)); H = np.stack([np.fromfile(f, np.uint16).reshape(-1, 24)[pick] for f in F]).astype(np.int32)
w = np.zeros(24); w[6:10] = w[16:20] = 1 / 2; w[10:16] = 1 / 6; w /= w.sum(); M = H @ w
def trip(i, tile, t):          # (leaves at, minutes) for a meeting at t (hours)
    h = np.arange(4, 24); arrive = h * 60 + 30 + H[i, tile, 4:24]; ok = np.flatnonzero(arrive <= t * 60)
    if not len(ok): return None
    k = ok[-1]; return t * 60 - H[i, tile, h[k]], H[i, tile, h[k]]
T = np.arange(11, 16.1, .5); hm = lambda m: f'{int(m) // 60}:{int(m) % 60:02d}'
print(n, 'cities:', *[os.path.basename(f)[:-4] for f in F])
for size in (3, 4, 5):
    rows = []; ties = 0
    for _ in range(3000):
        g = r.choice(n, size, False); m = M[g]; avg = m.mean(0); a = int(avg.argmin()); d = np.abs(m[:, None] - m[None]).sum((0, 1)) / (2 * size ** 2 * np.maximum(avg, 1)); f = int((avg * (1 + d)).argmin())
        L = int(m[:, a].argmax()); x = [[trip(i, a, t) for i in g] for t in T]
        if any(q is None for row in x for q in row): ties += 1; continue
        X = np.array([[q[1] for q in row] for row in x], float); o = [j for j in range(size) if j != L]; noon = 2
        own = X[:, L]; b = int(own.argmin()); near_ = [1, 2, 3]; c = near_[int(own[near_].argmin())]; low = int(X.mean(1).argmin())
        rows.append((own[noon], own[noon] - own[c], (X[c] - X[noon])[o].mean(), own[noon] - own[b], (X[b] - X[noon])[o].mean(), X[noon].mean() - X[low].mean(), m[:, a].max() - m[:, f].max(), avg[f] - avg[a], X[noon].mean()))
    R = np.array(rows); print(f'\n{size} people, {len(R)} groups ({ties} left out: somebody cannot be there by 11). Meeting at 12 at the best average: longest trip {hm(R[:, 0].mean())}, average {hm(R[:, 8].mean())}')
    print(f'  longest traveller names 11:30, 12 or 12:30: saves {R[:, 1].mean():.0f} min (over 15 min in {100 * (R[:, 1] > 15).mean():.0f}%), the others {R[:, 2].mean():+.0f} min each')
    print(f'  names any half hour from 11 to 16:          saves {R[:, 3].mean():.0f} min (over 15 min in {100 * (R[:, 3] > 15).mean():.0f}%, over 30 in {100 * (R[:, 3] > 30).mean():.0f}%), the others {R[:, 4].mean():+.0f} min each')
    print(f'  the hour with the lowest average saves {R[:, 5].mean():.0f} min per person;   giving way on the place ("Short and fair") saves the longest traveller {R[:, 6].mean():.0f} min, average {R[:, 7].mean():+.0f}')
