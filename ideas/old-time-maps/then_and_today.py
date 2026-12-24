# From Berlin 1903, London 1888 and Paris 1900 to today: one picture of three countries, every trip from station to station.
#   then_and_today.py draw <inputs with Germany, Great Britain and France> <folder>
#   stations <inputs> <folder>/DE.s <folder>/DE.e <folder>/DE.o     and the same with GB and FR (stations.c)
#   then_and_today.py picture <inputs> <folder> <years.npy of ../epidemics/from_paris.py> <picture>
# Old times, minutes: Schjerning 1903, table 5 (shortest connection); Foxwell and Farrer 1889, pages 6, 12, 13, 26, 40, 42, 49 (average of the expresses in August 1888; Edinburgh from September). None counts the wait before the start.
import sys, numpy as np
do, I, O = sys.argv[1:4]
OLD = {'DE': dict(zip('Hamburg Neubrandenburg Görlitz Dresden Leipzig Magdeburg Hannover'.split(), [207, 135, 199, 164, 130, 119, 212])),
       'GB': {'Edinburgh': 510, 'Carlisle': 420, 'York': 249, 'Norwich': 168, 'Dover': 111, 'Brighton': 72.5, 'Plymouth': 373, 'Bristol': 173, 'Birmingham': 169, 'Liverpool': 290, 'Manchester': 257}}
FROM = {'DE': {'Hbf': (52.5251, 13.3694), 'Ostbahnhof': (52.5103, 13.4349), 'Südkreuz': (52.4755, 13.3655), 'Gesundbrunnen': (52.5486, 13.3886)},
        'GB': {"King's Cross": (51.5308, -.1238), 'Euston': (51.5282, -.1337), 'Paddington': (51.5154, -.1755), 'Victoria': (51.4952, -.1441), 'Liverpool Street': (51.5188, -.0814), 'Waterloo': (51.5031, -.1132), 'Marylebone': (51.5225, -.1631), 'St Pancras': (51.5322, -.1268), 'London Bridge': (51.5050, -.0860)},
        'FR': {'Nord': (48.8809, 2.3553), 'Est': (48.8768, 2.3592), 'Lyon': (48.8443, 2.3744), 'Montparnasse': (48.8409, 2.3200), 'Austerlitz': (48.8423, 2.3650), 'Saint-Lazare': (48.8764, 2.3247)}}
TO = {'DE': [(53.5527, 10.0066), (53.5615, 13.2610), (51.1475, 14.9790), (51.0404, 13.7320), (51.3455, 12.3815), (52.1304, 11.6268), (52.3766, 9.7411)],
      'GB': [(55.9520, -3.1890), (54.8906, -2.9334), (53.9580, -1.0933), (52.6270, 1.3068), (51.1257, 1.3053), (50.8290, -.1411), (50.3777, -4.1430), (51.4491, -2.5813), (52.4778, -1.8985), (53.4075, -2.9777), (53.4774, -2.2309)],
      'FR': [(50.9535, 1.8510), (50.6365, 3.0710), (49.7680, 4.7245), (48.5850, 7.7345), (47.6325, 6.8540), (47.2470, 6.0220), (43.7045, 7.2620), (43.3030, 5.3805), (43.6045, 3.8805), (43.6112, 1.4537), (43.4968, -1.4703), (46.1526, -1.1455), (47.2173, -1.5420), (48.3880, -4.4803), (49.4925, .1250)]}
CENTRE = {'DE': (52.5200, 13.4050), 'GB': (51.5080, -.1281), 'FR': (48.8566, 2.3522)}
FR = ['Calais', 'Lille', 'Charleville-Mézières', 'Strasbourg', 'Belfort', 'Besançon', 'Nice', 'Marseille', 'Montpellier', 'Toulouse', 'Bayonne', 'La Rochelle', 'Nantes', 'Brest', 'Le Havre']
b = np.memmap(I + '/tiles.bin', np.uint8, 'r'); d = {}
for k in range(int(b[12:16].view(np.uint32)[0])):
    e = np.array(b[64 + 40 * k:104 + 40 * k]); at, n = int(e[32:36].view(np.uint32)[0]), int(e[28:32].view(np.uint32)[0]); name = bytes(e[:24]).rstrip(b'\0').decode()
    if name in ('latitude_e7', 'longitude_e7'): d[name] = np.frombuffer(b[at:at + n * 4].tobytes(), np.int32) / 1e7
la, lo = d['latitude_e7'], d['longitude_e7']; km = lambda y, x: np.hypot((la - y) * 111.2, (lo - x) * 111.2 * np.cos(np.radians(y)))
f = lambda t: f'{int(round(t)) // 60}:{int(round(t)) % 60:02d}'; T = {}
for c in FROM:
    if do == 'draw': np.array([km(*q).argmin() for q in FROM[c].values()], np.int32).tofile(f'{O}/{c}.s'); np.array([km(*q).argmin() for q in TO[c]], np.int32).tofile(f'{O}/{c}.e'); print(c, 'farthest station from its tile, km', max(round(float(km(*q).min()), 2) for q in [*FROM[c].values(), *TO[c]])); continue
    Y = np.load(sys.argv[4]); names = list(OLD[c]) if c in OLD else FR; then = np.array(list(OLD[c].values())) / 60 if c in OLD else Y[:, 6]; M = np.fromfile(f'{O}/{c}.o', np.float32).reshape(len(FROM[c]), -1) / 60; now = M.min(0)
    for i, t in enumerate(names): print(c, t, '| then', f(then[i] * 60), '| today', f(now[i] * 60), 'from', list(FROM[c])[M[:, i].argmin()], '| with walks before' if c == 'FR' else '', f(Y[i, 7] * 60) if c == 'FR' else '', '| times as fast', round(then[i] / now[i], 2))
    T[c] = (names, np.array(TO[c]), then, now, CENTRE[c])
if do == 'draw': sys.exit()
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as p
ink, soft, red, blue, paper = '#0b0b0b', '#52514e', '#eb6834', '#0d366b', '#fcfcfb'; g = p.figure(figsize=(12, 8.4), facecolor=paper)
W, H = 9.6, 23.2      # hours per panel, the same scale everywhere
def panel(c, x, title, year, xr, names, home):
    t, P, then, now, start = T[c]; u = np.c_[(P[:, 1] - start[1]) * np.cos(np.radians(start[0])), P[:, 0] - start[0]]; u /= np.hypot(*u.T)[:, None]; o = np.argsort(np.arctan2(*u.T))
    w = (xr[1] - xr[0]); a = g.add_axes([x, .2, w * SCALE / 12, H * SCALE / 8.4]); a.set_xlim(*xr); a.set_ylim(-15.2, H - 15.2); a.axis('off')
    for r, col, z in ((then, blue, 2), (now, red, 3)): q = (u * r[:, None])[o]; a.fill(*q.T, color=col, ec=paper, lw=1.6, zorder=z)
    for i, n in enumerate(t):
        if n in names: X, Z = u[i] * then[i]; a.plot(X, Z, 'o', ms=4.5, color=ink, zorder=9); dx, dy, ha = names[n]; a.annotate(n, (X, Z), (dx, dy), textcoords='offset points', ha=ha, va='center', fontsize=11, color=ink, zorder=10)
    a.plot(0, 0, 'o', ms=4, color=paper, zorder=11); g.text(x, .835, title, fontsize=14, weight='bold', color=ink); g.text(x, .805, year, fontsize=11.5, color=soft); return a
SCALE = .205
a = panel('FR', .03, 'France, from Paris', '1900 and today', (-11.5, 12), {'Calais': (0, 11, 'center'), 'Strasbourg': (7, 6, 'left'), 'Nice': (0, -12, 'center'), 'Bayonne': (-8, -3, 'right'), 'Brest': (0, 12, 'center')}, 'Paris')
panel('GB', .45, 'Great Britain, from London', '1888 and today', (-7, 8), {'Edinburgh': (0, 11, 'center'), 'York': (7, 6, 'left'), 'Norwich': (7, 5, 'left'), 'Plymouth': (0, -12, 'center'), 'Dover': (7, -5, 'left')}, 'London')
panel('DE', .74, 'Germany, from Berlin', '1903 and today', (-7, 8), {'Hamburg': (-6, 9, 'right'), 'Hannover': (-8, 0, 'right'), 'Dresden': (0, -12, 'center'), 'Görlitz': (7, -4, 'left'), 'Neubrandenburg': (0, 11, 'center')}, 'Berlin')
a.plot([-11.5, -6.5], [-14.4] * 2, color=ink, lw=2); a.text(-9, -13.9, '5 hours', ha='center', fontsize=11, color=ink)
for x, col, s in ((.74, blue, 'then'), (.82, red, 'today')): g.patches.append(p.Rectangle((x, .245), .016, .025, transform=g.transFigure, color=col)); g.text(x + .022, .2575, s, fontsize=12, color=ink, va='center')
g.text(.03, .94, 'Three countries, then and today', fontsize=21, weight='bold', color=ink); g.text(.03, .902, 'Each town lies in its true direction, as far out as the train takes from station to station. Same scale everywhere.', fontsize=12, color=soft)
g.text(.03, .02, 'Then: Album de statistique graphique, Paris 1900. Schjerning, Studien über Isochronenkarten, Berlin 1903. Foxwell and Farrer, Express Trains, London 1889 (average of the expresses).\n'
    'Today: shortest trip on Thursday, 7 January 2027. France: SNCF, regions, cities and operators, via transport.data.gouv.fr, ODbL 1.0. Great Britain: contains public sector information licensed under the\n'
    'Open Government Licence v3.0 (Department for Transport, Network Rail). Germany: DELFI e.V., provided by gtfs.de, CC BY 4.0. Data modified.\n'
    'Contains information from Réseaux urbains et interurbains d’Île-de-France Mobilités (IDFM) and from Réseau urbain TCL, currently made available under the terms of the “Mobility Data Licence”.\n'
    'Building works until December 2027: trains from Berlin to Hannover and to Görlitz take a longer way. Towns as in the old tables; three from Berlin, now in Poland and Russia, are left out.', fontsize=8.2, color=soft, linespacing=1.4, va='bottom')
g.savefig(sys.argv[5], dpi=160, facecolor=paper)
