# Where would the seven electors of 1356 meet today?   python3 electors.py draw <engine inputs with Czechia and the residents> <folder>   writes homes.i32 (all tiles with residents) and jobs.i32 (the seats)
#   then: workplaces <inputs> homes.i32 jobs.i32 <folder>/m 1     then: python3 electors.py read <inputs> <folder>
import sys, numpy as np
do, I, O = sys.argv[1:4]; b = np.memmap(I + '/tiles.bin', np.uint8, 'r'); d = {}
for k in range(int(b[12:16].view(np.uint32)[0])):
    e = np.array(b[64 + 40 * k:104 + 40 * k]); at, n = int(e[32:36].view(np.uint32)[0]), int(e[28:32].view(np.uint32)[0]); name = bytes(e[:24]).rstrip(b'\0').decode()
    if name in ('latitude_e7', 'longitude_e7', 'population', 'first_foreign'): d[name] = np.frombuffer(b[at:at + n * 4].tobytes(), np.int32)
la, lo, first = d['latitude_e7'] / 1e7, d['longitude_e7'] / 1e7, int(d['first_foreign'][0])
SEATS = {'Mainz': (50.0013, 8.2590), 'Trier': (49.7567, 6.6525), 'Köln': (50.9430, 6.9589), 'Praha': (50.0830, 14.4353), 'Heidelberg': (49.4036, 8.6756), 'Wittenberg': (51.8674, 12.6620), 'Berlin': (52.5251, 13.3694)}
TOWNS = {'Frankfurt': (50.1071, 8.6638), 'Aachen': (50.7678, 6.0915), 'Nürnberg': (49.4456, 11.0825), 'Rhens': (50.2815, 7.6170), 'Erfurt': (50.9725, 11.0385), 'Fulda': (50.5548, 9.6840), 'Kassel': (51.3127, 9.4476), 'Leipzig': (51.3455, 12.3821), 'Würzburg': (49.8018, 9.9358), 'Regensburg': (49.0116, 12.0996), 'Metz': (49.1097, 6.1772)}
near = lambda p: int(np.argmin(((la - p[0]) * 111.2) ** 2 + ((lo - p[1]) * 70) ** 2))
if do == 'draw':
    h = np.flatnonzero(d['population'] > 0); h.astype(np.int32).tofile(O + '/homes.i32'); np.array([near(p) for p in SEATS.values()], np.int32).tofile(O + '/jobs.i32'); print(len(h), 'tiles, first foreign', first); sys.exit()
h = np.fromfile(O + '/homes.i32', np.int32); m = np.fromfile(O + '/m.0', np.float32).reshape(7, -1); avg = m.mean(0); worst = m.max(0); g = np.abs(m[:, None] - m[None]).sum((0, 1)) / 98 / np.maximum(avg, 1); fair = avg * (1 + g)
hm = lambda x: f'{int(round(x)) // 60}:{int(round(x)) % 60:02d}'; X = np.c_[la[h], lo[h]]; print('seats:', *SEATS)
def line(n, j): print(f'{n:28s} {X[j, 0]:.3f} {X[j, 1]:.3f}  average {hm(avg[j])}  longest {hm(worst[j])}  ', *[hm(v) for v in m[:, j]], f' share of tiles better {100 * (avg < avg[j]).mean():.2f}%')
line('best average', avg.argmin()); line('longest trip shortest', worst.argmin()); line('short and fair', fair.argmin())
for n, p in {**TOWNS, **SEATS}.items():
    q = np.hypot((X[:, 0] - p[0]) * 111.2, (X[:, 1] - p[1]) * 70); j = int(q.argmin())
    if q[j] < 2: line(n, j)
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as p
from matplotlib.colors import ListedColormap, BoundaryNorm
x, y = (X[:, 1] * .63 * 45).astype(int), (X[:, 0] * 45).astype(int); x0, y1 = x.min(), y.max(); G = np.full((y1 - y.min() + 1, x.max() - x0 + 1), np.nan); o = np.argsort(-avg); G[y1 - y[o], x[o] - x0] = avg[o] / 60
steps = [0, 4, 5, 6, 7, 99]; cm = ListedColormap(['#0d366b', '#2a78d6', '#86b6ef', '#cde2fb', '#ecebe6']); ink, soft, red = '#0b0b0b', '#52514e', '#eb6834'
f, (a, b) = p.subplots(1, 2, figsize=(12.4, 7.2), dpi=110, gridspec_kw=dict(width_ratios=[1.25, 1])); f.patch.set_facecolor('#fcfcfb'); a.imshow(G, cmap=cm, norm=BoundaryNorm(steps, 5), interpolation='nearest'); a.axis('off')
WHO = {'Mainz': 'Archbishop of Mainz', 'Trier': 'Archbishop of Trier', 'Köln': 'Archbishop of Cologne', 'Praha': 'King of Bohemia', 'Heidelberg': 'Count Palatine', 'Wittenberg': 'Duke of Saxony', 'Berlin': 'Margrave of Brandenburg'}; EN = {'Köln': 'Cologne', 'Praha': 'Prague'}; F = SEATS['Mainz'], TOWNS['Frankfurt']
px = lambda q: (q[1] * .63 * 45 - x0, y1 - q[0] * 45); fx, fy = px(TOWNS['Frankfurt']); PUT = {'Mainz': (-8, 7, 'right'), 'Heidelberg': (9, -12, 'left')}
for n, q in SEATS.items():
    u, w = px(q); a.plot([u, fx], [w, fy], '-', c=red, lw=1.3, alpha=.8); a.plot(u, w, 'o', ms=8, c=ink, mec='white', mew=1.5); dx, dy, ha = PUT.get(n, (0, 9, 'center')); a.annotate(EN.get(n, n), (u, w), (dx, dy), textcoords='offset points', ha=ha, fontsize=10.5, color=ink, bbox=dict(boxstyle='round,pad=.15', fc='white', ec='none', alpha=.82))
a.plot(fx, fy, 'o', ms=12, c=red, mec='white', mew=2); a.annotate('Frankfurt', (fx, fy), (9, 9), textcoords='offset points', fontsize=12, weight='bold', color=ink, bbox=dict(boxstyle='round,pad=.15', fc='white', ec='none', alpha=.82))
a.legend([p.Line2D([], [], marker='s', ls='', ms=11, c=cm(i)) for i in range(5)], ['under 4 h', '4 to 5 h', '5 to 6 h', '6 to 7 h', 'over 7 h'], loc='upper center', bbox_to_anchor=(.5, .02), ncol=5, frameon=False, fontsize=10, handletextpad=.1, columnspacing=.9)
j = int(avg.argmin()); q = np.argsort(m[:, j])[::-1]; b.set_facecolor('#fcfcfb'); s = list(SEATS); say = lambda v: f'{int(round(v)) // 60} h {int(round(v)) % 60:02d}'
for k, i in enumerate(q): b.barh(k, m[i, j] / 60, .58, color='#2a78d6'); b.text(m[i, j] / 60 + .1, k, say(m[i, j]), va='center', fontsize=11.5, color=ink)
b.set_yticks(range(7), [f'{WHO[s[i]]}\n{EN.get(s[i], s[i])}' for i in q], fontsize=10.5, color=ink); b.set_xlim(0, 9); b.set_xticks([]); b.tick_params(length=0); [z.set_visible(False) for z in b.spines.values()]; b.set_title(f'From Frankfurt back home, average {say(avg[j])}', loc='left', fontsize=12.5, color=soft)
f.text(.03, .945, 'The seven electors would still meet in Frankfurt', fontsize=20, weight='bold', color=ink); f.text(.03, .905, 'Since 1356 the king was to be elected there. By train and bus today, no place in Germany or Czechia gives the seven a shorter average trip.', fontsize=11.5, color=soft)
f.text(.03, .015, "Average of a day's trips, Monday to Thursday, 6 in the morning to 8 in the evening, waiting included; main stations of the seven towns. The electors had\nno fixed capitals in 1356; the towns are the usual seats, Berlin stands for Brandenburg. Timetables: DELFI e.V.; Czechia: Oběhy with PID, IDS JMK (CC BY 4.0), merged.", fontsize=9.5, color=soft); f.subplots_adjust(.02, .11, .98, .85, wspace=.36); f.savefig(O + '/electors.png', facecolor=f.get_facecolor())
