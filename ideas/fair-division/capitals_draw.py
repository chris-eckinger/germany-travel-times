# People and possible seats for each of the 13 states of Germany that are more than a city, for workplaces.c.
#   python3 capitals_draw.py <folder of prepare.py> <engine inputs> <Natural Earth ne_10m_admin_1_states_provinces, without ending> <target folder>
import numpy as np, sys, shapefile; from matplotlib.path import Path
P, I, N, O = sys.argv[1:5]; r = np.random.default_rng(191); pop = np.fromfile(P + '/residents.u32', np.uint32).astype(float); la, lo = np.load(P + '/lat.npy'), np.load(P + '/lon.npy')
b = np.fromfile(I + '/tiles.bin', np.uint8); d = {}
for k in range(int(b[12:16].view(np.uint32)[0])):
    e = b[64 + 40 * k:104 + 40 * k]; name = bytes(e[:24]).rstrip(b'\0').decode()
    if name in ('latitude_e7', 'longitude_e7'): d[name] = np.frombuffer(b[int(e[32:36].view(np.uint32)[0]):].tobytes()[:4 * int(e[28:32].view(np.uint32)[0])], np.int32)
key = {q: i for i, q in enumerate(zip(d['latitude_e7'].tolist(), d['longitude_e7'].tolist()))}; idx = np.array([key.get(q, -1) for q in zip(np.round(la * 1e7).astype(int).tolist(), np.round(lo * 1e7).astype(int).tolist())]); pop[idx < 0] = 0
state = np.full(len(la), -1); names = []; xy = np.c_[lo, la]
for s in shapefile.Reader(N, encoding='utf-8').iterShapeRecords():
    if s.record['iso_a2'] != 'DE': continue
    q = s.shape; parts = list(q.parts) + [len(q.points)]; inside = np.zeros(len(la), bool); box = np.flatnonzero((lo >= q.bbox[0]) & (lo <= q.bbox[2]) & (la >= q.bbox[1]) & (la <= q.bbox[3]))
    for i in range(len(parts) - 1): inside[box] ^= Path(q.points[parts[i]:parts[i + 1]]).contains_points(xy[box])
    state[inside & (state < 0)] = len(names); names.append(s.record['name'])
print('residents without a state (coast, simplified border): %.2f%%' % (100 * pop[state < 0].sum() / pop.sum())); [print(f'   {n}: {pop[state == i].sum()/1e6:.2f} million') for i, n in enumerate(names)]
CAPITALS = {'Baden-Württemberg': ('Stuttgart', 48.7837, 9.1829), 'Bayern': ('München', 48.1402, 11.5600), 'Brandenburg': ('Potsdam', 52.3916, 13.0669), 'Hessen': ('Wiesbaden', 50.0707, 8.2437), 'Mecklenburg-Vorpommern': ('Schwerin', 53.6349, 11.4077), 'Niedersachsen': ('Hannover', 52.3767, 9.7411), 'Nordrhein-Westfalen': ('Düsseldorf', 51.2199, 6.7943),
  'Rheinland-Pfalz': ('Mainz', 50.0012, 8.2588), 'Saarland': ('Saarbrücken', 49.2411, 6.9911), 'Sachsen': ('Dresden', 51.0403, 13.7320), 'Sachsen-Anhalt': ('Magdeburg', 52.1305, 11.6270), 'Schleswig-Holstein': ('Kiel', 54.3148, 10.1319), 'Thüringen': ('Erfurt', 50.9725, 11.0380)}
km = lambda i, a, o: np.hypot((la - a) * 111.2, (lo - o) * 111.2 * np.cos(np.radians(51))) if i is None else np.hypot((la[i] - a) * 111.2, (lo[i] - o) * 111.2 * np.cos(np.radians(51)))
grid = {}                                                                             # crowded middles: every tile within 3 km of them is a possible seat
for i, q in enumerate(zip((la / .045).astype(int).tolist(), (lo / .07).astype(int).tolist())): grid.setdefault(q, []).append(i)
peaks = []
for q, i in sorted(grid.items(), key=lambda q: -pop[q[1]].sum())[:900]:
    a, o = np.average(la[i], weights=pop[i] + 1e-9), np.average(lo[i], weights=pop[i] + 1e-9)
    if all(np.hypot((a - x) * 111.2, (o - y) * 70) > 8 for x, y in peaks): peaks.append((a, o))
seats, people, of = [], [], []
for n, (c, a, o) in CAPITALS.items():
    s = names.index(n); m = np.flatnonzero((state == s) & (pop > 0)); near = np.zeros(len(m), bool)
    for x, y in peaks + [(a, o)]: near |= km(m, x, y) < 3
    seats.append(np.union1d(m[near], r.choice(m, min(len(m), 1500), False, p=pop[m] / pop[m].sum()))); people.append(r.choice(m, 250, False, p=pop[m] / pop[m].sum()))
seats, people = np.unique(np.concatenate(seats)), np.concatenate(people); print(len(peaks), 'middles', len(seats), 'seats', len(people), 'people')
idx[seats].astype(np.int32).tofile(O + '/homes.i32'); idx[people].astype(np.int32).tofile(O + '/jobs.i32')
np.savez(O + '/draw.npz', seat=np.c_[la[seats], lo[seats]], seat_state=state[seats], person=np.c_[la[people], lo[people]], person_state=state[people], names=np.array(names), capital=np.array([[n, *map(str, v)] for n, v in CAPITALS.items()]))
