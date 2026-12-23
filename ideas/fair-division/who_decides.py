# Which of your places decide the result, and which could be left out?  And: the middle person instead of the average.   python3 who_decides.py <numbers with list.f32> ../../docs/lists.json
# Left out without a trace = the best place without it is also (within 2%) a best place with it, and lies less than 15 km away.
import numpy as np, sys, json; P = sys.argv[1]; r = np.random.default_rng(181); names = [{'MESA München': 'München', 'TU Dresden': 'Dresden', 'Nürnberg-Erlangen-Fürth': 'Nürnberg'}.get(q['name'], q['name']) for q in json.load(open(sys.argv[2]))['lists'][0]['places']]
A = np.fromfile(P + '/list.f32', np.float32).reshape(49, -1); home = A.argmin(1); C = A[:, home]; A = np.ascontiguousarray(A[:, ::9]); la, lo = np.load(P + '/lat.npy')[::9], np.load(P + '/lon.npy')[::9]
km = lambda a, b: np.hypot((la[a] - la[b]) * 111.2, (lo[a] - lo[b]) * 70)
if len(sys.argv) < 4:                                                                    # a third argument: only the middle person
  for what, pick in (('all over Germany', lambda n: r.choice(49, n, False)), ('all within an hour of one of them', None)):
      for n in (3, 4, 5, 6) if pick is not None else (3, 4):                                  # no city of the list has four others within an hour
          for weights in ('equal', '1 to 5'):
              silent, least, few, cost = [], [], [], []
              for _ in range(300):
                  if pick is not None: g = pick(n)
                  else:
                      while True:
                          c = r.integers(49); near = np.flatnonzero(C[c] < 60)
                          if len(near) >= n: g = r.choice(near, n, False); break
                  w = np.ones(n) if weights == 'equal' else r.integers(1, 6, n).astype(float); X = A[g]; full = w @ X / w.sum(); t = full.argmin(); quiet = []
                  for i in range(n):
                      v = w.copy(); v[i] = 0; u = (v @ X / v.sum()).argmin(); cost.append(full[u] - full[t]); quiet.append(full[u] <= 1.02 * full[t] and km(u, t) < 15)
                  silent.append(np.mean(quiet)); least.append(quiet[w.argmin()]); few.append(any(quiet))
              print(f'{what}, {n} places, weights {weights}: a place can be left out without a trace {100*np.mean(silent):3.0f}% (the one with the least weight {100*np.mean(least):3.0f}%), at least one such place {100*np.mean(few):3.0f}%; leaving one out costs {np.mean(cost):4.1f} min on average', flush=True)
for n in (3, 5, 7):
    v = []
    for _ in range(500):
        g = r.choice(49, n, False); X = A[g]; m = X.mean(0); md = np.median(X, 0); a, b = m.argmin(), (md + m * 1e-3).argmin(); v.append([m[a], m[b], md[a], md[b], X[:, a].max(), X[:, b].max(), C[g][:, g].min(), X[:, b].min() < 20])
    a = np.mean(v, 0); print(f'middle person instead of average, {n} people: average {a[0]:3.0f} -> {a[1]:3.0f}, middle person {a[2]:3.0f} -> {a[3]:3.0f}, longest {a[4]:3.0f} -> {a[5]:3.0f}; at the home of one of them {100*a[7]:3.0f}%', flush=True)
