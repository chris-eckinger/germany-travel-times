# After kept detail from 8 old pictures: work out the most suspicious areas (whole coarse cells) exactly. What is still wrong, against the same number of areas at random and the best possible choice?
#     python3 repair-suspicious.py HOURS GROUPS SUBSET NEW,NEW,...      as single-hours.py; NEW: which of the 10 places is the new one
import sys
import numpy as np
BORDERS = np.array([15, 30, 40, 50, 60, 90, 120, 180, 240, 300, 360, 480, 720, 1080]); colour = lambda v: np.digitize(v, BORDERS)
group, subset = (np.fromfile(name, np.int32) for name in sys.argv[2:4]); n = len(group); cells = len(subset)
H = np.memmap(sys.argv[1], np.uint16).reshape(-1, n, 24); at = np.empty(cells, np.int32); at[group[subset]] = np.arange(cells); cell = at[group]; to = subset[cell]
fine = np.ones(n, bool); fine[subset] = False; rng = np.random.default_rng(1); rank = rng.random(n); rank[subset] = 2
order = np.lexsort((rank, cell)); probe = order[np.unique(cell[order], return_index=True)[1]]; size = np.bincount(cell, minlength=cells); kept = {}
for new in map(int, sys.argv[4].split(',')):
    old = [p for p in range(len(H)) if p != new][:8]
    for h in (8, 12, 17, 20):
        x = np.array(H[new, :, h], np.float32); D = np.array(H[old, :, h], np.float32); D -= D[:, to]; e = x[to] + np.median(D, 0); ok = fine & (x < 600); err = np.abs(e - x); wrong = colour(e) != colour(x)
        q = np.percentile(D, (15, 85), 0); spread = q[1] - q[0]; signal = np.maximum(np.bincount(cell, spread, cells) / size, err[probe])
        def left(score, share):
            o = np.argsort(-score); done = np.zeros(cells, bool); done[o[np.cumsum(size[o]) <= share * n]] = True; todo = ok & ~done[cell]; d = np.where(todo, err, 0)[ok]
            return (100 * (wrong & todo).sum() / ok.sum(), 100 * (d > 30).mean(), 100 * (d > 60).mean(), np.percentile(d, 99.9))
        for name, score, share in (('nothing', signal, 0), ('suspicious 10%', signal, .1), ('suspicious 20%', signal, .2), ('suspicious 30%', signal, .3), ('random 20%', rng.random(cells), .2), ('best 20%', np.bincount(cell, np.where(ok, np.maximum(err - 30, 0), 0), cells) / size, .2)):
            kept.setdefault((h, name), []).append(left(score, share))
for (h, name), v in kept.items(): print('%02d h, exact: %-15s wrong colour %.1f%%, over 30 min off %.2f%%, over 60 min %.3f%%, 999 of 1000 below %.0f min' % (h, name, *np.mean(v, 0)))
