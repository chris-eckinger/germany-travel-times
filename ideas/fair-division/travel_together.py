# Friends go to the same city: where can they join up, and how long do they ride together?   python3 travel_together.py <numbers with list.f32> ../../docs/lists.json
# Mean times to M and on from M, each with its mean wait: the detour is therefore too large rather than too small.
import numpy as np, sys, json; P = sys.argv[1]; r = np.random.default_rng(151); names = [q['name'] for q in json.load(open(sys.argv[2]))['lists'][0]['places']]
A = np.fromfile(P + '/list.f32', np.float32).reshape(49, -1); home = A.argmin(1); C = A[:, home]; A = A[:, ::9]
short = lambda n: {'MESA München': 'München', 'TU Dresden': 'Dresden', 'Nürnberg-Erlangen-Fürth': 'Nürnberg'}.get(n, n)
for n in (2, 3, 4, 5):
    v = []; show = []
    for _ in range(2000):
        g = r.choice(49, n + 1, False); d, f = g[0], g[1:]
        if C[f, d].min() < 120: continue                                                      # everybody at least two hours away
        more = (A[f] + A[d] - C[f, d][:, None]).max(0); row = []                              # longest detour of the group through every tile
        for x in (15, 30, 45): row.append(A[d][more <= x].max(initial=0))
        v.append(row + [C[f, d].mean()]); t = np.where(more <= 30, A[d], -1).argmax(); show.append((row[1] / C[f, d].mean(), [short(names[i]) for i in f], 'to ' + short(names[d]), 'join near ' + short(names[A[:, t].argmin()]), C[f, d].round().astype(int).tolist(), 'together', int(row[1])))
    v = np.array(v); print(f'{n} friends, {len(v)} groups, trip {v[:,3].mean():.0f} min: ' + '; '.join(f'detour up to {x} min: together over 1 h in {100*np.mean(v[:,k]>60):3.0f}%, over 2 h in {100*np.mean(v[:,k]>120):3.0f}%, middle {np.median(v[:,k]):.0f} min' for k, x in enumerate((15, 30, 45))), flush=True)
    if n == 3:
        for s in sorted(show, key=lambda s: -s[0])[:400:50]: print('     ', *s[1:])
