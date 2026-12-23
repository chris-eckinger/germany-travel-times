# A wedding: two families of different size. Does every guest count, or every side?  And: how often must a place be counted to stay close?   python3 two_sides.py <folder of the workplaces>
import numpy as np, glob, sys
F = sys.argv[1]; J = np.load(F + '/jobs.npy'); n = len(glob.glob(F + '/m.*')); T = np.empty((len(J), 60000), np.float32)
for p in range(n): T[p::n] = np.fromfile(f'{F}/m.{p}', np.float32).reshape(-1, 60000)
r = np.random.default_rng(47); q = np.median; km = np.hypot((J[:, None, 0] - J[None, :, 0]) * 111.2, (J[:, None, 1] - J[None, :, 1]) * 70); X = np.ascontiguousarray(T[:, ::4])
print('six places per side, all within 60 km of the middle of that side; the sides 150 to 450 km apart; minutes: larger side / smaller side')
for big, small in ((1, 1), (3, 2), (2, 1), (4, 1)):
    out = []
    while len(out) < 400:
        a, b = r.integers(len(J), size=2)
        if not 150 < km[a, b] < 450: continue
        A, B = [np.flatnonzero(km[k] < 60) for k in (a, b)]
        if min(len(A), len(B)) < 6: continue
        x, y = X[r.choice(A, 6, False)], X[r.choice(B, 6, False)]; mx, my = x.mean(0), y.mean(0); every = (big * mx + small * my).argmin(); side = (mx + my).argmin()
        w = np.r_[np.full(6, big), np.full(6, small)] / (6 * (big + small)); t = np.r_[x, y]; m = w @ t; o = np.argsort(t, 0); s = np.take_along_axis(t, o, 0); W = w[o]; C = np.cumsum(W, 0) - W / 2; fair = (m * (1 + (2 * (C - .5) * W * s).sum(0) / m)).argmin(); worst = np.maximum(mx, my).argmin()
        out.append([[mx[i], my[i]] for i in (every, side, fair, worst)])
    a = np.array(out); print(f'  {big}:{small}  ' + '   '.join(f'{name} {q(a[:,i,0]):.0f}/{q(a[:,i,1]):.0f}, one side travels twice the other {(a[:,i].max(1) > 2*a[:,i].min(1)).mean():.0%}' for i, name in enumerate(('every guest', 'every side', '"Short and fair"', 'even sides'))))
print('one place that must be close, counted g times, the others once: minutes to it (middle), within 30 minutes')
for k in (2, 3, 4, 5, 8):
    line = []
    for g in sorted({1, 2, 3, k - 1, k, k + 1}):
        d = [];  [d.append(t[0, (g * t[0] + t[1:].sum(0)).argmin()]) for t in (X[r.choice(len(J), k, False)] for _ in range(300))]; d = np.array(d); line.append(f'{g}x {q(d):.0f}, {(d <= 30).mean():.0%}')
    print(f'  {k} places: ' + ' | '.join(line))
