# Did the influenza of 1889 reach the French cities in the order of today's travel times?
# influenza_1889.py draw <inputs with France> <GeoNames FR.txt> <folder>; ../fair-division/workplaces <inputs> <folder>/homes.i32 <folder>/jobs.i32 <folder>/m 1; influenza_1889.py read <inputs> <FR.txt> <folder>
# Dates: Turquan 1893, page 82 (after Paul Roux), day on which deaths began to rise; 15 December = Paris.
import sys, numpy as np
do, I, G, O = sys.argv[1:5]
DAYS = {15: 'Paris', 16: 'Le Mans,Avignon', 18: 'Boulogne-sur-Mer,Nancy', 20: 'Nantes', 21: 'Saint-Quentin,Saint-Denis,Versailles', 22: 'Reims,Orléans', 25: 'Toulon,Marseille', 27: 'Roubaix,Troyes,Nîmes', 28: 'Le Havre,Béziers,Dijon', 29: 'Rouen,Tours', 30: 'Calais,Limoges,Nice', 32: 'Tourcoing,Amiens,Lyon,Bordeaux', 33: 'Angers,Besançon,Grenoble,Montpellier', 34: 'Lille', 37: 'Caen,Rennes,Brest,Saint-Étienne', 39: 'Bourges,Clermont-Ferrand'}
C = [(n, d) for d, s in DAYS.items() for n in s.split(',')]; best = {}
for z in open(G, encoding='utf8'):
    z = z.split('\t')
    if z[6] == 'P' and z[1] in dict(C) and z[10] not in ('974',) and int(z[14]) > best.get(z[1], (0,))[0]: best[z[1]] = (int(z[14]), float(z[4]), float(z[5]))
assert len(best) == len(C) == 39, (len(best), len(C)); X = np.array([best[n] for n, _ in C]); day = np.array([d for _, d in C], float)
if do == 'draw':
    b = np.memmap(I + '/tiles.bin', np.uint8, 'r'); d = {}
    for k in range(int(b[12:16].view(np.uint32)[0])):
        e = np.array(b[64 + 40 * k:104 + 40 * k]); at, n = int(e[32:36].view(np.uint32)[0]), int(e[28:32].view(np.uint32)[0]); name = bytes(e[:24]).rstrip(b'\0').decode()
        if name in ('latitude_e7', 'longitude_e7'): d[name] = np.frombuffer(b[at:at + n * 4].tobytes(), np.int32) / 1e7
    la, lo = d['latitude_e7'], d['longitude_e7']; h = np.array([np.argmin(((la - y) * 111.2) ** 2 + ((lo - x) * 77) ** 2) for _, y, x in X], np.int32); h.tofile(O + '/homes.i32'); h[:1].tofile(O + '/jobs.i32')
    print('furthest tile from its city, km:', max(np.hypot((la[i] - y) * 111.2, (lo[i] - x) * 77) for i, (_, y, x) in zip(h, X)).round(2)); sys.exit()
t = np.fromfile(O + '/m.0', np.float32); km = np.hypot((X[:, 1] - X[0, 1]) * 111.2, (X[:, 2] - X[0, 2]) * 111.2 * np.cos(np.radians((X[:, 1] + X[0, 1]) / 2)))
def rank(x): u, i, n = np.unique(x, return_inverse=True, return_counts=True); return (n.cumsum() - (n - 1) / 2)[i]
r = np.random.default_rng(1)
def rho(a, b, name, w):
    a, b = a[w], b[w]; f = lambda x, y: np.corrcoef(rank(x), rank(y))[0, 1]; q = []
    for _ in range(4000): i = r.integers(0, len(a), len(a)); q.append(f(a[i], b[i]))
    print(f'  {name}: rank agreement {f(a, b):+.2f} (95% range {np.quantile(q, .025):+.2f} to {np.quantile(q, .975):+.2f})')
for title, w in (('38 cities without Paris', np.arange(39) > 0), ('further than 60 km', km > 60)):
    print(title, w.sum()); rho(day, km, 'distance to Paris', w); rho(day, t, 'minutes to Paris today', w); rho(day, -X[:, 0], 'size of the city today, larger = earlier', w)
print('\n'.join(f'{n}: day {int(d - 15)}, {k:.0f} km, {m / 60:.1f} h' for (n, d), k, m in sorted(zip(C, km, t), key=lambda a: a[0][1])))
