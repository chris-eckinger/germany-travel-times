# Typical cases: 5 friends, a club of 12, four people around Frankfurt and one far away, a list of 49. python3 cases.py <numbers of prepare.py> [<folder with the hourly files of the list> <residents.u32 of all tiles>]
import numpy as np, sys, glob, re
P = sys.argv[1]; T = np.fromfile(P + '/times.f32', np.float32).reshape(23, -1); r = np.random.default_rng(3); pop = np.fromfile(P + '/residents.u32', np.uint32).astype(float)
K = np.unique(np.concatenate([r.choice(T.shape[1], 60000, p=pop / pop.sum()), np.fromfile(P + '/stations.i32', np.int32)])); T = T[:, K]      # 60,000 tiles drawn by residents, and the stations
def rules(X):
    n = len(X); m = X.mean(0); top = X.max(0)
    return {'average': m, 'short and fair': ((2 * np.arange(n) + 1) / n ** 2) @ np.sort(X, 0), 'squared': (X ** 2).mean(0), 'Kolm-Pollak, 1 h': top + 60 * np.log(np.exp((X - top) / 60).mean(0)), 'longest trip': top + m * 1e-3}
def show(title, groups):
    out = {}
    for g in groups:
        X = T[g]; without = rules(X[:-1])
        for k, s in rules(X).items(): i = s.argmin(); x = X[:, i]; out.setdefault(k, []).append([x.mean(), x.max(), x[:-1].mean(), x[-1], 100. * (i == without[k].argmin())])
    print(title + '\n   average, longest, average without the last person, the last person, groups (%) with the same place without the last person')
    for k, v in out.items(): print('  %-18s' % k, *('%4.0f' % x for x in np.mean(v, 0)))
show('5 friends', [r.choice(18, 5, False) for _ in range(150)]); show('club of 12', [r.choice(18, 12, False) for _ in range(100)])
far = [np.r_[r.choice([18, 19, 20, 21, 22], 4, False), q] for q in range(18) for _ in range(5)]; show('4 around Frankfurt, the last one far away', far)
out = {}
for g in far:                                                       # five meetings
    X = T[g]; Q = rules(X); base = X[:, Q['short and fair'].argmin()]; middle = X[:, Q['longest trip'].argmin()]; home = X[:, X[-1].argmin()]; total = np.zeros(5)
    for _ in range(5): total += X[:, rules(X + total[:, None])['short and fair'].argmin()]
    for k, v in {'always short and fair': base, 'with memory (idea 2)': total / 5, 'one in five where the far one lives': (4 * base + home) / 5, 'one in five at the shortest longest trip': (4 * base + middle) / 5}.items(): out.setdefault(k, []).append([v[:-1].mean(), v[-1]])
print('five meetings: the four, the far one'); [print('  %-42s %4.0f %4.0f' % (k, *np.mean(v, 0))) for k, v in out.items()]
print('one person cancels: loss for the others in "short and fair" minutes if the place stays: mean, highest tenth, share over 30 min')
for n in (3, 5, 8, 12):
    loss = []
    for _ in range(60):
        X = T[r.choice(18, n, False)]; i = rules(X)['short and fair'].argmin()
        for q in range(n): s = rules(np.delete(X, q, 0))['short and fair']; loss.append(s[i] - s.min())
    print('  %2d  %3.0f %3.0f %3.0f%%' % (n, np.mean(loss), np.quantile(loss, .9), 100 * (np.array(loss) > 30).mean()))
if len(sys.argv) > 3:
    all_ = np.fromfile(sys.argv[3], np.uint32); keep = np.flatnonzero(all_ > 0); w = np.r_[np.zeros(6), np.full(4, .5), np.full(6, 1 / 6), np.full(4, .5), np.zeros(4)]; w /= w.sum()
    files = sorted(glob.glob(sys.argv[2] + '/*_*.u16'), key=lambda f: int(re.search(r'_(\d+)\.u16', f)[1])); X = np.stack([(np.fromfile(f, np.uint16).reshape(-1, 24)[keep] @ w).astype(np.float32) for f in files])
    X.tofile(P + '/list.f32'); lat, lon = np.load(P + '/lat.npy'), np.load(P + '/lon.npy'); print('the list,', len(X), 'places: average, median, longest, places within 3 h, 4 h, 5 h')
    for k, s in rules(X).items(): i = s.argmin(); x = X[:, i]; print('  %-18s %.2f, %.2f  %4.0f %4.0f %4.0f   %d %d %d' % (k, lat[i], lon[i], x.mean(), np.median(x), x.max(), *((x <= h).sum() for h in (180, 240, 300))))
