# Brothers and sisters share the visits to a parent.   python3 visiting_parents.py <numbers: times.f32 (23 cities), order, lat.npy, lon.npy, residents.u32>
import sys, numpy as np
P = sys.argv[1]; la, lo = np.load(P + '/lat.npy'), np.load(P + '/lon.npy'); pop = np.fromfile(P + '/residents.u32', np.uint32).astype(float); T = np.memmap(P + '/times.f32', np.float32, 'r').reshape(-1, len(la)); n = len(T)
r = np.random.default_rng(66); parent = r.choice(len(la), 6000, p=pop / pop.sum()); D = np.array(T[:, parent], float); print(n, 'cities; parents live where residents live')
hm = lambda m: f'{int(round(m)) // 60} h {int(round(m)) % 60:02d}'
for size in (2, 3, 4):
    out = []
    for k in range(6000):
        g = r.choice(n, size, False); t = np.sort(D[g, k])
        if t[0] > 120 or t[-1] < 2 * t[0]: continue                       # one child near by, one at least twice as far
        same = t / size; hours = 1 / t; hours /= hours.sum(); half = (1 / size + hours) / 2      # shares of the visits
        out.append([t[0], t[-1], t.mean(), size / (1 / t).sum(), hours[0], hours[-1], t[-1] / t[0], (half * t).sum(), half[0], *(lambda q: (q[0] / q.sum(), q[-1] / q.sum(), 2 * (q / q.sum() * t).sum()))(1 / (2 * t + 240))])
    o = np.array(out); m = np.median(o, 0); N = 48      # visits a year, there and back
    print(f'\n{size} children, {len(o)} families: nearest {hm(m[0])}, furthest {hm(m[1])}')
    print(f'  equally often:   a visit costs {hm(m[2] * 2)} on the way; of {N} visits a year everybody makes {N / size:.0f}; the furthest travels {m[1] * 2 * N / size / 60:.0f} h, the nearest {m[0] * 2 * N / size / 60:.0f} h')
    print(f'  equal hours:     a visit costs {hm(m[3] * 2)}; the nearest makes {100 * m[4]:.0f}% of the visits, the furthest {100 * m[5]:.0f}%; everybody travels {np.median(2 * N * o[:, 3] / size / 60):.0f} h')
    print(f'  half way between: a visit costs {hm(m[7] * 2)}, the nearest makes {100 * m[8]:.0f}%')
    print(f'  equal hours, four hours of visit counted: the nearest makes {100 * m[9]:.0f}%, the furthest {100 * m[10]:.0f}%, a visit costs {hm(m[11])} on the way')
