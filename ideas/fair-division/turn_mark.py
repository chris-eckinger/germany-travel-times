# "Does everybody do better than by visiting each other in turn?": python3 turn_mark.py <folder of turn_mark_draw.py with m.0 to m.3>
import numpy as np, sys
F = sys.argv[1]; d = np.load(F + '/draw.npz'); w = d['who']; n = len(w); T = np.empty((n, len(d['place'])), np.float32)
for p in range(4): T[p::4] = np.fromfile(f'{F}/m.{p}', np.float32).reshape(-1, T.shape[1])
T = np.minimum(T, 1440); H = T[:, :n].copy(); np.fill_diagonal(H, 0); T[np.arange(n), np.arange(n)] = 0; r = np.random.default_rng(50)
km = np.hypot((w[:, None, 0] - w[None, :, 0]) * 111.2, (w[:, None, 1] - w[None, :, 1]) * 70)
def fair(x): k = len(x); s = np.sort(x, 0); return x.mean(0) * (1 + ((2 * np.arange(k) - k + 1) @ s) / (k * np.maximum(s.sum(0), 1e-6)))
print('mark = own average if the group visits each other in turn (own home 0 min). Shares of 400 groups; minutes are middle values')
print('group | average in turn | a place where all beat their mark: any, with all >= 15 min | best average: all beat it, average, worst person against mark | short and fair: the same | shortest longest trip: the same | best sum among the places where all beat it: extra average | largest product of savings: average, longest; short and fair longest | who misses the mark at the best average: has the longest trip, lives most central')
for name, far in (('within 60 km', 60), ('anywhere', 2000)):
    for k in (2, 3, 4, 5, 6, 8):
        R = []; W = []
        while len(R) < 400:
            a = r.integers(n); near = np.flatnonzero(km[a] < far); near = near[near != a]
            if len(near) < k: continue
            g = np.r_[a, r.choice(near, k - 1, False)]; x = T[g]; mark = H[np.ix_(g, g)].mean(1); save = mark[:, None] - x; ok = save.min(0); m = x.mean(0); s = fair(x); L = x.max(0)
            i, j, l = m.argmin(), s.argmin(), L.argmin(); inside = ok >= 0; e = np.where(inside, m, 1e9).min() - m[i] if inside.any() else np.nan
            q = np.where(ok > 0, np.log(np.maximum(save, 1e-3)).sum(0), -1e9).argmax() if (ok > 0).any() else -1
            R.append([mark.mean(), inside.any(), (ok >= 15).any(), ok[i] >= 0, m[i], ok[i], ok[j] >= 0, m[j], ok[j], ok[l] >= 0, m[l], ok[l], e, m[q] if q >= 0 else np.nan, L[q] if q >= 0 else np.nan, L[j] if q >= 0 else np.nan, L[i]])
            if ok[i] < 0: b = save[:, i].argmin(); W.append((b == x[:, i].argmax(), b == mark.argmin(), b == mark.argmax()))
        R = np.array(R, float); c = R.mean(0); z = np.nanmedian(R, 0); v = 100 * np.mean(W, 0) if W else [0, 0, 0]
        print(f'{name} {k} | {z[0]:.0f} | {100*c[1]:.0f}% {100*c[2]:.0f}% | {100*c[3]:.0f}% {z[4]:.0f} {z[5]:+.0f} | {100*c[6]:.0f}% {z[7]:.0f} {z[8]:+.0f} | {100*c[9]:.0f}% {z[10]:.0f} {z[11]:+.0f} | {z[12]:.1f} (mean {np.nanmean(R[:,12]):.1f}) | {z[13]:.0f} {z[14]:.0f}; {z[15]:.0f}; best average longest {z[16]:.0f} | longest {v[0]:.0f}%, central {v[1]:.0f}%, remote {v[2]:.0f}%')
