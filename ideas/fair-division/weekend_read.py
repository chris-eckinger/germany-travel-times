# A weekend together, read from the output of weekend.c: python3 weekend_read.py <folder of weekend_places.py> <prefix of weekend.c>
import numpy as np, json, sys
F, P = sys.argv[1:3]; C = json.load(open(F + '/cities.json')); W = np.load(F + '/where.npy'); N, K = len(W), len(C); names = [c[0] for c in C]; country = np.array([c[1] for c in C]); NEVER = 0x3fffffff
load = lambda kind, columns, t: np.stack([np.fromfile(f'{P}.{kind}.{c}', t).reshape(N, columns) for c in range(K)])
usual, back = load('usual', 24, np.uint16).astype(np.float32), load('back', 24, np.uint16).astype(np.float32); friday, sunday = load('friday', 5, np.int32), load('sunday', 3, np.int32)
w = np.zeros(24); w[6:10] = 1.5; w[10:16] = 1; w[16:20] = 1.5; w /= w.sum(); mean = usual @ w; best = usual[:, :, 6:20].min(2)
def awake(t): t = t / 3600; d = np.floor(t / 24); return d * 15 + np.clip(t - d * 24, 8, 23) - 8          # hours between 8 and 23 up to this moment (after Friday 0:00)
come = np.where(friday[:, :, 2] < NEVER, friday[:, :, 2], 4 * 86400).astype(np.float64); go = np.where(sunday[:, :, 1] >= 0, sunday[:, :, 1] + 2 * 86400, 0).astype(np.float64)
reach = mean < 1400
print('usual average against the best hour of leaving, city to city:')
for a, b in ((0, 120), (120, 240), (240, 360), (360, 480), (480, 600), (600, 900)):
    x = [(mean[i, j], best[i, j]) for i in range(K) for j in range(K) if i != j and a <= best[i, j] < b]
    if x: x = np.array(x); print(f'  best hour {a//60} to {b//60} h: {len(x):3d} pairs, best {np.median(x[:,1])/60:.1f} h, average {np.median(x[:,0])/60:.1f} h, difference {np.median(x[:,0]-x[:,1]):.0f} min')
def groups(size, far, number, r):
    km = np.hypot((W[:K, None, 0] - W[None, :K, 0]) * 111.2, (W[:K, None, 1] - W[None, :K, 1]) * 111.2 * np.cos(np.radians(51))); out = {}
    for _ in range(400 * number):                       # every group once; small distances have fewer than asked for
        g = np.sort(r.choice(K, size, False))
        if len(set(country[g])) >= 3 and km[np.ix_(g, g)].max() < far: out[tuple(g)] = g
        if len(out) == number: break
    return list(out.values())
def rules(g):
    m = mean[g]; avg, top = m.mean(0), m.max(0); s = np.sort(m, 0); n = len(g); gini = (2 * (np.arange(1, n + 1)[:, None] * s).sum(0) / (n * s.sum(0)) - (n + 1) / n); return avg, top, avg * (1 + gini)
def hours(g): return np.maximum(0, awake(go[g].min(0)) - awake(come[g].max(0)))
if __name__ == '__main__':
    for leave, label in ((1, 14), (2, 16)):
        arrive = np.where(friday[:, :, leave] < NEVER, friday[:, :, leave], 4 * 86400); r = np.random.default_rng(4); print(f'everybody there by Friday midnight, leaving at {label}:00')
        for size, far in ((3, 700), (3, 900), (3, 1200), (5, 900), (5, 1200)):
            rows = []
            for g in groups(size, far, 300, r):
                avg, top, fair = rules(g); ok = arrive[g].max(0) <= 86400; i = avg.argmin(); rows.append((ok.any(), ok[i], ok[top.argmin()], ok[fair.argmin()], avg[ok].min() - avg[i] if ok.any() else np.nan))
            x = np.array(rows, float); lost = (x[:, 0] == 1) & (x[:, 1] == 0); extra = x[lost, 4]
            print(f'  {size} cities within {far} km, {len(x)} groups: possible somewhere {100*x[:,0].mean():.0f}%, at the best average {100*x[:,1].mean():.0f}%, shortest longest trip {100*x[:,2].mean():.0f}%, short and fair {100*x[:,3].mean():.0f}% | missed at the best average {100*lost.mean():.0f}% of all groups, there it costs {np.median(extra):.0f} min more on average (at most 30 min: {100*np.mean(extra<=30):.0f}% of them)')
    r = np.random.default_rng(4)
    for size, far in ((3, 700), (3, 1200), (5, 1200), (5, 1800)):
        rows = []
        for g in groups(size, far, 300, r):
            avg, top, fair = rules(g); h = hours(g); ok = avg < 1400; a, t, f = (np.where(ok, v, 1e9).argmin() for v in (avg, top, fair)); b = h.argmax(); near = np.flatnonzero(avg <= avg[a] + 30)
            rows.append((h[b], h[a], h[t], h[f], h[near].min(), h[near].max(), avg[a], avg[b], top[a], top[b]))
        x = np.array(rows); q = np.median(x, 0)
        print(f'{size} cities within {far} km, {len(x)} groups | waking hours together: best {q[0]:.1f}, at best average {q[1]:.1f}, shortest longest trip {q[2]:.1f}, short and fair {q[3]:.1f} | over 2 h lost: {100*np.mean(x[:,0]-x[:,1]>2):.0f}%, {100*np.mean(x[:,0]-x[:,2]>2):.0f}%, {100*np.mean(x[:,0]-x[:,3]>2):.0f}% | among places within 30 min of the best average: {q[4]:.1f} to {q[5]:.1f} h | average {q[6]/60:.1f} h, at most hours {q[7]/60:.1f} h')
