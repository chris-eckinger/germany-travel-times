# Residents and towns of every rural district of Germany, for workplaces.c (residents as homes, towns as workplaces).
#   python3 districts_draw.py <folder of prepare.py with list.f32> <engine inputs> <VG2500_KRS of the BKG, without ending> <DE.txt of GeoNames> <target folder>
import numpy as np, sys, shapefile, pyproj; from matplotlib.path import Path
P, I, V, G, O = sys.argv[1:6]; r = np.random.default_rng(46); pop = np.fromfile(P + '/residents.u32', np.uint32).astype(float); la, lo = np.load(P + '/lat.npy'), np.load(P + '/lon.npy')
b = np.fromfile(I + '/tiles.bin', np.uint8); d = {}
for k in range(int(b[12:16].view(np.uint32)[0])):
    e = b[64 + 40 * k:104 + 40 * k]; name = bytes(e[:24]).rstrip(b'\0').decode()
    if name in ('latitude_e7', 'longitude_e7'): d[name] = np.frombuffer(b[int(e[32:36].view(np.uint32)[0]):].tobytes()[:4 * int(e[28:32].view(np.uint32)[0])], np.int32)
key = {q: i for i, q in enumerate(zip(d['latitude_e7'].tolist(), d['longitude_e7'].tolist()))}; idx = np.array([key.get(q, -1) for q in zip(np.round(la * 1e7).astype(int).tolist(), np.round(lo * 1e7).astype(int).tolist())]); pop[idx < 0] = 0
X = np.memmap(P + '/list.f32', np.float32, 'r').reshape(-1, len(la)); link = np.zeros(len(la)); [np.add(link, np.minimum(X[k], 2000), out=link) for k in range(len(X))]        # low = well connected: finds the station of a town
EXTRA = {'Eifelkreis Bitburg-Prüm': 'Bitburg', 'Pfaffenhofen a.d.Ilm': 'Pfaffenhofen an der Ilm', 'Neumarkt i.d.OPf.': 'Neumarkt in der Oberpfalz', 'Rhön-Grabfeld': 'Bad Neustadt an der Saale', 'Hildburghausen': 'Hildburghausen', 'Hochsauerlandkreis': 'Meschede', 'Weißenburg-Gunzenhausen': 'Weißenburg in Bayern'}      # seats that GeoNames does not mark or marks wrongly
R = shapefile.Reader(V, encoding='utf-8'); x, y = pyproj.Transformer.from_crs(4326, 25832, always_xy=True).transform(lo, la); xy = np.c_[x, y]; district = np.full(len(la), -1); names = []; codes = []
for s in R.iterShapeRecords():
    a = s.record.as_dict()
    if 'reis' not in a['BEZ'] or 'freie' in a['BEZ'] or 'Stadt' in a['BEZ']: continue
    q = s.shape; parts = list(q.parts) + [len(q.points)]; inside = np.zeros(len(la), bool); box = np.flatnonzero((x >= q.bbox[0]) & (x <= q.bbox[2]) & (y >= q.bbox[1]) & (y <= q.bbox[3]))
    for i in range(len(parts) - 1): inside[box] ^= Path(q.points[parts[i]:parts[i + 1]]).contains_points(xy[box])
    district[inside] = len(names); names.append(a['GEN']); codes.append(a['AGS'][:5])
towns = [l.rstrip('\n').split('\t') for l in open(G, encoding='utf-8')]; by = {}
for t in towns:
    if t[7] in ('PPL', 'PPLA', 'PPLA2', 'PPLA3', 'PPLA4', 'PPLC') and t[12]: by.setdefault(t[12], []).append((t[7] in ('PPLA', 'PPLA2', 'PPLA3', 'PPLC'), int(t[14] or 0), t[1], float(t[4]), float(t[5])))
seats, seat_name, seat_of, is_seat, people, person_of, none = [], [], [], [], [], [], []
for k, code in enumerate(codes):
    m = np.flatnonzero((district == k) & (pop > 0)); c = sorted([(t[2] == EXTRA[names[k]] if names[k] in EXTRA else t[0], *t[1:]) for t in by.get(code, [])], reverse=True)
    if not c or not c[0][0]: none.append(names[k]); continue
    took = []
    for main, size, n, a, o in c:
        near = np.flatnonzero(np.hypot((la - a) * 111.2, (lo - o) * 70) < 1.5); near = near[(district[near] == k) & (idx[near] >= 0)]
        if len(near) == 0 or any(np.hypot((a - p) * 111.2, (o - q) * 70) < 3 for p, q in took) or (main and took): 
            if main and not took: none.append(names[k]); break
            continue
        took.append((a, o)); seats.append(near[link[near].argmin()]); seat_name.append(n); seat_of.append(k); is_seat.append(main)
        if len(took) == 9: break
    if took: w = r.choice(m, min(len(m), 120), False, p=pop[m] / pop[m].sum()); people += w.tolist(); person_of += [k] * len(w)
print(len(names), 'districts, without a seat of their own in the list:', len(none), none); print(len(seats), 'towns', len(people), 'people')
o = np.argsort(np.array(people), kind='stable'); people = np.array(people)[o]; person_of = np.array(person_of)[o]
idx[people].astype(np.int32).tofile(O + '/homes.i32'); idx[np.array(seats)].astype(np.int32).tofile(O + '/jobs.i32')
np.savez(O + '/draw.npz', names=np.array(names), seat_name=np.array(seat_name), seat_of=np.array(seat_of), is_seat=np.array(is_seat), seat=np.c_[la[seats], lo[seats]], person_of=person_of, person=np.c_[la[people], lo[people]])
