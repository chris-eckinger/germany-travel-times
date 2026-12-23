"""python3 late_for_distance.py W TILE LAT,LON NAME PICTURE.png: like the delay map after a stroke: which regions are reached later, which sooner than usual for their distance? "Usual" = the running median over all inhabited sampled tiles at about the same distance. "Overall", Monday-Thursday."""
from common import *
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
i = int(np.flatnonzero(P == int(sys.argv[2]))[0]); la, lo = map(float, sys.argv[3].split(',')); V = field('wf')[i].astype('f4'); v = V @ WEIGHTS['overall'].astype('f4'); T = tiles()[::81]; people = np.fromfile(S + '/in/population.bin', '<i4', offset=104)[::81]
here = np.array([la * 110.6, lo * 111.3 * np.cos(np.radians(51))]); km = np.hypot(*(T - here).T); ok = (V < 1440).all(1) & (people > 0); o = np.argsort(km[ok]); d, t = km[ok][o], v[ok][o]; half = 300
usual = np.array([np.median(t[max(0, k - half):k + half]) for k in range(0, len(t), 20)]); expect = np.interp(km, d[::20], usual); late = v - expect
print(f'{ok.sum()} tiles; within half an hour of usual: {np.mean(abs(late[ok]) < 30):.0%}; more than an hour later {np.mean(late[ok] > 60):.0%}, sooner {np.mean(late[ok] < -60):.0%}; share of the differences explained by distance alone {1 - np.var(late[ok]) / np.var(v[ok]):.0%}')
for a, b in ((0, 50), (50, 100), (100, 200), (200, 300), (300, 450)): m = ok & (km >= a) & (km < b); print(f'{a}-{b} km: usual {np.median(v[m]):.0f} min, 1 in 10 below {np.quantile(v[m], .1):.0f}, 1 in 10 above {np.quantile(v[m], .9):.0f}')
f, ax = plt.subplots(1, 2, figsize=(13, 8), layout='constrained')
for a, val, c, lo_, hi, title in ((ax[0], v, 'viridis_r', 60, 480, f'{sys.argv[4]}: minutes'), (ax[1], late, 'RdYlBu_r', -120, 120, 'Minutes later (red) or sooner (blue) than usual for the distance')):
    q = a.scatter(T[ok][:, 1], T[ok][:, 0], c=val[ok], s=5, cmap=c, vmin=lo_, vmax=hi, marker='h', lw=0); a.plot(here[1], here[0], 'k*', ms=12); a.set_aspect(1); a.axis('off'); a.set_title(title); f.colorbar(q, ax=a, shrink=.5)
f.savefig(sys.argv[5], dpi=70)
for n, y, x in (('München', 48.14, 11.58), ('Hamburg', 53.55, 10.0), ('Berlin', 52.52, 13.40), ('Frankfurt', 50.11, 8.68), ('Köln', 50.94, 6.96), ('Dresden', 51.05, 13.74), ('Trier', 49.75, 6.64), ('Görlitz', 51.15, 14.98), ('Eifel, Prüm', 50.21, 6.42), ('Bavarian Forest, Freyung', 48.81, 13.55)):
    m = ok & (np.hypot(T[:, 0] - y * 110.6, T[:, 1] - x * 111.3 * np.cos(np.radians(51))) < 8); print(n, f'{m.sum()} tiles, {np.median(v[m]):.0f} min, {np.median(late[m]):+.0f} against usual')
