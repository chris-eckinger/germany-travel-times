# The map "How long to the sea?"   sea_picture.py <inputs with clocks.mjs's files> <folder of sea.py> <ne_10m_land.geojson> <ne_10m_lakes.geojson, both Natural Earth> <picture>
import sys, json, numpy as np; sys.dont_write_bytecode = True
from sea import tiles, ball
from scipy.spatial import cKDTree
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as p, matplotlib.patheffects as pe
from matplotlib.path import Path; from matplotlib.patches import PathPatch
I, F, LAND, LAKES, OUT = sys.argv[1:6]; la, lo, people = tiles(I); t = np.fromfile(F + '/sea.f32', np.float32); km = np.fromfile(F + '/km.f32', np.float32); shown = np.ones(len(t), bool)
ranges = {c: (int(a), int(b)) for c, a, b, _ in (x.split() for x in open(I + '/countries.txt'))}
shown[slice(*ranges['south-tyrol-trentino'])] = False        # its coast is Italy's, whose timetables are not in the inputs
ink, soft, paper, grey = '#0b0b0b', '#52514e', '#fcfcfb', '#e3e2dc'; steps = [60, 120, 180, 240, 360]; shades = ['#0d366b', '#2a78d6', '#86b6ef', '#cde2fb', '#f3c9a8', '#d98a4e']
towns = {'Dublin': (53.347, -6.259, 'l'), 'London': (51.508, -.128, 'r'), 'Birmingham': (52.478, -1.898, 'r'), 'Edinburgh': (55.952, -3.19, 'r'), 'Paris': (48.8606, 2.347, 'r'), 'Lyon': (45.7605, 4.8597, 'r'), 'Strasbourg': (48.585, 7.735, 'd'), 'Bordeaux': (44.8259, -.5562, 'r'),
    'Madrid': (40.407, -3.69, 'r'), 'Zaragoza': (41.658, -.911, 'r'), 'Sevilla': (37.392, -5.975, 'r'), 'Bruxelles': (50.8455, 4.357, 'l'), 'Luxembourg': (49.6, 6.134, 'r'), 'Amsterdam': (52.379, 4.9, 'r'), 'Berlin': (52.525, 13.369, 'r'), 'Köln': (50.943, 6.958, 'r'), 'München': (48.14, 11.56, 'r'), 'København': (55.673, 12.565, 'r'),
    'Praha': (50.083, 14.435, 'r'), 'Ljubljana': (46.058, 14.511, 'r'), 'Oslo': (59.911, 10.753, 'l'), 'Östersund': (63.17, 14.637, 'r'), 'Stockholm': (59.33, 18.057, 'r'), 'Tampere': (61.498, 23.773, 'r'), 'Tartu': (58.374, 26.707, 'r'), 'Rīga': (56.947, 24.12, 'r'),
    'Vilnius': (54.67, 25.284, 'r'), 'București': (44.446, 26.074, 'u'), 'Cluj': (46.785, 23.587, 'r'), 'Reykjavík': (64.14, -21.93, 'd')}
f0, l0 = np.radians(53), np.radians(10)
def flat(lon, lat):     # Lambert's equal-area map around 53 N, 10 E, in km
    f, l = np.radians(lat), np.radians(lon) - l0; k = np.sqrt(2 / (1 + np.sin(f0) * np.sin(f) + np.cos(f0) * np.cos(f) * np.cos(l))); return 6371 * k * np.cos(f) * np.sin(l), 6371 * k * (np.cos(f0) * np.sin(f) - np.sin(f0) * np.cos(f) * np.cos(l))
def round_(x, y):
    r = np.maximum(np.hypot(x, y) / 6371, 1e-9); c = 2 * np.arcsin(np.minimum(r / 2, 1)); return np.degrees(l0 + np.arctan2(x / 6371 * np.sin(c), r * np.cos(f0) * np.cos(c) - y / 6371 * np.sin(f0) * np.sin(c))), np.degrees(np.arcsin(np.cos(c) * np.sin(f0) + y / 6371 * np.sin(c) * np.cos(f0) / r))
use = np.flatnonzero(shown); tree = cKDTree(ball(la[use], lo[use])); C = np.array([matplotlib.colors.to_rgba(c) for c in shades]); halo = [pe.withStroke(linewidth=2.4, foreground='white')]
def shapes(a, file, colour, box, z):
    for f in json.load(open(file))['features']:
        g_ = f['geometry']
        for poly in ([g_['coordinates']] if g_['type'] == 'Polygon' else g_['coordinates']):
            r = np.array(poly[0])[:, :2]; r = np.c_[np.clip(r[:, 0], -45, 75), np.clip(r[:, 1], 22, 84)]; x, y = flat(r[:, 0], r[:, 1])
            if x.max() > box[0] and x.min() < box[1] and y.max() > box[2] and y.min() < box[3]: a.add_patch(PathPatch(Path(np.c_[x, y]), fc=colour, ec='none', zorder=z))
def draw(a, box, W):
    x0, x1, y0, y1 = box; H = int(W * (y1 - y0) / (x1 - x0)); X, Y = np.meshgrid(np.linspace(x0, x1, W), np.linspace(y1, y0, H)); lon, lat = round_(X.ravel(), Y.ravel())
    d, i = tree.query(ball(lat, lon), workers=4, distance_upper_bound=2); rgb = np.zeros((W * H, 4)); ok = np.isfinite(d); rgb[ok] = C[np.digitize(t[use[i[ok]]], steps)]
    a.set_facecolor(paper); a.set_xticks([]); a.set_yticks([]); shapes(a, LAND, grey, box, 1); shapes(a, LAKES, paper, box, 1.5); a.imshow(rgb.reshape(H, W, 4), extent=box, zorder=2, interpolation='nearest'); a.set_xlim(x0, x1); a.set_ylim(y0, y1); a.set_aspect(1)
def label(a, n, y, x, side):
    j = use[tree.query(ball(np.array([y]), np.array([x])))[1][0]]; m = int(t[j] + .5); print(n, f'{m // 60}:{m % 60:02d}', round(float(km[j])), 'km'); X, Y = flat(x, y); a.plot(X, Y, 'o', ms=4.4, color=ink, mec='white', mew=.9, zorder=5)
    a.annotate(f'{n} {m // 60}:{m % 60:02d}', (X, Y), {'r': (6, 0), 'l': (-6, 0), 'u': (0, 9), 'd': (0, -10)}[side], textcoords='offset points', ha={'r': 'left', 'l': 'right'}.get(side, 'center'), va='center', fontsize=9.4, color=ink, path_effects=halo, zorder=6)
box = (-1690, 1560, -1980, 2180); g = p.figure(figsize=(10.4, 14.75), facecolor=paper); a = g.add_axes([.03, .125, .94, .775]); a.axis('off'); draw(a, box, 2000)
for n, (y, x, side) in towns.items(): label(a, n, y, x, side)
cx, cy = flat(33.25, 35.1); small = (cx - 140, cx + 140, cy - 95, cy + 95); b = g.add_axes([.775, .137, .18, .09]); draw(b, small, 500); label(b, 'Nicosia', 35.173, 33.362, 'u'); b.set_title('Cyprus', fontsize=9.4, color=soft, pad=3)
for s in b.spines.values(): s.set_color('#b9b8b2')
g.text(.034, .966, 'How long to the sea?', fontsize=22, weight='bold', color=ink); g.text(.034, .944, 'By bus, train and on foot to the nearest coast in time, average of a weekday, waiting for the departure included.', fontsize=12, color=soft)
for n, (c, w) in enumerate(zip(shades, ('up to 1 hour', '1 to 2', '2 to 3', '3 to 4', '4 to 6', 'longer'))): z = .042 + n * .135 + (.03 if n else 0); g.patches.append(p.Rectangle((z, .911), .02, .0135, transform=g.transFigure, color=c)); g.text(z + .027, .9177, w, fontsize=11.5, color=ink, va='center')
g.text(.034, .008, 'Grey: no timetables in this map. Without those of Italy, Poland, Croatia and others, places near them (Slovakia, München) may be nearer to the sea than shown. Spain: only part of the buses; Romania: only trains. \n'
    'River mouths are not the sea. Thursday, 7 January 2027 (Germany’s buses 13, Sweden and Slovakia partly 14 January), 6:00 to 20:00 local time. Timetables, changed: DELFI e.V. provided by gtfs.de; Administration\n'
    'des transports publics, Luxembourg; Rejseplan; De Lijn, STIB-MIVB, LETEC, NMBS-SNCB; Oběhy with PID (ROPID) and IDS JMK; National Transport Authority and Translink (Ireland); Fintraffic; Lietuvos\n'
    'transporto saugos administracija; Public Works Department of Cyprus (all CC BY 4.0); OVapi, Latvia (Autotransporta direkcija, Rīgas satiksme, Vivi), Samtrafiken (CC0); Entur AS (NLOD 2.0); Estonian Ministry of\n'
    'Regional Affairs and Agriculture (open data); ASHB Strætó (its open data licence); DUJPP, Slovenia (CC BY-SA 4.0); Slovakia: ŽSR, DPB, DPMP, gtfs.sk (CC BY 1.0 and 4.0, MIT); France: transport.data.gouv.fr\n'
    '(ODbL 1.0); Spain: Renfe, FGC, Generalitat de Catalunya, Open Data Euskadi, Generalitat Valenciana and others (CC BY 4.0, open licence of Catalonia); Romania: Informatică Feroviară through data.gov.ro\n'
    '(OGL-ROU-1.0), J. Brüchert, V. Coțovanu (MIT). Great Britain: Department for Transport, Network Rail; contains public sector information licensed under the Open Government Licence v3.0. Contains information\n'
    'from Réseaux urbains et interurbains d’Île-de-France Mobilités (IDFM) and from Réseau urbain TCL, currently made available under the terms of the “Mobility Data Licence”. Coast and walks:\n'
    '© OpenStreetMap contributors, ODbL. Grey land and lakes: Natural Earth. After an idea of the geographer F. G. Hahn, 1885.', fontsize=6.9, color=soft, linespacing=1.4, va='bottom')
g.savefig(OUT, dpi=170, facecolor=paper)
