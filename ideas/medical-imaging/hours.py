# Idea: fewer hours measured (k-t PCA), and one result kept as a few numbers per tile (low rank over the hours).
from common import *
rng = np.random.default_rng(1)
for name in sys.argv[2:]:
    F = field(name).astype('f4'); print('==', name, F.shape)
    # basis from other places: random tiles of the 49, judged on the 47 random places
    train = F[:49].reshape(-1, 24)[rng.integers(49 * 19989, size=200000)]; test = F[49:].reshape(-1, 24)
    mean = train.mean(0)
    v = np.linalg.svd(train - mean, full_matrices=False)[2]
    share = lambda V, w: [100 * (step(np.minimum(V @ w, 1440)) == step(test @ w)).mean(), np.abs(V @ w - test @ w).mean()]
    print('kept numbers per tile, universal basis: same colour % (mean error min)')
    for r in (2, 3, 4, 6, 8, 12):
        V = (test - mean) @ v[:r].T @ v[:r] + mean
        print(r, '  '.join(f'{k} {share(V, w)[0]:.1f} ({share(V, w)[1]:.1f})' for k, w in WEIGHTS.items()))
    print('only some hours calculated, the rest predicted by regression')
    for hours in ([7, 11, 17], [7, 9, 12, 15, 18], [6, 8, 10, 13, 16, 18], [6, 8, 10, 12, 14, 16, 18], [7, 13, 18], [8, 17]):
        A = np.c_[train[:, hours], np.ones(len(train))]; w = WEIGHTS['overall']
        X = np.linalg.lstsq(A, train @ w, rcond=None)[0]; y = np.c_[test[:, hours], np.ones(len(test))] @ X
        e = np.abs(y - test @ w); print(hours, f'overall {100 * (step(np.clip(y, 0, 1440)) == step(test @ w)).mean():.1f}%  mean {e.mean():.1f}  99% {np.quantile(e, .99):.0f}  largest {e.max():.0f}')
