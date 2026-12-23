# A home for two jobs: how many other cities stay within an hour if a job changes? python3 two_jobs.py <numbers of prepare.py> ../../docs/lists.json
import numpy as np, sys, json, itertools; P = sys.argv[1]
T = np.fromfile(P + '/times.f32', np.float32).reshape(23, -1); L = np.fromfile(P + '/list.f32', np.float32).reshape(49, -1)
la, lo = np.load(P + '/lat.npy'), np.load(P + '/lon.npy'); far = np.fromfile(P + '/stations.i32', np.int32)
places = json.load(open(sys.argv[2]))['lists'][0]['places']   # must be the list, in the order, that cases.py wrote to list.f32
km = lambda t, a, b: np.hypot((la[t] - a) * 111, (lo[t] - b) * 70)
st = [int(km(slice(None), p['latitude'], p['longitude']).argmin()) for p in places]; X = list(L)
for i, t in enumerate(far[:19]):   # the first 19 of prepare.py's stations, without the four small towns around Frankfurt, if more than 12 km from the list's places
    if min(km(t, la[s], lo[s]) for s in st[:49]) > 12: X.append(T[i]); st.append(int(t))
X = np.stack(X); D = X[:, st]; W = X <= 60; R = W.sum(0); rows = []
for a, b in itertools.combinations(range(len(st)), 2):
    if not 30 <= (D[a, b] + D[b, a]) / 2 <= 120: continue
    m = (X[a] + X[b]) / 2; o = R - W[a] - W[b]; k = m.argmin(); near = m <= m.min() + 5; end = max(o[st[a]], o[st[b]])
    rows.append((o[k], o[near].max(), end, min(X[a, k], X[b, k]) <= 12, o[near].max() > o[k], o[near].max() > end))
print(len(st), 'cities,', len(rows), 'pairs of jobs 30 to 120 minutes apart; other cities within an hour: at the lowest average, best within 5 minutes of it, at the better of the two job cities;')
print('share of pairs: lowest average lies at one job, 5 minutes gain a city, and gain more than the better job city'); print(*np.mean(rows, 0).round(2))
