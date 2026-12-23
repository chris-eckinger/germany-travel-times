"""python3 stand_in.py W [PICTURE.png]: zoomed out, one small tile stands for each hexagon of H3 resolution 7 (about 5 km2). Which one should it be, so that good spots are not overlooked? Random groups of the 47 places, from the places, "Overall", Monday-Thursday, every tile (every_tile.c).
middle: the first tile in the order of the hexagon tree, which is the middle one where it exists (today). residents: the tile with the most residents. known 1, 4, 16: the tile that is best on average from 1, 4 or 16 OTHER places, fixed beforehand. best: the best tile of the hexagon for this very group (needs all tiles). mean: residents' average."""
from common import *
import h3  # every/from.0 to .2: places 0, 3, 6 ...; 1, 4, 7 ...; 2, 5, 8 ...
b = open(S + '/in/tiles.bin', 'rb').read(); n = struct.unpack_from('<I', b, 12)[0]; o = {}
for e in range(n):
    at = 64 + 40 * e; nm = b[at:at + 24].rstrip(b'\0').decode(); c, off = struct.unpack_from('<II', b, at + 28)
    if 'e7' in nm: o[nm] = np.frombuffer(b, '<i4', c, off) / 1e7
la, lo = o['latitude_e7'], o['longitude_e7']; N = len(la); w = np.fromfile(S + '/in/population.bin', '<i4', offset=104).astype(float)
cells = np.array([h3.str_to_int(h3.latlng_to_cell(a, c, 9)) for a, c in zip(la, lo)], 'u8'); seven = np.array([h3.str_to_int(h3.cell_to_parent(h3.int_to_str(int(c)), 7)) for c in cells], 'u8')
order = np.lexsort((cells, seven)); s7 = seven[order]; first = np.r_[0, np.flatnonzero(np.diff(s7)) + 1]; size = np.diff(np.r_[first, N]); group = np.empty(N, int); group[order] = np.repeat(np.arange(len(first)), size); G = len(first)
V = np.empty((49, N), 'u2')
for i in range(3): V[i::3] = np.fromfile(f'{S}/every/from.{i}', '<u2').reshape(-1, N)
V = V[np.unique(P[:49], return_index=True)[1]]; rng = np.random.default_rng(3); print(len(V), 'places;', N, 'tiles in', G, 'hexagons')
def least(v): k = np.lexsort((v, group)); return k[np.r_[0, np.flatnonzero(np.diff(group[k])) + 1]]
mid, res = order[first], least(-w); people = np.bincount(group, w, G); lived = people > 0; r = {}; col = lambda x: np.searchsorted([15, 30, 40, 50, 60, 90, 120, 180, 240, 300, 360, 480, 720, 1080], x, 'right')
for z in () if len(sys.argv) > 2 else (1, 2, 3, 5, 10):
    for _ in range(30):
        pick = rng.permutation(len(V)); g, others = pick[:z], pick[z:]; v = V[g].mean(0) / 10; top = v.min(); bst = least(v); mean = np.bincount(group, v * (w + 1e-6), G) / np.bincount(group, w + 1e-6, G); good = v[bst] <= top + 15
        for name, x in (('middle', v[mid]), ('residents', v[res]), ('known 1', v[least(V[others[:1]].mean(0))]), ('known 4', v[least(V[others[:4]].mean(0))]), ('known 16', v[least(V[others[:16]].mean(0))]), ('best', v[bst]), ('mean', mean)):
            r.setdefault((z, name), []).append((x.min() - top, (x <= top + 15)[good].mean(), good.sum(), np.average((x - mean)[lived], weights=people[lived]), np.average((col(x) == col(mean))[lived], weights=people[lived]), np.average(np.abs(x - mean)[lived], weights=people[lived])))
print('people | stand-in | best shown is behind the best: middle, 9 of 10 below (min) | of the hexagons with a tile within 15 min of the best, shown as such | such hexagons | against the average of the residents there: minutes, distance in minutes, same colour (residents)')
for (z, name), q in r.items(): q = np.array(q); print(z, '|', name, '|', f'{np.median(q[:, 0]):.0f}, {np.quantile(q[:, 0], .9):.0f} | {q[:, 1].mean():.0%} | {np.median(q[:, 2]):.0f} | {q[:, 3].mean():+.0f}, {q[:, 5].mean():.0f}, {q[:, 4].mean():.0%}')
if len(sys.argv) > 2:                          # the price: how large does the land within T minutes of ONE place look, against all tiles; then the picture
    count = np.bincount(group, minlength=G); area = {}
    for i in range(len(V)):
        v = V[i] / 10; one = least(V[(i + 1) % len(V)])
        for T in (60, 120, 240):
            for name, k in (('middle', mid), ('residents', res), ('known 1', one)): area.setdefault((T, name), []).append((count[v[k] <= T].sum(), (v <= T).sum()))
    for (T, name), q in area.items(): q = np.sum(q, 0); print(f'land within {T} min of one place looks {q[0] / q[1]:.2f} times its size | {name}')
    import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt; from matplotlib.colors import BoundaryNorm, ListedColormap
    ids = np.unique(P[:49]); g = [int(np.flatnonzero(ids == t)[0]) for t in (1114072, 774886, 1056262, 527915, 704341)]; v = V[g].mean(0) / 10; top = v.min(); kn = least(V[[k for k in range(len(V)) if k not in g][:16]].mean(0)); E = [-1, 5, 10, 15, 20, 30, 45, 60, 90, 120, 5000]; cm = ListedColormap(np.r_[plt.get_cmap('Spectral_r')(np.linspace(0, 1, 9)), [[.88, .89, .91, 1]]])
    f, ax = plt.subplots(1, 2, figsize=(11.6, 6.6), layout='constrained')
    for x, k, t in zip(ax, (mid, kn), ('Today: the middle tile stands for its group', 'The best-connected tile stands for its group')):
        q = np.flatnonzero((la[mid] > 50.7) & (la[mid] < 52.8) & (lo[mid] > 10.4) & (lo[mid] < 14.2)); q = q[np.argsort(-v[k[q]])]; k = k[q]; q = mid[q]; s = x.scatter(lo[q] * 111.3 * np.cos(np.radians(51)), la[q] * 110.6, c=v[k] - top, s=11, marker='h', linewidths=0, cmap=cm, norm=BoundaryNorm(E, 10)); x.set_aspect('equal'); x.axis('off'); x.set_title(t, loc='left', fontsize=11)
        for a, b, name in ((52.525, 13.369, 'Berlin'), (51.345, 12.381, 'Leipzig'), (51.477, 11.987, 'Halle'), (50.972, 11.038, 'Erfurt'), (51.04, 13.732, 'Dresden'), (52.13, 11.627, 'Magdeburg')): x.annotate(name, (b * 111.3 * np.cos(np.radians(51)), a * 110.6), (7, 5), textcoords='offset points', fontsize=9, weight='bold', bbox=dict(fc='white', ec='none', alpha=.7, pad=1))
    c = f.colorbar(s, ax=ax, orientation='horizontal', shrink=.5, ticks=E[1:-1]); c.set_label(f'minutes longer than at the best place ({top // 60:.0f} h {top % 60:02.0f}), average of five people'); f.savefig(sys.argv[2], dpi=85)
