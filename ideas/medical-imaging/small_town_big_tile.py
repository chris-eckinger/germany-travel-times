"""python3 small_town_big_tile.py W FILE PLACES: partial volume. A large tile (H3 size 8, as used outside Germany) counts from its centre. What do its residents really have, seen with the small tiles (size 9) inside it?
FILE: whole blocks of tiles from sample.c (every 13th block of 4,096). Compared per large tile: the centre, the place nearest to the middle of the residents, the small tile with most residents; truth = mean over the residents."""
import h3, numpy as np, struct, sys
W, FILE, PLACES = sys.argv[1], sys.argv[2], int(sys.argv[3]); B = np.array([15, 30, 40, 50, 60, 90, 120, 180, 240, 300, 360, 480, 720, 1080, 1439.99]); step = lambda v: np.searchsorted(B, v, 'left')
def streams(name):
    b = open(f'{W}/in/{name}.bin', 'rb').read(); o = {}
    for e in range(struct.unpack_from('<I', b, 12)[0]): at = 64 + 40 * e; c, off = struct.unpack_from('<II', b, at + 28); o[b[at:at + 24].rstrip(b'\0').decode()] = np.frombuffer(b, {1: 'u1', 2: '<u2', 4: '<i4'}[b[at + 24]], c, off if c else 0)
    return o
t = streams('tiles'); people = np.fromfile(W + '/in/population.bin', '<i4', offset=104).astype(float); la, lo = t['latitude_e7'] / 1e7, t['longitude_e7'] / 1e7
at = np.flatnonzero(np.arange(len(la)) // 4096 % 13 == 0); H = np.fromfile(FILE, '<u2').reshape(PLACES, -1, 24); assert H.shape[1] == len(at)
O = np.zeros(24); O[6:10] = .1; O[10:16] = .2 / 6; O[16:20] = .1; V = (H @ O.astype('f4')).T; V[(H >= 1440).any(2).T] = np.nan; group = {}
for k, i in enumerate(at):
    c = h3.latlng_to_cell(la[i], lo[i], 9); y, x = h3.cell_to_latlng(c)
    if abs(y - la[i]) < 2e-6 and abs(x - lo[i]) < 3e-6: group.setdefault(h3.cell_to_parent(c, 8), {})[c] = k
rows = []; 
for parent, kids in group.items():
    centre = h3.cell_to_center_child(parent, 9); k = np.array(list(kids.values())); w = people[at[k]]
    if len(kids) < 7 or centre not in kids or w.sum() == 0: continue
    y, x = la[at[k]], lo[at[k]]; mid = np.argmin(np.hypot(y - w @ y / w.sum(), (x - w @ x / w.sum()) * .63)); rows.append((V[kids[centre]], V[k[mid]], V[k[w.argmax()]], w @ V[k] / w.sum(), w.sum(), np.ptp(V[k][w > 0], axis=0)))
C, M, T, truth = (np.array([r[i] for r in rows]) for i in range(4)); w = np.array([r[4] for r in rows]); spread = np.array([r[5] for r in rows]); ok = ~np.isnan(truth + C).any(1); print(f'{ok.sum()} large tiles with residents, {w[ok].sum():.0f} people; difference inside one tile (middle, 9 of 10): {np.median(spread[ok]):.0f}, {np.quantile(spread[ok], .9):.0f} min')
for name, v in (('centre (today)', C), ('nearest to the middle of the residents', M), ('small tile with most residents', T)):
    line = []
    for label, m in (('all', ok), ('under 200 residents', ok & (w < 200)), ('200 to 2,000', ok & (w >= 200) & (w < 2000)), ('over 2,000', ok & (w >= 2000))):
        d = v[m] - truth[m]; line.append(f'{label} ({m.sum()}): bias {d.mean():+.1f}, middle error {np.median(abs(d)):.1f}, 9 of 10 below {np.quantile(abs(d), .9):.0f} min, other colour {np.mean(step(v[m]) != step(truth[m])):.0%}')
    print(name + '\n    ' + '\n    '.join(line))
