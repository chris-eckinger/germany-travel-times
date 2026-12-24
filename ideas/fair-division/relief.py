# What does a shorter longest trip cost the others? python3 relief.py <folder of prepare.py>
import numpy as np, sys
P = sys.argv[1]; N = open(P + '/order').read().split(); la, lo = np.load(P + '/lat.npy'), np.load(P + '/lon.npy'); T = np.fromfile(P + '/times.f32', np.float32).reshape(len(N), -1)
w = np.fromfile(P + '/residents.u32', np.uint32); ok = np.flatnonzero(w >= 1000); la, lo, T = la[ok], lo[ok], T[:, ok]; r = np.random.default_rng(56); t = lambda v: f'{int(v)//60}:{int(v)%60:02d}'
print('start: the best average. Longest trip at least 30, 60, 90 min shorter: possible in | others together lose per minute the longest traveller there saves | extra minutes for each other person, middle and worst tenth | average of all rises by | under 10 min for each other person')
for k in (3, 4, 5, 6):
    G = [r.choice(18, k, False) for _ in range(400)]
    for d in (30, 60, 90):
        R = []
        for g in G:
            x = T[g]; m = x.mean(0); a = m.argmin(); A = x[:, a]; L = A.argmax(); c = np.where(x.max(0) <= A.max() - d, m, 1e9); b = c.argmin()
            if c[b] > 1e8: continue
            B = x[:, b]; save = A[L] - B[L]; lose = np.delete(B - A, L).sum(); R.append((lose / save, lose / (k - 1), m[b] - m[a]))
            if k == 4 and d == 60 and len(R) <= 5: print('   ', [N[i] for i in g], 'best average', (round(float(la[a]), 2), round(float(lo[a]), 2)), [t(v) for v in A], '->', (round(float(la[b]), 2), round(float(lo[b]), 2)), [t(v) for v in B])
        v = np.array(R); print(f'{k} people, {d} min: {len(R)/4:.0f}% | {np.median(v[:,0]):.2f} | {np.median(v[:,1]):.0f}, {np.quantile(v[:,1], .9):.0f} | {np.median(v[:,2]):.0f} | {100*(v[:,1]<10).mean():.0f}%')
