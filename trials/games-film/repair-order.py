# Which order makes a kept-detail picture right soonest: by closeness to a colour border, by doubt (repair-suspicious.py), or by both together?
#     python3 repair-order.py HOURS GROUPS SUBSET NEW,NEW,...
import sys
import numpy as np
BORDERS = np.array([15, 30, 40, 50, 60, 90, 120, 180, 240, 300, 360, 480, 720, 1080]); colour = lambda v: np.digitize(v, BORDERS)
group, subset = (np.fromfile(name, np.int32) for name in sys.argv[2:4]); n = len(group); cells = len(subset)
H = np.memmap(sys.argv[1], np.uint16).reshape(-1, n, 24); at = np.empty(cells, np.int32); at[group[subset]] = np.arange(cells); cell = at[group]; to = subset[cell]
fine = np.ones(n, bool); fine[subset] = False; rng = np.random.default_rng(1); rank = rng.random(n); rank[subset] = 2
order = np.lexsort((rank, cell)); probe = order[np.unique(cell[order], return_index=True)[1]]; size = np.bincount(cell, minlength=cells); kept = {}
mean = lambda v: np.bincount(cell, v, cells) / size
for new in map(int, sys.argv[4].split(',')):
    old = [p for p in range(len(H)) if p != new][:8]
    for h in (8, 12, 17, 20):
        x = np.array(H[new, :, h], np.float32); D = np.array(H[old, :, h], np.float32); D -= D[:, to]; e = x[to] + np.median(D, 0); ok = fine & (x < 600); err = np.abs(e - x); wrong = ok & (colour(e) != colour(x)); far = ok & (err > 60)
        q = np.percentile(D, (15, 85), 0); spread = q[1] - q[0]; doubt = np.maximum(mean(spread), err[probe]); near = np.abs(e[:, None] - BORDERS).min(1)
        scores = {'border': mean((near < 10).astype(np.float32)), 'doubt': doubt, 'border within own spread': mean(np.exp(-near / (spread / 2 + 1))), 'border within doubt of area': mean(np.exp(-near / (np.maximum(spread, doubt[cell]) / 2 + 1))), 'best for colours': mean(wrong.astype(np.float32))}
        for name, score in scores.items():
            place = np.argsort(-score); share = np.cumsum(size[place]) / n
            w = np.cumsum(np.bincount(cell, wrong, cells)[place]) / wrong.sum(); f = np.cumsum(np.bincount(cell, far, cells)[place]) / far.sum()
            i = np.searchsorted(share, (.1, .2, .4)); kept.setdefault(('day' if h < 15 else 'evening', name), []).append([*(100 - 100 * w[i]), *(100 - 100 * f[i])])
for (h, name), v in kept.items(): print('%-8s %-28s wrong colours left after 10/20/40%%: %.0f/%.0f/%.0f%%   over an hour off left: %.0f/%.0f/%.0f%%' % (h, name, *np.mean(v, 0)))
