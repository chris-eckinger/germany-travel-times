# Idea 5zzg: the direct walks of two pages against the real paths, the same pairs of tiles for both.
# python3 walks_two_pages.py OLD NEW GRAPH STARTS PROGRAM HOMES COUNTRY     OLD, NEW: folders of export_fine.mjs (tiles) of the two pages, with the same tiles; GRAPH: border_strip.py unpack;
# STARTS: tile_starts.bin from tile_starts.py unpack; PROGRAM: walks_between_homes.c. The real walk goes from the start at the houses of one tile to that of the other; OLD shows the straight line, NEW keeps it between the known walks.
import json, os, subprocess, sys
import numpy as np
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import connected_components
from scipy.spatial import cKDTree
OLD, NEW, G, STARTS, PROGRAM, HOMES, COUNTRY = *sys.argv[1:6], int(sys.argv[6]), sys.argv[7]; SPEED, RADIUS = 4.8 / 3.6, 6371008.8; rng = np.random.default_rng(5)
def arrays(folder, name):
    b = np.memmap(f'{folder}/{name}.bin', 'u1', 'r'); u = lambda at: int.from_bytes(b[at:at + 4], 'little'); found = {}
    for k in range(u(12)):
        at = 64 + 40 * k; kind = {(1, 0): 'u1', (2, 0): '<u2', (4, 0): '<u4', (4, 1): '<i4'}[(int(b[at + 24]), int(b[at + 25]))]
        found[bytes(b[at:at + 24]).rstrip(b'\0').decode()] = np.frombuffer(b, kind, u(at + 28), u(at + 32))
    return found
def xyz(lat, lon): lat, lon = np.radians(lat / 1e7), np.radians(lon / 1e7); return np.column_stack([np.cos(lat) * np.cos(lon), np.cos(lat) * np.sin(lon), np.sin(lat)]) * RADIUS
tables = [arrays(folder, 'tiles') for folder in (OLD, NEW)]; I, J = arrays(OLD, 'ids'), arrays(NEW, 'ids'); T = tables[1]; first, end = json.load(open(NEW + '/ranges.json'))[COUNTRY]
assert json.load(open(OLD + '/ranges.json'))[COUNTRY] == [first, end] and (I['low'][first:end] == J['low'][first:end]).all() and (I['high'][first:end] == J['high'][first:end]).all(), 'other tiles'
nodes = np.fromfile(G + '/node_latitude_longitude.bin', '<i4').reshape(-1, 2); off = np.fromfile(G + '/edge_offsets.bin', '<u4').astype(np.int64); to = np.fromfile(G + '/edge_targets.bin', '<u4').astype(np.int32)
_, label = connected_components(csr_matrix((np.ones(len(to), 'u1'), to, off), shape=(len(nodes),) * 2), directed=False); usable = np.flatnonzero(np.bincount(label)[label] >= 1000)
tree = cKDTree(xyz(nodes[usable, 0].astype(float), nodes[usable, 1].astype(float))); tile = np.arange(first, end)
la, lo = T['latitude_e7'][tile], T['longitude_e7'][tile]; box = (la > nodes[:, 0].min()) & (la < nodes[:, 0].max()) & (lo > nodes[:, 1].min()) & (lo < nodes[:, 1].max()); tile = tile[box]
middle = np.column_stack([T['latitude_e7'][tile], T['longitude_e7'][tile]]).astype(float); start = middle.copy(); ids = (J['high'][tile].astype('u8') << np.uint64(32)) | J['low'][tile]
S = np.fromfile(STARTS, [('h3', '<u8'), ('latitude', '<i4'), ('longitude', '<i4'), ('nl', '<i4'), ('no', '<i4')]); at = np.minimum(np.searchsorted(S['h3'], ids), len(S) - 1); known = S['h3'][at] == ids
start[known, 0], start[known, 1] = S['latitude'][at[known]], S['longitude'][at[known]]
centre, place = xyz(*middle.T), xyz(*start.T); snap, near = tree.query(place, distance_upper_bound=700); inside = snap < 700; node = usable[np.where(inside, near, 0)]
people = J['population'][tile].astype(float) * inside; around = cKDTree(centre); homes, lists = [], []
for home in rng.choice(len(tile), min(20 * HOMES, (people > 0).sum()), False, people / people.sum()):
    close = np.array(around.query_ball_point(centre[home], 12000)); close = close[close != home]
    if len(close) < 50 or inside[close].mean() < .97: continue                                 # near the edge of the strip, or no paths there
    close = close[inside[close]]; weight = 1 / np.maximum(np.linalg.norm(centre[close] - centre[home], axis=1), 300); homes.append(home); lists.append(rng.choice(close, min(400, len(close)), False, weight / weight.sum()))
    if len(homes) == HOMES: break
a, b = f'/dev/shm/pairs-{os.getpid()}', f'/dev/shm/metres-{os.getpid()}'
with open(a, 'wb') as f:
    np.int32(len(homes)).tofile(f)
    for home, close in zip(homes, lists): np.int32([node[home], len(close)]).tofile(f); node[close].astype('<i4').tofile(f)
subprocess.run([PROGRAM, G, a, b, '60000'], check=True); path = np.fromfile(b, '<f4'); os.remove(a); os.remove(b)
def walks(T, t): at = slice(T['access_offsets'][t], T['access_offsets'][t + 1]); return dict(zip(T['access_stations'][at].tolist(), T['access_seconds'][at].tolist()))
line, real, bounds, k = [], [], [], 0
for home, close in zip(homes, lists):
    mine = [walks(T, tile[home]) for T in tables]
    for other in close:
        real.append((path[k] + snap[home] + snap[other]) / SPEED if path[k] >= 0 else np.inf); k += 1
        line.append(np.ceil(2 * RADIUS * np.arcsin(np.linalg.norm(centre[home] - centre[other]) / 2 / RADIUS) * 1.33 / SPEED)); row = []
        for T, m in zip(tables, mine): both = [(m[x], y) for x, y in walks(T, tile[other]).items() if x in m]; row += [max((abs(p - q) for p, q in both), default=0), min((p + q for p, q in both), default=1 << 30)]
        bounds.append(row)
line, real, bounds = np.array(line), np.array(real), np.array(bounds); low, high = bounds[:, 2], bounds[:, 3]; ok = np.isfinite(real); shared = high < 1 << 30
new = np.minimum(np.maximum(line, low), high); same_rule_old = np.minimum(np.maximum(line, bounds[:, 0]), bounds[:, 1])
print(f'{COUNTRY}: {len(homes)} homes, {len(line)} pairs, no way found {(~ok).sum()}, with a shared stop {100 * shared.mean():.0f}% (older tables {100 * (bounds[:, 1] < 1 << 30).mean():.0f}%); the page changes {100 * (new != line).mean():.0f}% of the walks')
v = ok & shared; print('  bounds against each other: %d of %d, by over 20 s %d | real walk under the lower one by over 2 min %.2f%%, over the upper one by over 2 min %.2f%%' % ((low > high)[v].sum(), v.sum(), (low > high + 20)[v].sum(), 100 * (real < low - 120)[v].mean(), 100 * (real > high + 120)[v].mean()))
metres = line * SPEED / 1.33
for name, w in (('all', ok), ('up to 1 km', ok & (metres <= 1000)), ('1 to 3 km', ok & (metres > 1000) & (metres <= 3000)), ('over 3 km', ok & (metres > 3000))):
    if w.sum() > 4: print(f'  {name:12s}{w.sum():7d} ' + ' | '.join('%s: middle error %.1f min, over 5 min %.1f%%, too quick by over 5 min %.1f%%' % (n, np.median(abs(x - real)[w]) / 60, 100 * (abs(x - real)[w] > 300).mean(), 100 * ((x - real)[w] < -300).mean()) for n, x in (('straight line', line), ('older tables', same_rule_old), ('new page', new))))
