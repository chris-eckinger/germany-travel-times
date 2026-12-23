# Members live in two or three regions: always one place, or turns in proportion to the members?   python3 turns.py <numbers with list.f32>
import numpy as np, sys; P = sys.argv[1]; r = np.random.default_rng(91); A = np.fromfile(P + '/list.f32', np.float32).reshape(49, -1); la, lo = np.load(P + '/lat.npy'), np.load(P + '/lon.npy'); home = A.argmin(1); hy, hx = la[home] * 111.2, lo[home] * 70; A = A[:, ::9]
D = np.hypot(hy[:, None] - hy, hx[:, None] - hx)
def fair(M):  s = np.sort(M, 0); n = len(M); return (M.mean(0) * (1 + (2 * np.arange(1, n + 1) - n - 1) @ s / (n * np.maximum(s.sum(0), 1e-6)))).argmin()
def draw(shares, apart):
    while True:                                                                    # centres of the regions at least so far apart; members in cities within 80 km, each city as often as drawn
        c = r.choice(49, len(shares), False); d = D[np.ix_(c, c)] + np.eye(len(c)) * 1e9
        if d.min() >= apart: return [r.choice(np.flatnonzero(D[k] < 80), n) for k, n in zip(c, shares)]
for shares, turns in (((5, 5), (1, 1)), ((6, 4), (3, 2)), ((8, 2), (4, 1)), ((4, 3, 3), (4, 3, 3)), ((6, 2, 2), (3, 1, 1))):
    for apart in (200, 350):
        rows = {k: [] for k in ('always best average', 'always short and fair', 'turns by members')}
        if len(shares) == 3 and apart == 350: apart = 300
        for _ in range(300):
            g = draw(shares, apart); X = A[np.concatenate(g)]
            for name, M in (('always best average', X[:, [X.mean(0).argmin()]]), ('always short and fair', X[:, [fair(X)]]), ('turns by members', np.repeat(np.stack([X[:, fair(A[k])] for k in g], 1), turns, axis=1))):
                near = (M <= 120).mean(1); rows[name].append((M.mean(), M.mean(1).max(), near.mean(), near.min(), (near == 0).mean(), np.ptp(M.mean(1))))
        for name, v in rows.items():
            q = np.mean(v, 0); print(f'members {str(shares):10s} regions {apart}+ km apart, {name:22s}: average {q[0]:3.0f} min, person with the most {q[1]:3.0f}, most minus least {q[5]:3.0f} | meetings within 2 h of home: average member {100*q[2]:3.0f}%, the worst off {100*q[3]:3.0f}% | members who never have one near: {100*q[4]:3.0f}%', flush=True)
