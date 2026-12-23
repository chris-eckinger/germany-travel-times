"""python3 rank_check.py W FOLDER: how well do N searches TO drawn residents replace the full count FROM each tile? "Overall", Monday-Thursday. 120 tiles drawn by residents, 40 among all inhabited tiles."""
from common import *
from scipy.stats import spearmanr
F = sys.argv[2]; W24 = WEIGHTS['overall']; K = 160
def read(n, shape, kind):
    p = [np.fromfile(f'{F}/{n}.{i}', kind).reshape(shape) for i in range(4)]; o = np.empty((sum(map(len, p)),) + p[0].shape[1:], p[0].dtype)
    for i in range(4): o[i::4] = p[i]
    return o
full = np.einsum('thk,h->tk', read('truth', (-1, 24, 4), 'f8'), W24); g = np.where(np.arange(65536) < 1440, np.exp2(-np.arange(65536) / 20.0), 0); names = ('minutes to everybody (mean)', 'residents within 45 min', 'residents within 2 h', 'gravity, half-life 20 min')
print('full count, middle tile and range:', '; '.join(f'{n} {np.median(full[:, k]):.4g} ({full[:, k].min():.3g} to {full[:, k].max():.3g})' for k, n in enumerate(names)))
for kind in ('golden', 'chance'):
    v = read(kind, (-1, K, 24), "<u2")
    m = np.stack([(np.minimum(v, 1440) @ W24), (v <= 45) @ W24, (v <= 120) @ W24, g[v] @ W24], -1)
    for n in (16, 32, 64, 128, 256, 512, 1024):
        part = [m[a:a + n].mean(0) for a in range(0, 1024 - n + 1, n)][:8]; line = []
        for k, name in enumerate(names):
            e = [p[:, k] - full[:, k] for p in part]; r = np.mean([spearmanr(p[:, k], full[:, k])[0] for p in part]); rel = np.median(np.abs(e) / full[:, k])
            line.append(f'{name.split(",")[0].split(" (")[0]}: off by {np.median(np.abs(e)):.1f} min, 9 of 10 below {np.quantile(np.abs(e), .9):.1f}, same shift for all taken out {np.median([np.abs(x - np.median(x)) for x in e]):.1f}, order {r:.4f}' if k == 0 else f'{name.split(",")[0]}: {rel:.0%}, order {r:.3f}')
        print(f'{kind} {n}: ' + '; '.join(line))
