# One person enters another city or a double weight to pull the meeting closer: how much is gained, and who pays?   python3 false_home.py <numbers with list.f32>
import numpy as np, sys; P = sys.argv[1]; r = np.random.default_rng(81); A = np.fromfile(P + '/list.f32', np.float32).reshape(49, -1)[:, ::9]
def best(X, w):                                                                    # best tile of average, short and fair, longest trip
    m = w @ X / w.sum(); o = np.argsort(X, 0); s = np.take_along_axis(X, o, 0); c = w[o]; b = np.cumsum(c, 0) - c / 2
    return m.argmin(), (m * (2 * (c * s * b).sum(0) / (w.sum() * np.maximum((c * s).sum(0), 1e-6)))).argmin(), (X.max(0) + m * 1e-3).argmin()
names = ('average', 'short and fair', 'longest trip')
for n, number in ((2, 150), (3, 150), (5, 120), (10, 40)):
    lie, dbl = [[] for _ in names], [[] for _ in names]
    for _ in range(number):
        g = r.choice(49, n, False); X = A[g]; w = np.ones(n); true = best(X, w); rest = X[1:]
        end = [best(np.vstack([A[j], rest]), w) for j in range(49)]                # person 0 says "I live in city j"
        two = best(X, np.r_[2., np.ones(n - 1)])
        for v in range(3):
            j = min(range(49), key=lambda j: X[0, end[j][v]])       # best lie, knowing everybody's home
            for box, t in ((lie, end[j][v]), (dbl, two[v])): box[v].append((X[0, true[v]] - X[0, t], rest[:, t].sum() - rest[:, true[v]].sum()))
    for title, box in (('best false home', lie), ('double weight ', dbl)):
        for v in range(3):
            q = np.array(box[v]); print(f'{n:2d} people, {title}, {names[v]:14s}: gains over 15 min in {100*np.mean(q[:,0]>15):3.0f}%, over 1 h in {100*np.mean(q[:,0]>60):3.0f}%, on average {q[:,0].mean():4.0f} min; the others together lose {q[:,1].mean():4.0f} min', flush=True)
