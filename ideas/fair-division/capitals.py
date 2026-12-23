# Is each state capital where its residents reach it best?   python3 capitals.py <folder of capitals_draw.py and workplaces.c> ../../docs/lists.json [file for the picture.npz]
# Mon-Thu average, waiting included. Only seats inside the state count; a capital stands for its quickest tile within 3 km of the main station.
import numpy as np, glob, sys, json
F = sys.argv[1]; z = np.load(F + '/draw.npz'); seat, ss, person, ps, names = z['seat'], z['seat_state'], z['person'], z['person_state'], z['names'].tolist(); n = len(glob.glob(F + '/m.*'))
T = np.empty((len(person), len(seat)), np.float32)
for p in range(n): T[p::n] = np.fromfile(f'{F}/m.{p}', np.float32).reshape(-1, len(seat))
cities = json.load(open(sys.argv[2]))['lists'][0]['places']; km = lambda a, la, lo: np.hypot((a[:, 0] - la) * 111.2, (a[:, 1] - lo) * 111.2 * np.cos(np.radians(51)))
def near(q): d = [km(q[None], c['latitude'], c['longitude'])[0] for c in cities]; k = int(np.argmin(d)); return f"{q[0]:.3f}, {q[1]:.3f} ({d[k]:.0f} km from {cities[k]['name']})"
r = np.random.default_rng(7); out = []
for state, name, la, lo in z['capital']:
    s = names.index(state); j = np.flatnonzero(ss == s); t = T[ps == s][:, j]; bad = ~np.isfinite(t); t = np.where(bad, 1e4, t); m = t.mean(0)
    cap = np.flatnonzero(km(seat[j], float(la), float(lo)) < 3); c = cap[m[cap].argmin()]; b = m.argmin()
    away = np.flatnonzero(km(seat[j], float(la), float(lo)) > 10); a = away[m[away].argmin()]                  # best place that is not the capital itself
    draws = [r.integers(0, len(t), len(t)) for _ in range(300)]; gain = np.array([t[d][:, c].mean() - t[d][:, a].mean() for d in draws])
    air = np.array([km(person[ps == s], *q).mean() for q in seat[j]]); w = air.argmin()
    out.append((m[c] - m[a], state, name, m[c], m[a], seat[j[a]], (m < m[c]).mean(), np.percentile(gain, [5, 95]), np.percentile(t[:, c], 90), np.percentile(t[:, a], 90), m[w], (t[:, a] < t[:, c]).mean(), bad[:, c].sum(), seat[j[b]]))
for g, state, name, mc, ma, q, share, ci, c9, a9, mw, quicker, lost, b in sorted(out, key=lambda x: -x[0]):
    print(f'{state}: {name} {mc:.0f} min (90% within {c9:.0f}); best elsewhere {ma:.0f} ({a9:.0f}) at {near(q)}; difference {g:+.0f} [{ci[0]:+.0f}, {ci[1]:+.0f}]; quicker there for {quicker:.0%}; {share:.1%} of the seats beat the capital; middle by air {mw:.0f}; not reached {lost}')
if len(sys.argv) > 3: np.savez(sys.argv[3], state=[o[1] for o in out], capital=[o[2] for o in out], now=[o[3] for o in out], best=[o[4] for o in out], at=np.array([o[5] for o in out]), low=[o[7][0] for o in out], high=[o[7][1] for o in out])
