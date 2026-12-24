# France in hours from Paris, after the map of 1888.   from_paris_picture.py <GeoNames FR.txt> <years.npy of from_paris.py> <picture> <FR.o of ../old-time-maps/stations.c, today from station to station>
import sys, numpy as np, matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as p
G, Y, OUT = sys.argv[1], np.load(sys.argv[2]), sys.argv[3]
Y[:, 7] = np.fromfile(sys.argv[4], np.float32).reshape(6, -1).min(0) / 60; print('1900 to today, middle of the towns:', np.median(Y[:, 6] / Y[:, 7]).round(2), (Y[:, 6] / Y[:, 7]).round(1))
T = ['Calais', 'Lille', 'Charleville-Mézières', 'Strasbourg', 'Belfort', 'Besançon', 'Nice', 'Marseille', 'Montpellier', 'Toulouse', 'Bayonne', 'La Rochelle', 'Nantes', 'Brest', 'Le Havre']; best = {}
for z in open(G, encoding='utf8'):
    z = z.split('\t')
    if z[6] == 'P' and z[1] in T and int(z[14]) > best.get(z[1], (0,))[0]: best[z[1]] = (int(z[14]), float(z[4]), float(z[5]))
B = np.array([best[t][1:] for t in T]); v = np.c_[(B[:, 1] - 2.3522) * np.cos(np.radians(47)), B[:, 0] - 48.8566]; v /= np.hypot(*v.T)[:, None]
ink, soft, red, paper = '#0b0b0b', '#52514e', '#eb6834', '#fcfcfb'; g = p.figure(figsize=(10.4, 6.95), facecolor=paper)
def panel(at, cols, reach, ring, title, names):
    a = g.add_axes(at); a.set_facecolor(paper); a.set_aspect('equal'); a.axis('off')
    for c, fill, label in cols:
        q = v * Y[:, c][:, None]; o = np.argsort(np.arctan2(v[:, 0], v[:, 1])); q = q[o]; a.fill(q[:, 0], q[:, 1], color=fill, ec=paper, lw=2, zorder=2 + c)
    c, off = cols[0][0], names
    for i, t in enumerate(T):
        if t in off:
            x, y = v[i] * Y[i, c]; a.plot(x, y, 'o', ms=5, color=ink, zorder=20); dx, dy, ha = off[t]; a.annotate(t, (x, y), (dx, dy), textcoords='offset points', ha=ha, va='center', fontsize=11, color=ink, zorder=21)
    a.plot(0, 0, 'o', ms=4, color=paper if cols[-1][1] == red else ink, zorder=30); a.set_xlim(reach[0], reach[1]); a.set_ylim(reach[2], reach[3]); a.text(.0, 1.04, title, transform=a.transAxes, fontsize=13, weight='bold', color=ink)
    x0 = reach[0]; y0 = reach[2]; a.plot([x0, x0 + ring], [y0, y0], color=ink, lw=2, clip_on=False); a.text(x0 + ring / 2, y0 + (reach[3] - reach[2]) * .02, f'{ring} hours', ha='center', fontsize=11, color=ink)
    for k, (_, fill, label) in enumerate(cols): a.add_patch(p.Rectangle((.0 + k * .25, -.1), .035, .035, transform=a.transAxes, color=fill, clip_on=False)); a.text(.045 + k * .25, -.083, label, transform=a.transAxes, fontsize=11.5, color=ink, va='center')
panel([.03, .2, .44, .61], [(1, '#cde2fb', '1782'), (2, '#86b6ef', '1814'), (3, '#2a78d6', '1834'), (6, '#0d366b', '1900')], (-215, 185, -245, 115), 50, 'By coach, then by train', {'Calais': (0, 12, 'center'), 'Strasbourg': (8, 6, 'left'), 'Nice': (0, -13, 'center'), 'Bayonne': (0, -13, 'center'), 'Brest': (0, 13, 'center')})
panel([.54, .2, .44, .61], [(6, '#0d366b', '1900'), (7, red, 'today')], (-13.2, 14.5, -16, 9), 5, '1900 and today, 14 times larger', {'Calais': (0, 12, 'center'), 'Strasbourg': (8, 6, 'left'), 'Nice': (0, -13, 'center'), 'Bayonne': (-9, -4, 'right'), 'Brest': (0, 13, 'center'), 'Le Havre': (-6, 11, 'right')})
a = g.axes[1]; a.annotate('Paris', (0, 0), (0, -13), textcoords='offset points', ha='center', fontsize=10.5, color=ink, zorder=31)
g.text(.03, .94, 'How France shrank', fontsize=20, weight='bold', color=ink); g.text(.03, .895, 'Each town lies in its true direction from Paris, as far out as the trip takes in hours, from station to station.', fontsize=12.5, color=soft)
g.text(.03, .018, 'Old times: Album de statistique graphique, Ministère des Travaux Publics, Paris, 1888 and 1900.\nToday: shortest trip on Thursday, 7 January 2027. Timetables of SNCF, regions, cities and operators of France, via transport.data.gouv.fr,\nunder ODbL 1.0. Data modified. Contains information from Réseaux urbains et interurbains d’Île-de-France Mobilités (IDFM) and from Réseau urbain TCL,\ncurrently made available under the terms of the “Mobility Data Licence”.', fontsize=8.8, color=soft, linespacing=1.4, va='bottom'); g.savefig(OUT, dpi=170, facecolor=paper)
