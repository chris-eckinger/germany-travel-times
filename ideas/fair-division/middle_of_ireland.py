# Where is the middle of Ireland by bus and train?   python3 middle_of_ireland.py draw <engine inputs with Ireland and the residents> <folder>; workplaces <inputs> homes.i32 jobs.i32 <folder>/m 4; python3 middle_of_ireland.py read <inputs> <folder>
import sys, numpy as np
do, I, O = sys.argv[1:4]; b = np.memmap(I + '/tiles.bin', np.uint8, 'r'); d = {}; N = 400
for k in range(int(b[12:16].view(np.uint32)[0])):
    e = np.array(b[64 + 40 * k:104 + 40 * k]); at, n = int(e[32:36].view(np.uint32)[0]), int(e[28:32].view(np.uint32)[0]); name = bytes(e[:24]).rstrip(b'\0').decode()
    if name in ('latitude_e7', 'longitude_e7', 'population', 'first_foreign'): d[name] = np.frombuffer(b[at:at + n * 4].tobytes(), np.int32)
la, lo, pop, first = d['latitude_e7'] / 1e7, d['longitude_e7'] / 1e7, d['population'].astype(float), int(d['first_foreign'][0])
TOWNS = {'Dublin, Heuston': (53.3464, -6.2920), 'Dublin, Connolly': (53.3530, -6.2470), 'Athlone': (53.4273, -7.9367), 'Uisneach': (53.4900, -7.5617), 'Mullingar': (53.5230, -7.3460), 'Portlaoise': (53.0370, -7.3010), 'Portarlington': (53.1460, -7.1810), 'Tullamore': (53.2700, -7.4990), 'Tara': (53.5790, -6.6110), 'Cork': (51.9018, -8.4585), 'Galway': (53.2736, -9.0470), 'Limerick': (52.6587, -8.6240), 'Belfast': (54.5950, -5.9170), 'Kildare': (53.1630, -6.9080), 'Limerick Junction': (52.5010, -8.2000)}
near = lambda q, X: int(np.argmin(((X[:, 0] - q[0]) * 111.2) ** 2 + ((X[:, 1] - q[1]) * 66) ** 2))
if do == 'draw':
    e = np.flatnonzero((np.arange(len(la)) >= first) & (la > 51.38) & (la < 55.46) & (lo > -10.67) & (lo < -5.42) & ~((la > 55) & (lo > -5.95)));     # the joined files hold Great Britain and France too; the last part leaves out Kintyre
    r = np.random.default_rng(64); h = np.union1d(e[pop[e] > 0][::4], [e[near(q, np.c_[la[e], lo[e]])] for q in TOWNS.values()]); j = np.sort(r.choice(e, N, False, p=pop[e] / pop[e].sum()))
    h.astype(np.int32).tofile(O + '/homes.i32'); j.astype(np.int32).tofile(O + '/jobs.i32'); print(len(e), 'tiles,', len(h), 'places tried,', int(pop[e].sum()), 'residents'); sys.exit()
h, j = np.fromfile(O + '/homes.i32', np.int32), np.fromfile(O + '/jobs.i32', np.int32); M = np.empty((len(j), len(h)), np.float32)
for k in range(4): M[k::4] = np.fromfile(f'{O}/m.{k}', np.float32).reshape(-1, len(h))
X = np.c_[la[h], lo[h]]; hm = lambda x: f'{int(round(x)) // 60}:{int(round(x)) % 60:02d}'; print('people who cannot be reached within a day from Dublin:', (M[:, near(TOWNS['Dublin, Connolly'], X)] > 1439).sum())
def show(who, title):
    m = M[who]; avg = m.mean(0); s = np.sort(m, 0); n = len(m); gini = ((2 * np.arange(1, n + 1) - n - 1)[:, None] * s).sum(0) / (n * n * avg); fair = avg * (1 + gini); far = np.quantile(m, .9, 0)
    print(f'\n{title}: {n} people'); line = lambda t, k: print(f'  {t:26s} {X[k, 0]:.3f} {X[k, 1]:.3f}  average {hm(avg[k])}  short and fair {hm(fair[k])}  one in ten longer than {hm(far[k])}')
    line('best average', avg.argmin()); line('short and fair', fair.argmin()); [line(t, near(q, X)) for t, q in TOWNS.items()]
    hits = {}; r = np.random.default_rng(2)
    for _ in range(200):
        w = np.bincount(r.integers(0, n, n), minlength=n) / n; k = int((w @ m).argmin()); t = min(TOWNS, key=lambda t: np.hypot((X[k, 0] - TOWNS[t][0]) * 111.2, (X[k, 1] - TOWNS[t][1]) * 66)); hits[t] = hits.get(t, 0) + 1
    print('  best average if the people are drawn again, nearest town:', hits)
P = np.c_[la[j], lo[j]]; show(np.arange(len(j)), 'whole island'); dub = np.hypot((P[:, 0] - 53.35) * 111.2, (P[:, 1] + 6.26) * 66) < 30; show(np.flatnonzero(~dub), 'without the people within 30 km of Dublin')
north = (P[:, 0] > 54.12) & (P[:, 1] > -8.1); show(np.flatnonzero(~north), 'without Northern Ireland and its border (roughly)')
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as p
from matplotlib.colors import ListedColormap, BoundaryNorm
avg = M.mean(0); R, C = 48, 48 * .597; x, y = np.floor(X[:, 1] * C).astype(int), np.floor(X[:, 0] * R).astype(int); x0, y1 = x.min(), y.max(); G = np.full((y1 - y.min() + 1, x.max() - x0 + 1), np.nan); o = np.argsort(-avg); G[y1 - y[o], x[o] - x0] = avg[o] / 60
steps = [0, 4, 5, 6, 7, 99]; cm = ListedColormap(['#0d366b', '#2a78d6', '#86b6ef', '#cde2fb', '#ecebe6']); ink, soft, red = '#0b0b0b', '#52514e', '#eb6834'
f, (a, b) = p.subplots(1, 2, figsize=(12.4, 7.2), dpi=110, gridspec_kw=dict(width_ratios=[1.1, 1])); f.patch.set_facecolor('#fcfcfb'); a.imshow(G, cmap=cm, norm=BoundaryNorm(steps, 5), interpolation='nearest'); a.axis('off')
best = int(avg.argmin()); show_ = {'Dublin': tuple(X[best]), **{t: TOWNS[t] for t in ('Uisneach', 'Athlone', 'Cork', 'Galway', 'Limerick', 'Belfast')}}; val = {t: avg[near(q, X)] for t, q in show_.items()}
for t, q in show_.items():
    u, w = q[1] * C - x0, y1 - q[0] * R; hot = t in ('Dublin', 'Uisneach'); a.plot(u, w, 'o', ms=12 if hot else 8, c=red if t == 'Dublin' else 'white' if hot else ink, mec=red if t == 'Uisneach' else 'white', mew=2.5 if t == 'Uisneach' else 1.5)
    dy = -20 if t == 'Athlone' else 9; a.annotate(t, (u, w), (-10 if t == 'Athlone' else 0, dy), textcoords='offset points', ha='center', fontsize=12 if hot else 10.5, weight='bold' if hot else 'normal', color=ink, bbox=dict(boxstyle='round,pad=.15', fc='white', ec='none', alpha=.82))
a.legend([p.Line2D([], [], marker='s', ls='', ms=11, c=cm(i)) for i in range(5)], ['under 4 h', '4 to 5 h', '5 to 6 h', '6 to 7 h', 'over 7 h'], loc='upper center', bbox_to_anchor=(.5, .02), ncol=5, frameon=False, fontsize=10, handletextpad=.1, columnspacing=.9)
q = sorted(val, key=val.get, reverse=True); b.set_facecolor('#fcfcfb')
for k, t in enumerate(q): hot = t in ('Dublin', 'Uisneach'); b.barh(k, val[t] / 60, .6, color=red if hot else '#2a78d6'); b.text(val[t] / 60 + .08, k, f'{int(round(val[t])) // 60} h {int(round(val[t])) % 60:02d}', va='center', fontsize=11.5, color=ink, weight='bold' if hot else 'normal')
b.set_yticks(range(len(q)), q, fontsize=12, color=ink); b.set_xlim(0, 8.4); b.set_xticks([]); b.tick_params(length=0); [s.set_visible(False) for s in b.spines.values()]; b.set_title('Average trip between this place and a resident of the island', loc='left', fontsize=12.5, color=soft)
f.text(.03, .945, 'The middle of Ireland is at its edge', fontsize=20, weight='bold', color=ink); f.text(.03, .905, 'In legend the provinces met at Uisneach, near the geographical centre. By bus and train, Dublin is the easiest place to meet.', fontsize=11.5, color=soft)
f.text(.03, .015, f'{len(j)} people drawn from all residents of the island; average of a day\'s trips, Monday to Thursday, 6 in the morning to 8 in the evening, waiting included. The trains of Northern Ireland\nare missing in the data, except Belfast to Dublin, so times there are too long. Timetables: National Transport Authority and Translink, CC BY 4.0, changed: files merged and corrected.', fontsize=9.5, color=soft); f.subplots_adjust(.02, .11, .98, .85, wspace=.22); f.savefig(O + '/middle_of_ireland.png', facecolor=f.get_facecolor())
