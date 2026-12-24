# Residents and towns of every département of mainland France, for workplaces.c.   python3 prefectures_draw.py <engine inputs with France and the residents> <FR.txt of GeoNames> <target folder>
import numpy as np, sys; from scipy.spatial import cKDTree
I, G, O = sys.argv[1:4]; r = np.random.default_rng(49); b = np.memmap(I + '/tiles.bin', np.uint8, 'r'); d = {}
for k in range(int(b[12:16].view(np.uint32)[0])):
    e = np.array(b[64 + 40 * k:104 + 40 * k]); at, n = int(e[32:36].view(np.uint32)[0]), int(e[28:32].view(np.uint32)[0]); name = bytes(e[:24]).rstrip(b'\0').decode()
    if name in ('latitude_e7', 'longitude_e7', 'population', 'first_foreign', 'access_seconds', 'access_offsets'): d[name] = np.frombuffer(b[at:at + n * int(e[24])].tobytes(), {2: np.uint16, 4: np.int32}[int(e[24])])
first = int(d['first_foreign'][0]); la, lo, pop = d['latitude_e7'][first:] / 1e7, d['longitude_e7'][first:] / 1e7, d['population'][first:].astype(float); P = lambda a, o: np.c_[np.asarray(a) * 111.2, np.asarray(o) * 111.2 * .69]
o = d['access_offsets'][first:]; walk = np.minimum.reduceat(np.r_[d['access_seconds'], 0].astype(np.int32), o[:-1]); near_stop = walk < 65535
rows = [l.rstrip('\n').split('\t') for l in open(G, encoding='utf-8')]; com = [t for t in rows if t[7] == 'ADM4']; tree = cKDTree(P([float(t[4]) for t in com], [float(t[5]) for t in com])); dist, who = tree.query(P(la, lo)); dep = np.array([t[11] for t in com])[who]; pop[dist > 15] = 0
print(len(com), 'communes; residents', int(pop.sum()), 'départements', len(set(dep[pop > 0])))
by = {}; [by.setdefault(t[11], []).append((t[7] in ('PPLC', 'PPLA', 'PPLA2'), int(t[14] or 0), t[1], float(t[4]), float(t[5]))) for t in rows if t[6] == 'P' and t[7] in ('PPL', 'PPLC', 'PPLA', 'PPLA2', 'PPLA3', 'PPLA4', 'PPLA5')]
NO = {'75', '77', '78', '91', '92', '93', '94', '95', '69', '2A', '2B'}     # greater Paris and Lyon (city transport is in a set of its own), Corsica (no trains in the files): countries/france.md
seats, sn, so, main, people, po, names = [], [], [], [], [], [], []
for code in sorted(set(dep) - NO):
    c = sorted(by.get(code, []), reverse=True)
    if not c or not c[0][0]: print('no prefecture', code); continue
    k = len(names); names.append(code); m = np.flatnonzero((dep == code) & (pop > 0)); took = []
    for seat, size, n, a, q in c:
        if any(np.hypot(*(P(a, q) - P(*t))[0]) < 3 for t in took): continue
        near = np.flatnonzero(np.hypot(*(P(la, lo) - P(a, q)).T) < 1.5); near = near[near_stop[near]]
        if len(near) == 0: print('no tile', n); continue
        took.append((a, q)); seats.append(near[np.lexsort((walk[near], -(o[near + 1] - o[near])))[0]]); sn.append(n); so.append(k); main.append(seat)
        if len(took) == 9: break
    w = r.choice(m, 120, False, p=pop[m] / pop[m].sum()); people += w.tolist(); po += [k] * len(w)
q = np.argsort(np.array(people), kind='stable'); people, po, seats = np.array(people)[q], np.array(po)[q], np.array(seats); print(len(names), 'départements', len(seats), 'towns', len(people), 'people')
(people + first).astype(np.int32).tofile(O + '/homes.i32'); (seats + first).astype(np.int32).tofile(O + '/jobs.i32')
np.savez(O + '/draw.npz', names=np.array(names), seat_name=np.array(sn), seat_of=np.array(so), is_seat=np.array(main), seat=np.c_[la[seats], lo[seats]], person_of=po, person=np.c_[la[people], lo[people]])
