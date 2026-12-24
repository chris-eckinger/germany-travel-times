# Does every home have its own share of every long trip, the same wherever one goes?   python3 own_share.py <folder of workplaces.c: 1,200 destinations x 60,000 homes>
# Model: minutes = share of the destination + share of the home + c x distance (two-way fit, only pairs over 100 km).
import sys, numpy as np
P = sys.argv[1]; H = np.load(P + '/homes.npy'); J = np.load(P + '/jobs.npy'); M = np.empty((len(J), 60000), np.float32)
for k in range(4): M[k::4] = np.fromfile(f'{P}/m.{k}', np.float32).reshape(-1, 60000)
r = np.random.default_rng(1); hs = r.choice(60000, 12000, False); H, M = H[hs], M[:, hs]
km = lambda A, B: np.hypot((A[:, None, 0] - B[None, :, 0]) * 111.2, (A[:, None, 1] - B[None, :, 1]) * 111.2 * np.cos(np.radians(51)))
D = km(J, H); perm = r.permutation(len(J)); half = perm[:600], perm[600:]
def fit(rows):
    T, d = M[rows], D[rows]; w = (d > 100) & (T < 1200); a, b, c = np.zeros(len(rows)), np.zeros(T.shape[1]), .8
    for _ in range(40):
        a = np.where(w, T - b - c * d, 0).sum(1) / w.sum(1); b = np.where(w, T - a[:, None] - c * d, 0).sum(0) / w.sum(0); q = T - a[:, None] - b; c = (np.where(w, q * d, 0)).sum() / np.where(w, d * d, 0).sum()
    return a, b, c, w
a1, b1, c1, w1 = fit(half[0]); a2, b2, c2, w2 = fit(half[1]); T, d = M[half[1]], D[half[1]]
print('homes seen from two separate halves of the destinations: correlation of the share', np.corrcoef(b1, b2)[0, 1].round(3), ', middle difference', np.median(np.abs(b1 - b2 - np.median(b1 - b2))).round(1), 'min'); b1 = b1 - np.median(b1)
print('share of the home, 10/25/50/75/90%:', np.quantile(b1, [.1, .25, .5, .75, .9]).round())
v = lambda x: x[w2].var(); base = T - a2[:, None] * 0; print('minutes over 100 km: spread explained by distance alone', round(1 - v(T - c2 * d - (T - c2 * d)[w2].mean()) / v(T), 2), ', with both shares (home share learnt from the other destinations)', round(1 - v(T - a2[:, None] - c2 * d - b1) / v(T), 2))
# homes close to each other: is the difference the same for all distant destinations?
E = km(H[:3000], H); i, j = np.nonzero((E > 1) & (E < 10)); s = r.choice(len(i), 4000, False); i, j = i[s], j[s]; x = T[:, i] - T[:, j]; far = (d[:, i] > 100) & (T[:, i] < 1200) & (T[:, j] < 1200); x = np.where(far, x, np.nan); pred = b1[i] - b1[j]; med = np.nanmedian(x, 0)
print('two homes 1 to 10 km apart: middle size of the difference', np.nanmedian(np.abs(med)).round(), 'min; it varies between destinations by (middle half)', np.nanmedian(np.nanquantile(x, .75, 0) - np.nanquantile(x, .25, 0)).round(), 'min')
for lo, hi in ((0, 10), (10, 20), (20, 40), (40, 999)):
    k = (np.abs(pred) >= lo) & (np.abs(pred) < hi); g = np.nanmean(np.sign(x[:, k]) == np.sign(pred[k]), where=np.isfinite(x[:, k])); print(f'   shares differ by {lo} to {hi} min ({100 * k.mean():.0f}% of pairs): the home with the smaller share is quicker for {100 * g:.0f}% of the destinations')
# groups: is the same person last wherever they meet?
for reach, name in ((60, 'one region'), (1000, 'all of Germany')):
    for n in (3, 5):
        same = []; own = []; best_ = []; save = []; gap = []
        while len(same) < 1500:
            p = r.integers(12000); near = np.flatnonzero(np.hypot((H[:, 0] - H[p, 0]) * 111.2, (H[:, 1] - H[p, 1]) * 70) < reach)
            if len(near) < 50: continue
            g = np.r_[p, r.choice(near, n - 1, False)]; t = M[:, g]; m = t.mean(1); good = m <= m.min() + 15; last = t[good].argmax(1); k = m.argmin(); f = np.bincount(last, minlength=n)
            if good.sum() < 3: continue
            same.append(f.max() / len(last)); own.append(f.argmax() == b1[g].argmax()); s_ = np.sort(t[k]); gap.append(s_[-1] - s_[-2])
        print(f'{n} people, {name}: at places within 15 min of the best average the same person is last at {100 * np.mean(same):.0f}% of them (chance {100 / n:.0f}%); it is the one with the largest own share in {100 * np.mean(own):.0f}%; last person behind the second to last by {np.median(gap):.0f} min')
