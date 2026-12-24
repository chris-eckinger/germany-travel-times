# The map "How long to the sea?"   sea_picture.py <inputs> <folder of sea.py> <ne_10m_land.geojson of Natural Earth> <picture>
import sys, json, numpy as np; sys.dont_write_bytecode = True
from sea import tiles, ball
from scipy.spatial import cKDTree
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as p
from matplotlib.path import Path; from matplotlib.patches import PathPatch
I, F, LAND, OUT = sys.argv[1:5]; la, lo, people = tiles(I); t = np.fromfile(F + '/sea.f32', np.float32); km = np.fromfile(F + '/km.f32', np.float32)
ink, soft, red, paper, grey = '#0b0b0b', '#52514e', '#eb6834', '#fcfcfb', '#e3e2dc'; steps = [60, 120, 180, 240, 360]; shades = ['#0d366b', '#2a78d6', '#86b6ef', '#cde2fb', '#f3c9a8', '#d98a4e']
towns = {'Dublin': (53.347, -6.26, 1), 'London': (51.508, -.128, 1), 'Birmingham': (52.478, -1.898, 1), 'Paris': (48.853, 2.35, 1), 'Lyon': (45.76, 4.86, 1), 'Strasbourg': (48.585, 7.735, -1), 'Köln': (50.943, 6.958, 1), 'Berlin': (52.525, 13.369, 0), 'München': (48.14, 11.56, 0), 'Bordeaux': (44.84, -.58, 1), 'Leipzig': (51.345, 12.38, 0), 'Edinburgh': (55.952, -3.19, 1), 'Amsterdam': (52.379, 4.9, 1), 'Toulouse': (43.605, 1.444, 1), 'Frankfurt': (50.107, 8.663, 1)}
x0, x1, y0, y1 = -10.8, 15.6, 42.2, 59; k = np.cos(np.radians(51)); W, H = 1500, int(1500 * (y1 - y0) / ((x1 - x0) * k)); X, Y = np.meshgrid(np.linspace(x0, x1, W), np.linspace(y1, y0, H))
d, i = cKDTree(ball(la, lo)).query(ball(Y.ravel(), X.ravel()), workers=4, distance_upper_bound=1.6); rgb = np.zeros((W * H, 4)); ok = np.isfinite(d); C = np.array([matplotlib.colors.to_rgba(c) for c in shades]); rgb[ok] = C[np.digitize(t[i[ok]], steps)]
g = p.figure(figsize=(10.4, 11.9), facecolor=paper); a = g.add_axes([.03, .122, .94, .755]); a.set_facecolor(paper); a.axis('off')
for f in json.load(open(LAND))['features']:
    for poly in ([f['geometry']['coordinates']] if f['geometry']['type'] == 'Polygon' else f['geometry']['coordinates']):
        r = np.array(poly[0])[:, :2]
        if r[:, 0].max() > x0 and r[:, 0].min() < x1 and r[:, 1].max() > y0 and r[:, 1].min() < y1: a.add_patch(PathPatch(Path(r), fc=grey, ec='none', zorder=1))
a.imshow(rgb.reshape(H, W, 4), extent=(x0, x1, y0, y1), zorder=2, interpolation='nearest'); a.set_xlim(x0, x1); a.set_ylim(y0, y1); a.set_aspect(1 / k)
import matplotlib.patheffects as pe; halo = [pe.withStroke(linewidth=2.6, foreground='white')]
for n, (y, x, side) in towns.items():
    j = np.hypot(la - y, (lo - x) * k).argmin(); m = int(round(t[j])); a.plot(x, y, 'o', ms=5, color=ink, mec='white', mew=1, zorder=5)
    print(n, f'{m // 60}:{m % 60:02d}', round(float(km[j])), 'km'); a.annotate(f'{n} {m // 60}:{m % 60:02d}', (x, y), (7, 0) if side == 1 else (0, 10) if side == 0 else (-7, 0), textcoords='offset points', ha='left' if side == 1 else 'center' if side == 0 else 'right', va='center', fontsize=10.5, color=ink, path_effects=halo, zorder=6)
g.text(.034, .957, 'How long to the sea?', fontsize=22, weight='bold', color=ink); g.text(.034, .93, 'By bus, train and on foot to the nearest coast in time, average of a weekday, waiting for the departure included.', fontsize=12, color=soft)
for n, (c, w) in enumerate(zip(shades, ('up to 1 hour', '1 to 2', '2 to 3', '3 to 4', '4 to 6', 'longer'))): z = .042 + n * .135 + (.03 if n else 0); g.patches.append(p.Rectangle((z, .888), .02, .016, transform=g.transFigure, color=c)); g.text(z + .027, .896, w, fontsize=11.5, color=ink, va='center')
g.text(.034, .012, 'Grey: no timetables in this map. Trips to the coasts of Italy, Spain, Poland and Croatia are missing: parts of the south and east may be nearer to the sea than shown.\n'
    'Thursday, 7 January 2027, 6:00 to 20:00. Timetables: DELFI e.V. provided by gtfs.de (CC BY 4.0); France: transport.data.gouv.fr (ODbL 1.0); National Transport\n'
    'Authority, Ireland, and Translink, Northern Ireland (CC BY 4.0); Department for Transport and Network Rail Infrastructure Limited, Great Britain: contains public\n'
    'sector information licensed under the Open Government Licence v3.0; OVapi (CC0); De Lijn, STIB-MIVB, LETEC, NMBS-SNCB (CC BY 4.0); Rejseplan (CC BY 4.0);\n'
    'Administration des transports publics, Luxembourg (CC BY 4.0). Data modified. Coast and walks: © OpenStreetMap contributors, ODbL. Grey land: Natural Earth.\n'
    'After an idea of the geographer F. G. Hahn, 1885.', fontsize=8.1, color=soft, linespacing=1.4, va='bottom')
g.savefig(OUT, dpi=150, facecolor=paper)
G = np.arange(len(t)) < 1619098; print('Germany, share of the land within', {s // 60: round(float((t[G] < s).mean()), 3) for s in steps}, 'of the residents', {s // 60: round(float(people[G][t[G] < s].sum() / people[G].sum()), 3) for s in steps}, 'middle resident', round(float(np.interp(.5, np.cumsum(people[G][np.argsort(t[G])]) / people[G].sum(), np.sort(t[G])))))
