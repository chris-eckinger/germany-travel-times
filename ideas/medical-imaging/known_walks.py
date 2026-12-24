"""python3 known_walks.py W: can the known walks to stops tell when the straight line between two points is wrong (a river, a railway in between)?
A stop X with real walks to at least 3 other stops stands for the place. For every tile with a known real walk to X (the truth) that walk is worked out without X: straight line x 1.33;
then with the stops S that both reach: never shorter than |tile-S minus X-S|, never longer than tile-S plus S-X. Germany; W/strip from station_places.mjs."""
from common import *
IN = sys.argv[3] if len(sys.argv) > 3 else S + '/in'      # or a folder of export_fine.mjs with where.bin (stations' coordinates), then the country: its name in ranges.json
def arrays(name):
    b = np.memmap(f'{IN}/{name}.bin', 'u1', 'r'); h = bytes(b[:4096]); o = {}
    for e in range(struct.unpack_from('<I', h, 12)[0]):
        at = 64 + 40 * e; t, c, off = struct.unpack_from('<III', h, at + 24); size = t & 255 if t > 255 else t; o[h[at:at + 24].rstrip(b'\0').decode()] = np.frombuffer(b, {4: '<i4', 2: '<u2', 1: 'u1'}[size], c, off)
    return o
T, F = arrays('tiles'), arrays('footpaths'); where = arrays('where') if len(sys.argv) > 3 else None; ll = lambda f: (where[f] if where else np.fromfile(f'{S}/strip/{f}', '<i4')) / 1e7; k = 111.3 * np.cos(np.radians(51))
A = np.c_[T['latitude_e7'] / 1e7, T['longitude_e7'] / 1e7]; Q = np.c_[ll('latitude_e7'), ll('longitude_e7')]; V = 4.8 / 3.6
acc_o, acc_s, acc_t = T['access_offsets'], T['access_stations'], T['access_seconds'].astype(int); fo, ft, fs = F['footpath_offsets'], F['footpath_targets'], F['footpath_seconds'].astype(int)
tile_of = np.repeat(np.arange(len(A)), np.diff(acc_o)); first, end = __import__('json').load(open(IN + '/ranges.json'))[sys.argv[4]] if where else (0, len(A)); mine = np.unique(acc_s[acc_o[first]:acc_o[end]])
order = np.argsort(acc_s, kind='stable'); at = np.searchsorted(acc_s[order], np.arange(len(Q) + 1)); print('tiles', len(A), 'walks', len(acc_s), 'walks between stops', len(ft))
apart = int(sys.argv[2]) if len(sys.argv) > 2 else 0       # only stops at least so many seconds on foot from X (a home is rarely as close to stops as another stop is)
rng = np.random.default_rng(1); X = mine[np.diff(fo)[mine] >= 3]; X = rng.permutation(X)[:int(sys.argv[5]) if len(sys.argv) > 5 else 25000]; out = []
for x in X:
    near = dict(zip(ft[fo[x]:fo[x + 1]].tolist(), fs[fo[x]:fo[x + 1]].tolist())); near = {s: v for s, v in near.items() if s != x and v >= apart}
    for e in order[at[x]:at[x + 1]]:
        t = tile_of[e]; r = range(acc_o[t], acc_o[t + 1]); both = [(acc_t[i], near[acc_s[i]]) for i in r if int(acc_s[i]) in near]
        if not both: continue
        c = np.cos(np.radians(A[t, 0])); m = 1000 * np.hypot((A[t, 0] - Q[x, 0]) * 111.19, (A[t, 1] - Q[x, 1]) * 111.19 * c); b = np.array(both); out.append((m, acc_t[e], len(b), abs(b[:, 0] - b[:, 1]).max(), (b[:, 0] + b[:, 1]).min()))
m, true, n, low, high = np.array(out, float).T; line = m * 1.33 / V; ok = (m > 50) & (m < 12000); m, true, n, low, high, line = (v[ok] for v in (m, true, n, low, high, line)); print(*sys.argv[4:5], 'pairs', len(m), 'bounds against each other (lower above upper): %.3f%%, by over 20 s: %.3f%%' % (100 * (low > high).mean(), 100 * (low > high + 20).mean()), 'shared stops, middle', np.median(n))
print('the bounds hold: walk below the lower one by over 20 s: %.2f%%, above the upper one by over 20 s: %.2f%%' % (100 * (true < low - 20).mean(), 100 * (true > high + 20).mean()))
both = np.clip(line, low, np.maximum(low, high)); mixed = np.where(high > 1e5, line, (low + high) / 2)
def show(name, v, w): e = (v - true)[w] / 60; print(f'  {name:34s} mean {e.mean():+.1f} min | middle error {np.median(abs(e)):.1f} | off by over 2 min {100 * (abs(e) > 2).mean():.0f}% | over 5 min {100 * (abs(e) > 5).mean():.1f}% | too quick by over 5 min {100 * (e < -5).mean():.1f}%')
for name, w in (('all', m > 0), ('up to 500 m', m < 500), ('500 to 1000 m', (m >= 500) & (m < 1000)), ('1 to 3 km', (m >= 1000) & (m < 3000)), ('3 to 12 km', m >= 3000), ('something in the way: real walk over twice the line', true > 2 * m / V)):
    print(name, w.sum()); show('straight line x 1.33', line, w); show('not below the lower bound', np.maximum(line, low), w); show('not above the upper bound', np.minimum(line, high), w); show('between both', both, w); show('middle of both', mixed, w)
against = low > high
if against.any():
    print('contradicting', int(against.sum())); show('straight line x 1.33', line, against); show('the way by the stop', high, against); show('the lower bound', low, against); show('the middle', (low + high) / 2, against)
