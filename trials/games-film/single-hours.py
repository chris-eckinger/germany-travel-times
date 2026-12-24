# Kept detail in every single hour, and whether the wrong tiles can be found without knowing the exact values.
#     python3 single-hours.py HOURS GROUPS SUBSET      HOURS from hours.c (10 places), GROUPS and SUBSET as for kept-detail-lists.py
import sys
import numpy as np
BORDERS = np.array([15, 30, 40, 50, 60, 90, 120, 180, 240, 300, 360, 480, 720, 1080]); colour = lambda v: np.digitize(v, BORDERS)
group, subset = (np.fromfile(name, np.int32) for name in sys.argv[2:4]); n = len(group)
H = np.memmap(sys.argv[1], np.uint16).reshape(-1, n, 24); at = np.empty(group.max() + 1, np.int32); at[group[subset]] = np.arange(len(subset)); cell = at[group]; to = subset[cell]
fine = np.ones(n, bool); fine[subset] = False; rng = np.random.default_rng(1)
rank = rng.random(n); rank[subset] = 2; order = np.lexsort((rank, cell)); first = np.unique(cell[order], return_index=True)[1]; probe = order[first]        # a second exact tile in every cell
def line(name, e, x, ok):
    d = np.abs(e - x)[ok]; c = np.abs(colour(e) - colour(x))[ok]
    return '%s right %.1f two or more off %.3f%% | off by 9 of 10 %.0f, 99 of 100 %.0f, 999 of 1000 %.0f, most %.0f min' % (name, 100 * (c == 0).mean(), 100 * (c > 1).mean(), *np.percentile(d, (90, 99, 99.9)), d.max())
total = {}
for h in (2, 6, 8, 12, 17, 20, 22):
    X = np.array(H[:, :, h], np.float32); D = X - X[:, to]; new, old = 0, slice(1, 9); x = X[new]; ok = fine & (x < 600)
    one = x[to] + D[1]; mean = x[to] + D[old].mean(0); median = x[to] + np.median(D[old], 0)
    lst = X.mean(0); est = lst[to] + D[1:4].mean(0); okl = fine & (lst < 600)
    print('%02d h' % h, line('one new place, 1 old', one, x, ok)); print('    ', line('median of 8 old', median, x, ok)); print('    ', line('list of 10, 3 full', est, lst, okl))
    err = np.abs(median - x); bad = ok & (err > 30); spread = np.percentile(D[old], 85, 0) - np.percentile(D[old], 15, 0); p = np.abs(median - x)[probe][cell]; mix = np.maximum(spread, p)
    out = []
    for name, sign in (('spread of the 8', spread), ('second exact tile', p), ('larger of both', mix)):
        s = sign[ok] + 1e-3 * rng.random(ok.sum()); b = bad[ok]; out.append(name + ' ' + '/'.join('%.0f' % (100 * b[s >= np.quantile(s, 1 - q)].sum() / b.sum()) for q in (.05, .1, .2)))
    print('     more than 30 min off: %.2f%% of the tiles; share of them found in the 5/10/20%% most suspicious: ' % (100 * bad.sum() / ok.sum()) + '; '.join(out), flush=True)
