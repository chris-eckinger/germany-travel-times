# From Paris in 1650, 1782 ... 1900 and today.   from_paris.py draw <inputs with France> <GeoNames FR.txt> <folder>; shortest <inputs> <folder>/s.i32 <folder>/e.i32 <folder>/o; from_paris.py read <inputs> <FR.txt> <folder>
# Old times: Album de statistique graphique de 1888, plate 8 (1650 to 1887), and of 1900 (1900). Without Genève, whose timetables are not cleared.
import sys, numpy as np
do, I, G, O = sys.argv[1:5]; h = lambda t: int(t.split('.')[0]) + int((t + '.0').split('.')[1]) / 60
OLD = {z.split(':')[0]: [h(x) for x in z.split(':')[1].split()] for z in '''Calais:123 60 40 28 6.40 4.32 3.15
Lille:105 42 34 22 4.50 3.50 3.7
Charleville-Mézières:110 40 34 22 17.00 5.26 3.30
Strasbourg:218 108 70 47 10.40 8.49 7.19
Belfort:182 98 59 39 17.51 7.15 6.18
Besançon:166 92 57 37 15.51 8.00 6.45
Nice:438 221 140 98 65.30 18.24 17.28
Marseille:359 184 112 80 38.20 13.58 11.44
Montpellier:356 193 112 77 42.49 15.38 13.3
Toulouse:330 198 104 70 31.15 15.13 10.43
Bayonne:358 200 116 64 27.45 11.51 8.59
La Rochelle:227 108 72 41 19.25 9.11 7.10
Nantes:172 90 56 37 9.33 7.23 5.26
Brest:270 175 87 61 36.00 13.31 10.40
Le Havre:97 52 31 17 5.15 4.10 3.0'''.split('\n')}
PARIS = {'middle': (48.8566, 2.3522), 'Nord': (48.8809, 2.3553), 'Est': (48.8768, 2.3592), 'Lyon': (48.8443, 2.3743), 'Austerlitz': (48.8423, 2.3650), 'Montparnasse': (48.8409, 2.3200), 'Saint-Lazare': (48.8763, 2.3254)}
b = np.memmap(I + '/tiles.bin', np.uint8, 'r'); d = {}
for k in range(int(b[12:16].view(np.uint32)[0])):
    e = np.array(b[64 + 40 * k:104 + 40 * k]); at, n = int(e[32:36].view(np.uint32)[0]), int(e[28:32].view(np.uint32)[0]); name = bytes(e[:24]).rstrip(b'\0').decode()
    if name in ('latitude_e7', 'longitude_e7'): d[name] = np.frombuffer(b[at:at + n * 4].tobytes(), np.int32) / 1e7
la, lo = d['latitude_e7'], d['longitude_e7']; best = {}; km = lambda y, x: np.hypot((la - y) * 111.2, (lo - x) * 111.2 * np.cos(np.radians(y)))
for z in open(G, encoding='utf8'):
    z = z.split('\t')
    if z[6] == 'P' and z[1] in OLD and int(z[14]) > best.get(z[1], (0,))[0]: best[z[1]] = (int(z[14]), float(z[4]), float(z[5]))
assert len(best) == len(OLD), set(OLD) - set(best)
near = [np.flatnonzero(km(*best[c][1:]) < 2.5) for c in OLD]; mid = [int(km(*best[c][1:]).argmin()) for c in OLD]
if do == 'draw': np.array([km(*q).argmin() for q in PARIS.values()], np.int32).tofile(O + '/s.i32'); np.concatenate(near + [mid]).astype(np.int32).tofile(O + '/e.i32'); sys.exit()
M = np.fromfile(O + '/o', np.float32).reshape(len(PARIS), -1, 2); at = np.r_[0, np.cumsum([len(x) for x in near])]; f = lambda t: f'{int(round(t * 60)) // 60}:{int(round(t * 60)) % 60:02d}'; Y = []
print('town | 1650 1782 1814 1834 1854 1887 1900 | today shortest, best station to best tile within 2.5 km (station) | today average with waiting, middle to middle')
for i, c in enumerate(OLD):
    q = M[1:, at[i]:at[i + 1], 0]; s = q.min() / 60; Y.append(OLD[c] + [s]); print(c, '|', ' '.join(f(x) for x in OLD[c]), '|', f(s), list(PARIS)[1 + int(q.min(1).argmin())], '|', f(M[0, at[-1] + i, 1] / 60))
Y = np.array(Y); print('times as fast as the column before, middle of the towns:', np.median(Y[:, :-1] / Y[:, 1:], 0).round(2)); print('1900 to today, each:', ' '.join(f'{c} {x:.1f}' for c, x in zip(OLD, Y[:, -2] / Y[:, -1]))); np.save(O + '/years.npy', Y)
