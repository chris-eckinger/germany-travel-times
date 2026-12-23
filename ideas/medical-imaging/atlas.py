# Idea: "average body": times from 256 big stations are known beforehand; of a new place only its surroundings are calculated exactly (region search), the rest comes from the atlas.
from common import *
w = WEIGHTS['overall'].astype('f4'); T = np.empty((256, 19989), 'f4')
for i in range(4): T[i::4] = np.fromfile(f'{S}/out/hub.{i}', '<u2').reshape(-1, 19989, 24) @ w
H = np.concatenate([np.fromfile(f'{S}/out/ph{i}', '<u2').reshape(-1, 256, 24) for i in range(3)]) @ w       # [place][hub]
F = field('wf') @ w; train, test = np.arange(49), np.arange(49, 96)
def estimate(p, near):
    P = H[p]; use = P <= max(near, np.partition(P, 3)[3]); return (P[use][:, None] + T[use]).min(0)
for near in (90, 150, 240, 1440):
    E = np.stack([estimate(p, near) for p in range(96)]); bins = np.array([0, 60, 120, 180, 240, 300, 360, 480, 720, 1080, 1441]); k = lambda e: np.searchsorted(bins, e, 'right') - 1
    off = np.array([np.median((E - F)[train][k(E[train]) == b]) if (k(E[train]) == b).any() else 0 for b in range(12)]); C = np.clip(E - off[k(E)], 0, 1440); t, c = F[test], C[test]; same = step(c) == step(t)
    far = c > 120
    print(f'hubs up to {near} min away: too long by (median, training) {np.round(off[:10])}; same colour {100 * same.mean():.1f}%, one step at most {100 * (abs(step(c) - step(t)) <= 1).mean():.1f}%, middle error {np.median(abs(c - t)):.0f}; worst place {100 * same.mean(1).min():.0f}%; true time <2 h {100 * same[t < 120].mean():.0f}%, 2-6 h {100 * same[(t >= 120) & (t < 360)].mean():.0f}%, >6 h {100 * same[t >= 360].mean():.0f}%; with everything under 2 h exact {100 * (same | (t < 120)).mean():.1f}%, under 3 h exact {100 * (same | (t < 180)).mean():.1f}%')
