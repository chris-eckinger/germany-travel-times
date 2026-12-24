# Two places compared with and without names: python3 names_hidden.py <folder of prepare.py>
import numpy as np, sys
P = sys.argv[1]; N = open(P + '/order').read().split(); la, lo = np.load(P + '/lat.npy'), np.load(P + '/lon.npy'); T = np.fromfile(P + '/times.f32', np.float32).reshape(len(N), -1)
w = np.fromfile(P + '/residents.u32', np.uint32); r = np.random.default_rng(54); ok = np.flatnonzero(w >= 1000); km = lambda i, j: np.hypot((la[i] - la[j]) * 111.2, (lo[i] - lo[j]) * 70)
def areas(x, room):  # best place, then the next best at least 50 km from all before, up to `room` minutes above the best average
    m = x.mean(0).copy(); best = m.min(); out = []
    while len(out) < 3:
        i = m.argmin()
        if m[i] > best + room: break
        out.append(i); m[km(np.arange(m.size), i) < 50] = 1e9
    return out
la, lo, T = la[ok], lo[ok], T[:, ok]; D = 5  # a difference below 5 minutes counts as none
print('groups of the 18 German cities; pairs of areas at least 50 km apart, average within 15 min of the best; 1,000 residents or more')
for k in (3, 4, 5, 6):
    n = pairs = split = clear = both = 0; worst = []
    for _ in range(400):
        g = r.choice(18, k, False); x = T[g]; a = areas(x, 15)
        if len(a) < 2: continue
        n += 1; A, B = x[:, a[0]], x[:, a[1]]; d = A - B; s = np.sort(A) - np.sort(B)
        named = (d < -D).any() and (d > D).any(); veil = not ((s < -D).any() and (s > D).any()); split += named; clear += veil; both += named and veil; worst.append(abs(A.max() - B.max()))
        if named and veil and k == 4 and both <= 6: print('  e.g.', [N[i] for i in g], [(round(float(la[i]), 2), round(float(lo[i]), 2)) for i in a[:2]], A.round(), B.round())
    print(f'{k} people: {n} of 400 groups have a second area; opinions split by own trip {100*split/n:.0f}%; without names one is nowhere worse {100*clear/n:.0f}%; of the split ones settled without names {100*both/max(split,1):.0f}%; longest trips differ by {np.median(worst):.0f} min (middle)')
