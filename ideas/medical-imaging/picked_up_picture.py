"""python3 picked_up_picture.py W STATIONS PICTURE.png: at which station to pick up five guests (from Berlin, München, Köln, Frankfurt, Hamburg)? Average time to the door ("Overall"), the drive included."""
from picked_up import *
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
xy = lambda a, b: np.array([a * 110.6, b * 111.3 * np.cos(np.radians(51))]); guests = [int(np.hypot(*(T[start] - xy(*p)).T).argmin()) for p in ((52.52, 13.37), (48.14, 11.56), (50.94, 6.96), (50.11, 8.66), (53.55, 10.0))]
f, ax = plt.subplots(1, 3, figsize=(12.6, 5.6), layout='constrained'); clock = lambda v: f'{int(round(v)) // 60} h {int(round(v)) % 60:02d}'
for x, (town, a, b) in zip(ax, (('Steeden (Lahn)', 50.4090, 8.1305), ('Gerbershausen (Eichsfeld)', 51.3374, 9.9830), ('Emmelshausen (Hunsrück)', 50.1539, 7.5402))):
    g = int(np.hypot(*(T - xy(a, b)).T).argmin()); k, m = options(g, 25); t = (V[guests][:, at[k]] + m).mean(0); now = V[guests, g].mean(); i, j = t.argmin(), m.argmin(); each = V[guests][:, at[k[i]]] + m[i]
    print(f'{town}: no lift {clock(now)}; {name(k[i])} {clock(t[i])}, drive {m[i]:.0f}; nearest {name(k[j])} {clock(t[j])}, drive {m[j]:.0f}; each guest', (V[guests, g] - each).round()); z = lambda s: (q[k[s]] - T[g])[::-1]
    for s in np.argsort(t)[::-1]: x.scatter(*z(s), s=55, color='#c3c9d0', zorder=2)
    for s, c, lw in ((j, '#9a6a00', 2), (i, '#1f7a2c', 4)):
        x.plot(*np.c_[[0, 0], z(s)], color=c, lw=lw, zorder=3); x.scatter(*z(s), s=170, color=c, edgecolors='white', zorder=4)
        x.text(.02 if s == i else .98, -.02, f'{"Best" if s == i else "Nearest"}: {clock(t[s])}\n{name(k[s]).replace("(Lahn)-", "").replace(" Bahnhof", "")},\n{m[s]:.0f} min drive', transform=x.transAxes, ha='left' if s == i else 'right', va='top', fontsize=9.5, weight='bold', color=c)
    x.scatter(0, 0, marker='*', s=280, color='#111', zorder=5); x.set_title(f'{town}\nwithout a lift {clock(now)}', fontsize=11, weight='bold'); x.set_aspect('equal'); r = 10.5; x.set_xlim(-r, r); x.set_ylim(-r, r); x.set_xticks([]); x.set_yticks([]); x.spines[:].set_color('#ddd')
f.suptitle('Where to pick up five guests?  Average time to the door, the drive included.  Grey: other stations', fontsize=12.5); f.savefig(sys.argv[3], dpi=105)
