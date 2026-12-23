# If all of Germany were to meet: where? Middle by train against middle on the map.   python3 middle_of_germany.py <folder of draw_jobs.py and workplaces.c> ../../docs/lists.json [picture.png]
# The 1,200 "workplaces" are drawn by residents and stand for the people; the 60,000 homes, drawn the same way, are the places where they could meet.
import numpy as np, glob, sys, json; F = sys.argv[1]; at, who = np.load(F + '/homes.npy'), np.load(F + '/jobs.npy'); n = len(glob.glob(F + '/m.*')); T = np.empty((len(who), len(at)), np.float32)
for p in range(n): T[p::n] = np.fromfile(f'{F}/m.{p}', np.float32).reshape(-1, len(at))
c = json.load(open(sys.argv[2]))['lists'][0]['places']; km = lambda a, la, lo: np.hypot((a[:, 0] - la) * 111.2, (a[:, 1] - lo) * 111.2 * np.cos(np.radians(51)))
def near(i): d = [km(at[i:i + 1], q['latitude'], q['longitude'])[0] for q in c]; k = int(np.argmin(d)); return f"{at[i,0]:.3f}, {at[i,1]:.3f} ({d[k]:.0f} km from {c[k]['name']})"
m = T.mean(0); s = np.sort(T, 0); k = len(who); gini = (2 * np.arange(1, k + 1) - k - 1) @ s / (k * s.sum(0)); f = m * (1 + gini); air = np.array([km(who, *a[:2]).mean() for a in at])
print('people', k, 'places', len(at)); spots = {'best average by train': m.argmin(), 'short and fair': f.argmin(), 'least distance through the air': air.argmin(), 'geographical middle (Niederdorla)': km(at, 51.163, 10.447).argmin()}
for l, i in spots.items(): print(f'{l}: {near(i)}: average {m[i]:.0f} min, half the people within {np.median(T[:, i]):.0f}, nine in ten within {np.percentile(T[:, i], 90):.0f}, rank {(m < m[i]).sum() + 1}, mean {air[i]:.0f} km')
r = np.random.default_rng(3); b = [m2.argmin() for m2 in (T[r.integers(0, k, k)].mean(0) for _ in range(200))]; u, z = np.unique([near(i).split('from ')[1][:-1] for i in b], return_counts=True); print('other samples of people, best near:', dict(zip(u.tolist(), z.tolist())))
print('big cities:'); [print(f'    {q["name"]}: {m[i]:.0f}') for v, i, q in sorted(((m[i], i, q) for q in c for i in [np.where(km(at, q['latitude'], q['longitude']) < 3, m, 1e9).argmin()]), key=lambda x: x[0])[:16]]
if len(sys.argv) > 3: np.savez(sys.argv[3], at=at, m=m, spots=np.array(list(spots.values())))
