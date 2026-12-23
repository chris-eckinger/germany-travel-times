"""python3 bundles_picture.py W OUT_OF_BUNDLES LAT,LON PICTURE.png [PEOPLE TITLE]: track density: how many residents' quickest trips run over each stretch."""
import numpy as np, struct, sys, matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
from matplotlib.collections import LineCollection
W = sys.argv[1]; b = open(W + '/in/tiles.bin', 'rb').read(); t = {}
for e in range(struct.unpack_from('<I', b, 12)[0]): at = 64 + 40 * e; c, off = struct.unpack_from('<II', b, at + 28); t[b[at:at + 24].rstrip(b'\0').decode()] = np.frombuffer(b, {1: 'u1', 2: '<u2', 4: '<i4'}[b[at + 24]], c, off)
la, lo = t['latitude_e7'] / 1e7, t['longitude_e7'] / 1e7; tile = np.repeat(np.arange(len(la)), np.diff(t['access_offsets'])); s, w = t['access_stations'], t['access_seconds']; o = np.lexsort((w, s)); u, f = np.unique(s[o], return_index=True)
n = s.max() + 1; Y, X = np.full(n, np.nan), np.full(n, np.nan); Y[u], X[u] = la[tile[o][f]], lo[tile[o][f]]      # a station stands about where the tile nearest on foot is
r = np.fromfile(sys.argv[2], np.dtype([('a', '<i4'), ('b', '<i4'), ('kind', '<i4'), ('load', '<f8')])); r = r[(r['a'] < n) & (r['b'] < n)]; people = np.fromfile(W + '/in/population.bin', '<i4', offset=104).sum() if len(sys.argv) < 6 else float(sys.argv[5])
key = r['a'].astype('i8') * n + r['b']; k, inv = np.unique(key, return_inverse=True); load = np.bincount(inv, r['load']); train = np.bincount(inv, r['load'] * (r['kind'] > 0)) > load / 2; A, B = k // n, k % n; ok = ~np.isnan(Y[A] + Y[B]); A, B, load, train = A[ok], B[ok], load[ok], train[ok]
km = np.hypot(Y[A] - Y[B], (X[A] - X[B]) * .63) * 111.2; print(f'{len(load)} stretches; residents {people}'); o = np.argsort(-load)
kmall = (load * km); q = np.sort(kmall)[::-1].cumsum() / kmall.sum(); order = np.argsort(-kmall)
for share in (.5, .8, .9): m = np.searchsorted(q, share) + 1; print(f'{share:.0%} of all kilometres run over {m} stretches ({m / len(load):.1%}), {km[order[:m]].sum():.0f} km of line')
print('busiest stretches, share of all residents:', '; '.join(f'{Y[A[i]]:.2f},{X[A[i]]:.2f}>{Y[B[i]]:.2f},{X[B[i]]:.2f} {load[i] / people:.0%}' for i in o[:10]))
LOW, SPAN = (1e-5, 4.5) if len(sys.argv) < 6 else (.008, 1.8); f, ax = plt.subplots(figsize=(8, 9.6), facecolor='#0b0f1a'); o = o[::-1]; share = load[o] / people; seg = np.stack([np.c_[X[A[o]], Y[A[o]]], np.c_[X[B[o]], Y[B[o]]]], 1); z = np.clip(np.log10(share / LOW) / SPAN, 0, 1)
col = plt.get_cmap('inferno')(.18 + .8 * z); col[:, 3] = .25 + .75 * z; ax.add_collection(LineCollection(seg, colors=col, linewidths=.25 + 6 * z ** 3, capstyle='round')); y, x = map(float, sys.argv[3].split(',')); ax.plot(x, y, 'o', c='w', ms=6)
ax.set_xlim(5.8, 15.1); ax.set_ylim(47.2, 55.1); ax.set_aspect(1 / .63); ax.axis('off'); ax.set_title(sys.argv[6].replace('|', '\n') if len(sys.argv) > 6 else 'The quickest trips from Göttingen to everybody in Germany,\nlaid on top of each other', color='w', fontsize=12); f.savefig(sys.argv[4], dpi=100, bbox_inches='tight', facecolor=f.get_facecolor())
