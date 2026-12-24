# Idea 5zzg, the test on walks that do not end at a stop: tile to tile over the real paths of a border strip.
# python3 walks_between_homes.py F GRAPH PROGRAM HOMES COUNTRY[,COUNTRY]     F: folder of export_fine.mjs; GRAPH: border_strip.py unpack (two countries: merge_walk_graphs.py); PROGRAM: walks_between_homes.c
import json, subprocess, sys
import numpy as np
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import connected_components
from scipy.spatial import cKDTree
F, G, PROGRAM, HOMES, COUNTRIES = sys.argv[1], sys.argv[2], sys.argv[3], int(sys.argv[4]), sys.argv[5].split(',')
def arrays(name):
    b = np.memmap(f'{F}/{name}.bin', 'u1', 'r'); u = lambda at: int.from_bytes(b[at:at + 4], 'little'); found = {}
    for k in range(u(12)):
        at = 64 + 40 * k; kind = {(1, 0): 'u1', (2, 0): '<u2', (4, 0): '<u4', (4, 1): '<i4'}[(int(b[at + 24]), int(b[at + 25]))]
        found[bytes(b[at:at + 24]).rstrip(b'\0').decode()] = np.frombuffer(b, kind, u(at + 28), u(at + 32))
    return found
T, I, where = arrays('tiles'), arrays('ids'), arrays('where'); ranges = json.load(open(F + '/ranges.json')); firsts = [at for _, at in json.load(open(F + '/parts.json'))]
RADIUS, SPEED = 6371008.8, 4.8 / 3.6; rng = np.random.default_rng(5)
def xyz(lat, lon): lat, lon = np.radians(lat / 1e7), np.radians(lon / 1e7); return np.column_stack([np.cos(lat) * np.cos(lon), np.cos(lat) * np.sin(lon), np.sin(lat)]) * RADIUS
nodes = np.fromfile(G + '/node_latitude_longitude.bin', '<i4').reshape(-1, 2); off = np.fromfile(G + '/edge_offsets.bin', '<u4').astype(np.int64); to = np.fromfile(G + '/edge_targets.bin', '<u4').astype(np.int32)
_, label = connected_components(csr_matrix((np.ones(len(to), 'u1'), to, off), shape=(len(nodes),) * 2), directed=False); usable = np.flatnonzero(np.bincount(label)[label] >= 1000)
tree = cKDTree(xyz(nodes[usable, 0].astype(float), nodes[usable, 1].astype(float)))
tile = np.concatenate([np.arange(*ranges[c]) for c in COUNTRIES]); side = np.concatenate([np.full(ranges[c][1] - ranges[c][0], n) for n, c in enumerate(COUNTRIES)])
box = (T['latitude_e7'][tile] > nodes[:, 0].min()) & (T['latitude_e7'][tile] < nodes[:, 0].max()) & (T['longitude_e7'][tile] > nodes[:, 1].min()) & (T['longitude_e7'][tile] < nodes[:, 1].max()); tile, side = tile[box], side[box]
at = xyz(T['latitude_e7'][tile].astype(float), T['longitude_e7'][tile].astype(float)); snap, near = tree.query(at, distance_upper_bound=700); inside = snap < 700; node = usable[np.where(inside, near, 0)]
size = np.where((I['high'][tile] >> 20) & 15 == 9, 'small', 'medium')
people = I['population'][tile].astype(float) * inside; around = cKDTree(at); homes, lists = [], []
order = rng.choice(len(tile), min(20 * HOMES, (people > 0).sum()), False, people / people.sum())
for home in order:
    close = np.array(around.query_ball_point(at[home], 12000)); close = close[close != home]
    if len(close) < 50 or inside[close].mean() < .97: continue                                 # near the edge of the strip, or no paths there
    if len(COUNTRIES) > 1: close = close[side[close] != side[home]]
    close = close[inside[close]]
    if len(close) < 30: continue
    homes.append(home); d = np.linalg.norm(at[close] - at[home], axis=1); weight = 1 / np.maximum(d, 300)      # as many near ones as far ones
    lists.append(rng.choice(close, min(400, len(close)), False, weight / weight.sum()))
    if len(homes) == HOMES: break
with open('/dev/shm/pairs-'+sys.argv[5], 'wb') as f:
    np.int32(len(homes)).tofile(f)
    for home, close in zip(homes, lists): np.int32([node[home], len(close)]).tofile(f); node[close].astype('<i4').tofile(f)
subprocess.run([PROGRAM, G, '/dev/shm/pairs-'+sys.argv[5], '/dev/shm/metres-'+sys.argv[5], '60000'], check=True); path = np.fromfile('/dev/shm/metres-'+sys.argv[5], '<f4')
o, s, sec = T['access_offsets'], T['access_stations'], T['access_seconds']; feed = lambda station: np.searchsorted(firsts, station, 'right')
line, real, low, high, own_low, own_high, shared, sizes = ([] for _ in range(8)); at_pair = 0; check = []
for home, close in zip(homes, lists):
    mine = dict(zip(s[o[tile[home]]:o[tile[home] + 1]].tolist(), sec[o[tile[home]]:o[tile[home] + 1]].tolist()))
    for other in close:
        metres = path[at_pair]; at_pair += 1; real.append((metres + snap[home] + snap[other]) / SPEED if metres >= 0 else np.inf)
        chord = np.linalg.norm(at[home] - at[other]); line.append(np.ceil(2 * RADIUS * np.arcsin(chord / 2 / RADIUS) * 1.33 / SPEED))
        both = [(mine[x], y) for x, y in zip(s[o[tile[other]]:o[tile[other] + 1]].tolist(), sec[o[tile[other]]:o[tile[other] + 1]].tolist()) if x in mine]
        low.append(max((abs(a - b) for a, b in both), default=0)); high.append(min((a + b for a, b in both), default=1 << 30)); shared.append(len(both)); sizes.append(size[other])
line, real, low, high, shared, sizes = map(np.array, (line, real, low, high, shared, sizes)); have = shared > 0; ok = np.isfinite(real)
print(*COUNTRIES, '|', len(homes), 'homes', len(line), 'pairs, no way found', int((~ok).sum()), '| with a shared stop %.0f%%' % (100 * have.mean()))
against = low > high; print('  lower above upper: %d of %d (%.3f%%), by over 20 s %d' % (against[have].sum(), have.sum(), 100 * against[have].mean(), (low > high + 20)[have].sum()))
k = have & ok; print('  real walk under the lower one by over 20 s %.2f%%, by over 2 min %.2f%%; over the upper one by over 20 s %.2f%%, by over 2 min %.2f%%' % tuple(100 * v[k].mean() for v in (real < low - 20, real < low - 120, real > high + 20, real > high + 120)))
rules = {'line x 1.33': line, 'between, else the way by the stop': np.minimum(np.maximum(line, low), high), 'between, else the line': np.where(against, line, np.minimum(np.maximum(line, low), high))}
for name, which in {'all with a shared stop': k, 'line up to 1 km': k & (line * SPEED / 1.33 <= 1000), '1 to 3 km': k & (line * SPEED / 1.33 > 1000) & (line * SPEED / 1.33 <= 3000), 'over 3 km': k & (line * SPEED / 1.33 > 3000), 'small tiles': k & (sizes == 'small'), 'medium tiles': k & (sizes == 'medium'), 'contradicting': k & against}.items():
    if which.sum() < 5: continue
    print('  %-24s%7d ' % (name, which.sum()) + ' | '.join('%s: middle error %.1f min, over 5 min %.1f%%' % (rule, np.median(np.abs(v - real)[which]) / 60, 100 * (np.abs(v - real)[which] > 300).mean()) for rule, v in rules.items()))
