# Is the seat of each rural district the town that its residents reach best?   python3 districts.py <folder of districts_draw.py and workplaces.c> [table.csv]
import numpy as np, glob, sys, csv
F = sys.argv[1]; z = np.load(F + '/draw.npz'); NAME = {'Lubin': 'Lübben', 'Haldensleben I': 'Haldensleben', 'Petershagen': 'Petershagen (bei Berlin)', 'Meissen': 'Meißen', 'Hanau am Main': 'Hanau (own city since 2026)'}
names, sn, so, main, po = z['names'], np.array([NAME.get(q, q) for q in z['seat_name'].tolist()]), z['seat_of'], z['is_seat'].astype(bool), z['person_of']; n = len(glob.glob(F + '/m.*')); T = np.empty((len(so), len(po)), np.float32)
for p in range(n): T[p::n] = np.fromfile(f'{F}/m.{p}', np.float32).reshape(-1, len(po))
r = np.random.default_rng(48); rows = []
for k in np.unique(so):
    j = np.flatnonzero(so == k); t = T[j][:, po == k]
    if len(j) < 2: continue
    t = np.where(np.isfinite(t), t, 1e4); t = np.minimum(t, 600); m = t.mean(1); c = np.flatnonzero(main[j])[0]; others = np.delete(np.arange(len(j)), c); b = others[m[others].argmin()]
    w = r.integers(0, t.shape[1], (400, t.shape[1])); g = t[c][w].mean(1) - t[b][w].mean(1)
    rows.append((m[c] - m[b], str(names[k]), str(sn[j[c]]), m[c], str(sn[j[b]]), m[b], *np.percentile(g, [5, 95]), (t[b] < t[c]).mean(), (t[c] >= 600).mean()))
rows.sort(key=lambda x: -x[0]); g = np.array([x[0] for x in rows]); low = np.array([x[6] for x in rows]); high = np.array([x[7] for x in rows])
print(len(rows), 'districts; the seat is best:', (g < 0).sum(), 'certain (90% range):', (high < 0).sum(), '; another town better:', (g > 0).sum(), 'certain:', (low > 0).sum(), '; better by over 5, 10, 20 min and certain:', [int(((g > v) & (low > 0)).sum()) for v in (5, 10, 20)], '; middle time to the seat', round(np.median([x[3] for x in rows])))
for x in rows[:34]: print(f'{x[1]}: {x[2]} {x[3]:.0f}, {x[4]} {x[5]:.0f}, {x[0]:+.0f} [{x[6]:+.0f}, {x[7]:+.0f}], quicker there for {x[8]:.0%}, no way {x[9]:.0%}')
print('best seats:'); [print(f'{x[1]}: {x[2]} {x[3]:.0f}, next {x[4]} {x[5]:.0f}, {x[0]:+.0f}') for x in rows[-8:]]
if len(sys.argv) > 2:
    w = csv.writer(open(sys.argv[2], 'w', newline='', encoding='utf-8')); w.writerow('district,seat,minutes_seat,best_other_town,minutes_other,difference,low_90,high_90'.split(',')); [w.writerow([x[1], x[2], round(x[3]), x[4], round(x[5]), *(round(v) for v in (x[0], x[6], x[7]))]) for x in sorted(rows, key=lambda x: x[1])]
