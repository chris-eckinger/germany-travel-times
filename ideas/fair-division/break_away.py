# Would a larger part of the group rather meet somewhere else, each of them clearly quicker?   python3 break_away.py <numbers with list.f32> ../../docs/lists.json
import numpy as np, sys, json; P = sys.argv[1]; r = np.random.default_rng(141); names = [q['name'] for q in json.load(open(sys.argv[2]))['lists'][0]['places']]
A = np.fromfile(P + '/list.f32', np.float32).reshape(49, -1)[:, ::9]
def best(X):
    n = len(X); m = X.mean(0); s = np.sort(X, 0); return m.argmin(), (m * (1 + (2 * np.arange(1, n + 1) - n - 1) @ s / (n * np.maximum(s.sum(0), 1e-6)))).argmin(), (X.max(0) + m * 1e-4).argmin()
for n in (3, 4, 5, 6, 8, 10):
    v = []; show = []
    for _ in range(400):
        g = r.choice(49, n, False); X = A[g]; row = []
        for t in best(X):
            for d in (15, 30, 60): row.append(((X < X[:, [t]] - d).sum(0)).max())                 # most people who are all at least d minutes quicker at one other place
        v.append(row)
        if n == 6: show.append((row[1], [names[i] for i in g], names[A[:, best(X)[0]].argmin()]))
    v = np.array(v); half = n // 2 + 1
    print(f'{n} people, more than half ({half}) all quicker elsewhere by over 15 / 30 / 60 min: ' + '; '.join(f'{x} {100*np.mean(v[:,3*k]>=half):3.0f} / {100*np.mean(v[:,3*k+1]>=half):3.0f} / {100*np.mean(v[:,3*k+2]>=half):3.0f}%' for k, x in enumerate(('average', 'short and fair', 'longest trip'))) + f' | two thirds, 30 min: ' + ' / '.join(f'{100*np.mean(v[:,3*k+1]>=np.ceil(2*n/3)):3.0f}' for k in range(3)) + f' | all but one, 30 min: ' + ' / '.join(f'{100*np.mean(v[:,3*k+1]>=n-1):3.0f}' for k in range(3)), flush=True)
    for s in sorted(show, key=lambda s: -s[0])[:3]: print('     ', s)
