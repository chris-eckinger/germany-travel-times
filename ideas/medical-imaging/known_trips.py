"""python3 known_trips.py W STATIONS PICTURE.png: the time scale with trips one knows (idea 5x), from what every_tile.c wrote (every/from.0 to .2: 49 places, all tiles, Monday to Thursday, "Overall").
The known towns are the 47 places themselves; the larger the more residents within 10 km. Their names: the town in the name of the nearest railway station."""
from common import *
import re, matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
T = tiles(); w = np.maximum(np.fromfile(S + '/in/population.bin', '<i4', offset=104), 0).astype(float); N = len(w); F = sys.argv[2] + '/'; rd = lambda k, d: np.fromfile(F + k, d); tr = np.flatnonzero(rd('train_station', 'u1')); la, lo = rd('latitude_e7', '<i4')[tr] / 1e7, rd('longitude_e7', '<i4')[tr] / 1e7; XY = np.c_[la * 110.6, lo * 111.3 * np.cos(np.radians(51))]; off, txt = rd('name_offsets', '<u4'), open(F + 'names_utf8', 'rb').read()
p, at = np.unique(P[:49], return_index=True); V = np.empty((49, len(p)), 'f4')
for i in range(3): m = np.memmap(f'{S}/every/from.{i}', '<u2', 'r').reshape(-1, N); V[i::3] = m[:, p] / 10.
V = V[at]; size = np.array([w[np.hypot(*(T - T[t]).T) < 10].sum() for t in p]); name = []
for t in p:
    d = np.hypot(*(XY - T[t]).T); n = [txt[off[tr[k]]:off[tr[k] + 1]].decode() for k in np.argsort(d)[:12]]; h = [x for x in n if re.search(r'Hbf|Hauptbahnhof', x) and not x.startswith('Haupt')]; x = re.sub(r'^(S\+U|S|U) ', '', (h or [x for x in n if not x.startswith('Haupt')])[0]); x = re.split(r',| Hbf| Hauptbahnhof| Bahnhof|\(|-Hbf', x)[0].strip(); name.append({'Stadtmitte': 'Stuttgart', 'Jena Paradies': 'Jena'}.get(x, x))
print(', '.join(f'{n} {s / 1000:.0f}' for n, s in sorted(zip(name, size), key=lambda q: -q[1])))
groups = [0, 60, 120, 180, 240, 300, 360, 480, 720]; hm = lambda m: f'{int(round(m)) // 60}:{int(round(m)) % 60:02}'
def ladder(i, least=0):                                     # per rung the largest town in it, not one closer than 25 min to the rung before
    out = []
    for a, b in zip(groups, groups[1:]):
        c = [j for j in range(len(p)) if j != i and a <= V[i, j] < b and size[j] >= least and (not out or V[i, j] - V[i, out[-1]] >= 25)]
        if c: out.append(max(c, key=lambda j: size[j]))
    return out
big = 200e3; cov = np.array([[any(j != i and a <= V[i, j] < b and size[j] >= big for j in range(len(p))) for a, b in zip(groups, groups[1:])] for i in range(len(p))])
print('towns with 200,000 residents within 10 km:', (size >= big).sum(), '| rung filled, share of the', len(p), 'places:', ', '.join(f'{hm(a)}-{hm(b)} {x:.0%}' for a, b, x in zip(groups, groups[1:], cov.mean(0)))); print('rungs per place: least', cov.sum(1).min(), 'middle', np.median(cov.sum(1)), 'most', cov.sum(1).max())
for n in ('Göttingen', 'Berlin', 'Greifswald', 'Aachen'): i = next(k for k, x in enumerate(name) if n in x); print('from', name[i] + ':', ', '.join(f'{name[j]} {hm(V[i, j])}' for j in ladder(i, big)))
top = np.argsort(-size)[:14]; pairs = sorted((V[i, j], abs(V[i, j] - V[j, i]), name[i], name[j]) for i in top for j in top if i < j); print('pairs of the 14 largest:', ' | '.join(f'{a}-{b} {hm(m)} (back {d:.0f} min other)' for m, d, a, b in pairs[::4]))
# picture: today's scale and the one with towns, from Göttingen
def mix(a, b, k, n): a, b = [np.array([int(x[q:q + 2], 16) for q in (1, 3, 5)]) for x in (a, b)]; return tuple((a + (b - a) * k / (n - 1)) / 255)        # colours and borders of web/settings.js (steps between them mixed evenly)
G = [('#a5e68c', '#1f7a2c', [15, 30]), ('#9ccdf7', '#0a2f6e', [40, 50, 60]), ('#ffe58f', '#d47800', [90, 120]), ('#ffbdb3', '#42000b', [180, 240, 300, 360]), ('#dcc6f7', '#2c0a58', [480, 720])]
C = [mix(a, b, k, max(len(e), 2)) for a, b, e in G for k in range(len(e))]; E = [0] + [x for g in G for x in g[2]]
fig, ax = plt.subplots(3, 1, figsize=(9, 5.4)); pos = lambda m: np.interp(m, E, np.arange(len(E)))
for a, title, n in zip(ax, ('Today: minutes and hours only', 'With trips from Göttingen that one may know', 'With trips from Greifswald'), (None, 'Göttingen', 'Greifswald')):
    for k, c in enumerate(C): a.add_patch(plt.Rectangle((k, 0), 1, .5, color=c))
    for k in range(1, len(C)): a.text(k, -.1, f'{E[k]} min' if E[k] < 60 else f'{E[k] / 60:g} h', ha='center', va='top', fontsize=8.5, color='#444')
    if n:
        i = next(k for k, x in enumerate(name) if n in x)
        for q, j in enumerate(ladder(i, big)): x = pos(V[i, j]); y = .72 + .3 * (q % 2); a.plot([x, x], [.5, y], color='#333', lw=1); a.text(x, y + .02, name[j], ha='center', va='bottom', fontsize=9.5)
    a.set_xlim(0, len(C)); a.set_ylim(-.35, 1.35); a.axis('off'); a.set_title(title, fontsize=10.5, loc='left')
plt.tight_layout(); plt.savefig(sys.argv[3], dpi=110)
