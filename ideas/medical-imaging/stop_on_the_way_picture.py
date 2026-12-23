"""python3 stop_on_the_way_picture.py W HOURS STATIONS WAY PICTURE.png: what a stop of three hours costs on the way, at every station (idea 5zc). WAY/f.st and WAY/t.st: hours at the stations, from and to the six cities of WAY/six (sample.c, STATIONS=1)."""
import sys; W, HOURS, ST, WAY, OUT = sys.argv[1:]
from stop_on_the_way import *
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt; from matplotlib.colors import ListedColormap
real, trains, names, all_ = train_stations(ST); inside = (all_[real, 1] > 5.8 * 70) & (all_[real, 1] < 15.1 * 70.1) & (all_[real, 0] > 47.2 * 110.6) & (all_[real, 0] < 55.1 * 110.6); real, trains = real[inside], trains[inside]; name = lambda i: names[i]
six = [int(x) for x in open(WAY + '/six')]; q = all_[real]
from scipy.spatial import cKDTree
round_ = cKDTree(all_).query_ball_point(q, .4)                                                 # a large station is several stops in the timetable: the best of all within 400 m
F, To = (np.stack([m[:, r].min(1) for r in round_], 1).astype('f4') for k in 'ft' for m in [np.fromfile(f'{WAY}/{k}.st', '<u2').reshape(6, -1, 24)])
steps, cols = [-999, 15, 30, 60, 90, 9999], ['#0b4f3c', '#2f9468', '#e0a100', '#f0cf8a', '#d9dde1']; short = lambda s: s.replace(', Hauptbahnhof', '').replace(' Hauptbahnhof', '').replace('S+U ', '').replace(' Hbf', '').replace(' Bahnhof', '').replace('S Südkreuz Bhf', 'Berlin Südkreuz').split(',')[0].split(' (')[0]
f, ax = plt.subplots(1, 3, figsize=(13.2, 6.6), layout='constrained')
for x, (A, Z, i, j) in zip(ax, (('Köln', 'Berlin', 0, 1), ('Hamburg', 'München', 2, 3), ('Freiburg', 'Dresden', 4, 5))):
    a, b = (int(np.flatnonzero(start == six[k])[0]) for k in (i, j)); d = H[a, b, list(LEAVE)].mean(); e, _ = extra(F[i], To[j], H[a, b]); k = np.digitize(e, steps) - 1
    for s in range(5)[::-1]: x.scatter(q[k == s, 1], q[k == s, 0], s=(34, 24, 15, 9, 3)[s], color=cols[s], linewidths=0, zorder=6 - s)
    away = (km(q, C[a]) > 45) & (km(q, C[b]) > 45); print(A, Z, f'{d:.0f} min; stations up to 15/30/60 min extra, over 45 km from both ends:', [int((away & (e <= m)).sum()) for m in (15, 30, 60)]); used, said = [C[a], C[b]], []
    for s in np.argsort(e - np.minimum(trains, 300) / 20):
        if len(said) == 7: break
        if not away[s] or e[s] > 50 or min(km(np.array(used), q[s])) < 62: continue
        used.append(q[s]); said.append(f'{short(name(real[s]))} {max(e[s], 0):.0f}'); t_ = (q[s] - C[a]) @ (C[b] - C[a]) / ((C[b] - C[a]) @ (C[b] - C[a])); on = C[a] + t_ * (C[b] - C[a]); right = q[s, 1] > on[1] if abs(C[a, 1] - C[b, 1]) < 200 else q[s, 1] < (C[a, 1] + C[b, 1]) / 2 + 100
        x.annotate(said[-1], q[s, ::-1], (6, 3) if right else (-6, 3), textcoords='offset points', ha='left' if right else 'right', fontsize=9, weight='bold', color='#222', zorder=9, bbox=dict(fc='white', alpha=.8, lw=0, pad=.6))
    print('   ', ', '.join(said)); g = [int(km(q, c).argmin()) for c in C]; o, _ = extra(H[a], H[:, b], H[a, b]); far = (km(C, C[a]) > 40) & (km(C, C[b]) > 40) & (o < 60); print('    check, city tile / its station:', ', '.join(f'{short(name(real[s]))} {o[c]:.0f}/{e[s]:.0f}' for c, s in enumerate(g) if far[c]))
    for c, nm in ((C[a], A), (C[b], Z)): x.scatter(c[1], c[0], s=80, color='#111', zorder=8); x.annotate(nm, c[::-1], (0, 9), textcoords='offset points', ha='center', fontsize=11.5, weight='bold', zorder=9, bbox=dict(fc='white', alpha=.8, lw=0, pad=.6))
    x.set_title(f'{A} to {Z}, direct {int(d) // 60} h {int(d) % 60:02d}', fontsize=11.5, weight='bold'); x.set_aspect('equal'); x.axis('off'); x.margins(.04)
f.legend(handles=[plt.Line2D([], [], marker='o', ls='', ms=m, color=c, label=t) for c, t, m in zip(cols, ('up to 15 min', 'up to 30', 'up to 60', 'up to 90', 'more'), (8, 7, 6, 5, 4))], loc='outside lower center', ncol=5, frameon=False)
f.suptitle('Where could we stop on the way?   What a stop of three hours adds to the time on the way (the stay itself not counted)', fontsize=12.5); f.savefig(OUT, dpi=105)
