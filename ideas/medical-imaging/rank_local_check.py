"""python3 rank_local_check.py W FOLDER NAME...: the local measures with a stop (rank_local, FOLDER/NAME.0..3) against the full count (rank_truth). "Overall", Monday-Thursday, 160 tiles."""
from common import *
from scipy.stats import spearmanr
F = sys.argv[2]; w = WEIGHTS['overall']
def read(n, k):
    p = [np.fromfile(f'{F}/{n}.{i}', 'f8').reshape(-1, 24, k) for i in range(4)]; o = np.empty((sum(map(len, p)), 24, k))
    for i in range(4): o[i::4] = p[i]
    return np.einsum('thk,h->tk', o, w)
full = read('truth', 4)[:, 1:]
for n in sys.argv[3:]:
    x = read(n, 3); print(n + ':', '; '.join(f'{name}: off by {np.median(np.abs(x[:, k] / full[:, k] - 1)):.2%} (worst {np.max(np.abs(x[:, k] / full[:, k] - 1)):.1%}), order {spearmanr(x[:, k], full[:, k])[0]:.5f}' for k, name in enumerate(('within 45 min', 'within 2 h', 'gravity'))))
