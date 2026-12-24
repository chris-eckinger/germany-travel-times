# prefectures.png: python3 prefectures_picture.py <engine inputs with France> <FR.txt> prefectures.csv prefectures.png
import csv, sys, numpy as np, matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as p; from scipy.spatial import cKDTree
I, G, D, O = sys.argv[1:5]; b = np.memmap(I + '/tiles.bin', np.uint8, 'r'); d = {}
for k in range(int(b[12:16].view(np.uint32)[0])):
    e = np.array(b[64 + 40 * k:104 + 40 * k]); at, n = int(e[32:36].view(np.uint32)[0]), int(e[28:32].view(np.uint32)[0]); name = bytes(e[:24]).rstrip(b'\0').decode()
    if name in ('latitude_e7', 'longitude_e7', 'first_foreign'): d[name] = np.frombuffer(b[at:at + 4 * n].tobytes(), np.int32)
f0 = int(d['first_foreign'][0]); la, lo = d['latitude_e7'][f0:] / 1e7, d['longitude_e7'][f0:] / 1e7; rows = [l.rstrip('\n').split('\t') for l in open(G, encoding='utf-8')]; com = [t for t in rows if t[7] == 'ADM4']; X = lambda a, o: np.c_[np.asarray(o) * .69, np.asarray(a)]
gx, gy = np.meshgrid(np.arange(-5.2, 8.4, .012), np.arange(42.2, 51.2, .0083)); q = X(gy.ravel(), gx.ravel()); near, _ = cKDTree(X(la, lo)).query(q); w = cKDTree(X([float(t[4]) for t in com], [float(t[5]) for t in com])).query(q)[1]; code = np.array([t[11] for t in com])[w]; land = near < .03
C = {'far': '#c2410c', 'other': '#f2a27a', 'level': '#dddcd6', 'seat': '#5598e7', 'none': '#f4f3ef'}; r = {x['district']: x for x in csv.DictReader(open(D, encoding='utf-8'))}
def kind(x): v, low, high = (int(x[c]) for c in ('difference', 'low_90', 'high_90')); return 'far' if v > 10 and low > 0 else 'other' if low > 0 else 'seat' if high < 0 else 'level'
rgb = lambda c: [int(c[i:i + 2], 16) for i in (1, 3, 5)]; img = np.full((len(q), 3), rgb('#fcfcfb'), np.uint8)
for c in set(code): img[land & (code == c)] = rgb(C[kind(r[c]) if c in r else 'none'])
img = img.reshape(*gx.shape, 3); c2 = np.where(land, code, '').reshape(gx.shape); edge = np.zeros(gx.shape, bool); edge[:, 1:] |= (c2[:, 1:] != c2[:, :-1]) & (c2[:, 1:] != '') & (c2[:, :-1] != ''); edge[1:] |= (c2[1:] != c2[:-1]) & (c2[1:] != '') & (c2[:-1] != ''); img[edge] = rgb('#fcfcfb')
g, f = p.subplots(figsize=(9, 8.6), dpi=150); g.patch.set_facecolor('#fcfcfb'); f.axis('off'); f.imshow(img, origin='lower', extent=(-5.2, 8.4, 42.2, 51.2), aspect=1 / .69); f.set_xlim(-6.4, 10.6); f.set_ylim(41.7, 51.5)
print({k: sum(kind(x) == k for x in r.values()) for k in C})
for c, at in (('71', (8.6, 46.2)), ('29', (-4.6, 46.9)), ('68', (9.2, 47.2)), ('60', (-.6, 50.9)), ('51', (7.6, 50.3))):
    x = r[c]; m = (code == c) & land; f.annotate(f"{x['best_other_town']},\nnot {x['seat']}\n{x['difference']} min quicker", (np.median(q[m, 0]) / .69, np.median(q[m, 1])), at, ha='center', va='center', fontsize=9.5, color='#0b0b0b', bbox=dict(boxstyle='round,pad=.3', fc='#fcfcfb', ec='#c3c2b7'), arrowprops=dict(arrowstyle='-', color='#52514e', lw=1.3))
g.text(.04, .96, 'France: is the prefecture in the right place?', fontsize=17, weight='bold', color='#0b0b0b'); g.text(.04, .933, 'Which town do the residents of a département reach quickest by public transport, on average (waiting included, Mon-Thu)?', fontsize=9.3, color='#52514e')
g.legend([p.Rectangle((0, 0), 1, 1, fc=C[k], ec='#c3c2b7', lw=.6) for k in ('seat', 'level', 'other', 'far', 'none')], ['prefecture', 'too close to call', 'another town', 'another town, by over 10 min', 'not calculated'], loc='lower center', ncol=3, frameon=False, fontsize=10, labelcolor='#0b0b0b', bbox_to_anchor=(.5, .035))
g.text(.5, .012, 'Timetables: transport.data.gouv.fr, ODbL 1.0; walks © OpenStreetMap contributors; residents: Kontur, CC BY 4.0; towns: GeoNames, CC BY 4.0. Borders approximate.', ha='center', fontsize=7.6, color='#52514e'); g.subplots_adjust(left=.01, right=.99, top=.93, bottom=.1); g.savefig(O, facecolor=g.get_facecolor())
