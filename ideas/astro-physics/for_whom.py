# for_whom.py FOLDER : "Where is it quicker than here?" compares averages. How often is a quicker tile slower for one of the people?
import numpy as np, sys
D = np.zeros(24); D[6:22] = 1 / 16; T = np.fromfile(sys.argv[1] + '/out/ref0e', '<u2').reshape(-1, 19989, 24).astype('f4') @ D; r = np.random.default_rng(7)
for n in (2, 3, 5):
    for label, most in (('up to 10 h from here', 600), ('up to 2 h from here', 120)):
        out = []
        for _ in range(4000):
            if len(out) == 300: break
            h = r.integers(T.shape[1]); close = np.flatnonzero(T[:, h] < most)          # here first, then places that are near enough to it
            if len(close) < n: continue
            X = T[r.choice(close, n, False)]
            d = X - X[:, [h]]; blue = d.mean(0) <= -10
            if blue.sum() < 20: continue
            w = d.max(0)[blue]; out.append((np.mean(w > 10), np.mean(w > 30), np.mean(w <= 0), np.mean(d.min(0)[~blue & (d.mean(0) < 10)] < -30) if (~blue & (d.mean(0) < 10)).any() else 0, float((w <= 0).sum() == 0)))
        a = np.array(out); print(f'{n} places, {label} ({len(a)} cases): of the quicker tiles, somebody loses over 10 min in {100*a[:,0].mean():.0f}%, over 30 min in {100*a[:,1].mean():.0f}%; nobody loses in {100*a[:,2].mean():.0f}%; no tile at all where nobody loses: {100*a[:,4].mean():.0f}% of cases')
