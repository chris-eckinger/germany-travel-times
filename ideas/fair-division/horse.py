# Would a horse be quicker to the main town?   python3 horse.py <folder of districts_draw.py or prefectures_draw.py with the results of workplaces.c> [names of the départements: FR.txt]
import numpy as np, glob, sys
F = sys.argv[1]; z = np.load(F + '/draw.npz'); so, main, po = z['seat_of'], z['is_seat'].astype(bool), z['person_of']; n = len(glob.glob(F + '/m.*')); T = np.empty((len(so), len(po)), np.float32); names = z['names'].tolist(); r = np.random.default_rng(50)
for p in range(n): T[p::n] = np.fromfile(f'{F}/m.{p}', np.float32).reshape(-1, len(po))
if len(sys.argv) > 2: d = {t[11]: t[1] for t in (l.split('\t') for l in open(sys.argv[2], encoding='utf-8')) if t[7] == 'ADM2'}; names = [{'Upper Garonne': 'Haute-Garonne', 'Département du Nord': 'Nord', 'Département du Vaucluse': 'Vaucluse', "Cote d'Or": "Côte-d'Or"}.get(d.get(k, k), d.get(k, k)) for k in names]
j = np.flatnonzero(main); row = np.full(len(names), -1); row[so[j]] = j; ok = row[po] >= 0; q = row[po[ok]]; t = T[q, np.flatnonzero(ok)].astype(float); a, b = z['person'][ok], z['seat'][q]; k = po[ok]
km = np.hypot((a[:, 0] - b[:, 0]) * 111.2, (a[:, 1] - b[:, 1]) * 111.2 * np.cos(np.radians(a[:, 0]))); size = np.bincount(k, minlength=len(names)); print(len(t), 'residents,', len(set(k)), 'main towns; no way in the day:', round((~np.isfinite(t) | (t >= 1400)).mean(), 3), '; minutes (middle)', round(np.median(t)), '; km (middle)', round(np.median(km), 1))
np.savez(F + '/horse.npz', km=km, t=t)
print('one main town per district counts the same; detour 1.3')
for v in (6, 8, 10, 12, 15): h = km * 1.3 / v * 60; print(f'  {v} km/h: horse quicker for {(h < t).mean():.0%}; middle of the horse {np.median(h):.0f} min; districts where it is quicker for most: {sum((h < t)[k == i].mean() > .5 for i in set(k))}')
for lo, hi in ((0, 5), (5, 10), (10, 20), (20, 30), (30, 50), (50, 200)): m = (km >= lo) & (km < hi); print(f'  {lo}-{hi} km: {m.mean():.0%} of residents, {np.median(t[m]):.0f} min, horse at 8 km/h {np.median(km[m] * 1.3 / 8 * 60):.0f}, quicker for {(km[m] * 1.3 / 8 * 60 < t[m]).mean():.0%}')
h = km * 1.3 / 8 * 60; s = sorted(((h < t)[k == i].mean(), names[i], str(z['seat_name'][row[i]]), np.median(t[k == i]), np.median(h[k == i])) for i in set(k))
for x in s[::-1][:12] + s[:6]: print(f'  {x[1]} ({x[2]}): horse quicker for {x[0]:.0%}; middle {x[3]:.0f} min, horse {x[4]:.0f}')
