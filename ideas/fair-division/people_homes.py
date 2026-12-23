# Homes for people.c: ten known places, then 150 homes drawn by residents within 75 minutes (average) of each of three groups of three cities. python3 people_homes.py <folder of prepare.py> <engine inputs> <target folder>
import numpy as np, sys
P, I, O = sys.argv[1:4]; pop = np.fromfile(P + '/residents.u32', np.uint32); la, lo = np.load(P + '/lat.npy'), np.load(P + '/lon.npy'); names = open(P + '/order').read().split(); T = np.fromfile(P + '/times.f32', np.float32).reshape(len(names), -1)
b = np.fromfile(I + '/tiles.bin', np.uint8); d = {}
for k in range(int(b[12:16].view(np.uint32)[0])):
    e = b[64 + 40 * k:104 + 40 * k]; name = bytes(e[:24]).rstrip(b'\0').decode(); count, at = (int(v) for v in e[28:36].view(np.uint32))
    if name in ('latitude_e7', 'longitude_e7'): d[name] = np.frombuffer(b[at:at + 4 * count].tobytes(), np.int32)
key = {p: i for i, p in enumerate(zip(d['latitude_e7'].tolist(), d['longitude_e7'].tolist()))}
tile = np.array([key[p] for p in zip(np.round(la * 1e7).astype(int).tolist(), np.round(lo * 1e7).astype(int).tolist())], np.int32)
KNOWN = [('Berlin, Alexanderplatz', 52.5219, 13.4132), ('Berlin-Kladow, edge of the city', 52.4537, 13.1440), ('Munich, Marienplatz', 48.1374, 11.5755), ('Dachau, suburb', 48.2603, 11.4340), ('Cologne, cathedral', 50.9413, 6.9583), ('Bad Homburg, suburb', 50.2268, 8.6182), ('Goettingen, centre', 51.5328, 9.9352), ('Garmisch, centre', 47.4917, 11.0955), ('Rothenburg ob der Tauber', 49.3770, 10.1790), ('Wacken, village', 54.0225, 9.3760)]
r = np.random.default_rng(3); homes, label = [], []
for name, a, o in KNOWN: away = np.hypot((la - a) * 111.2, (lo - o) * 111.2 * np.cos(np.radians(a))); homes.append(int(away.argmin())); label.append((name, round(float(away.min()), 2)))
for group in (['Frankfurt'], ['Muenchen'], ['Frankfurt', 'Darmstadt', 'Mainz']):
    t = T[[names.index(g) for g in group]].mean(0); near = np.flatnonzero(t <= 75); homes += r.choice(near, 150, False, p=pop[near] / pop[near].sum()).tolist()
homes = np.array(homes); tile.tofile(O + '/tiles.i32'); tile[homes].tofile(O + '/homes.i32'); np.save(O + '/homes.npy', homes); print(label)
