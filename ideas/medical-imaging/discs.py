"""python3 discs.py W PICTURE.png: a place as a disc, like the bull's eye of the heart (idea 5ze). Rings by distance (25, 50, 100, 200, 400 km), eight directions, time of the middle resident; below, minutes more or less than usual for that ring (middle of 47 cities). "Overall", Monday to Thursday, from the place, Germany."""
from common import *
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt; from matplotlib.patches import Wedge
T = tiles(); n = len(T); res = np.maximum(np.fromfile(S + '/in/population.bin', '<i4', offset=104), 0).astype(float); own = np.sort(np.unique(P[:49], return_index=True)[1]); live = np.flatnonzero(res > 0); live = live[::3]; R = (0, 25, 50, 100, 200, 400)
def mid(v, w): o = np.argsort(v); c = np.cumsum(w[o]); return v[o][np.searchsorted(c, c[-1] / 2)]
D = np.full((47, 5, 8), np.nan)
for i, k in enumerate(own):
    v = np.fromfile(f'{S}/every/from.{k % 3}', '<u2', n, offset=k // 3 * n * 2)[live] / 10; z = T[live] - T[P[k]]; r = np.hypot(*z.T); a = ((np.degrees(np.arctan2(z[:, 1], z[:, 0])) + 22.5) % 360 // 45).astype(int); g = np.searchsorted(R, r, 'right') - 1; w = res[live]
    for q in range(5):
        for s in range(8):
            m = (g == q) & (a == s)
            if w[m].sum() > 20000: D[i, q, s] = mid(v[m], w[m])
norm = np.nanmedian(D, axis=(0, 2)); X = D - norm[None, :, None]; print('usual minutes by ring', norm.round()); print('longest against shortest direction in a ring, middle of the places', np.nanmedian(np.nanmax(D, 2) / np.nanmin(D, 2), 0).round(2))
one = np.nanmean(X / norm[None, :, None], (1, 2)); rest = np.nanstd(X / norm[None, :, None] - one[:, None, None]); print('spread between places', one.std().round(2), 'within a place', rest.round(2))
mix = lambda a, b, k, n: tuple((np.array([int(a[z:z + 2], 16) for z in (1, 3, 5)]) * (1 - k / (n - 1)) + np.array([int(b[z:z + 2], 16) for z in (1, 3, 5)]) * k / (n - 1)) / 255)
COL = [mix(a, b, k, n_) for a, b, n_ in [('#a5e68c', '#1f7a2c', 2), ('#9ccdf7', '#0a2f6e', 3), ('#ffe58f', '#d47800', 2), ('#ffbdb3', '#42000b', 4), ('#dcc6f7', '#2c0a58', 4)] for k in range(n_)] + [(.54, .43, .36)]; DIV = plt.get_cmap('RdBu_r')
show = [('Göttingen', 415836), ('Frankfurt', 1606450), ('Berlin', 774886), ('München', 1056262), ('Köln', 1165565), ('Hamburg', 527915), ('Greifswald', 174531), ('Dresden', 704341)]
f, ax = plt.subplots(2, 8, figsize=(15.5, 4.5), layout='constrained')
for c, (name, t) in enumerate(show):
    i = int(np.flatnonzero(P[own] == t)[0])
    for row in (0, 1):
        x = ax[row, c]
        for q in range(5):
            for s in range(8):
                v = D[i, q, s]; col = '#eeeeee' if np.isnan(v) else COL[step(v)] if row == 0 else DIV(.5 + .5 * np.clip(X[i, q, s] / norm[q] / .5, -1, 1)); x.add_patch(Wedge((0, 0), q + 1, 90 - 45 * s - 22.5, 90 - 45 * s + 22.5, width=1, facecolor=col, edgecolor='white', lw=1))
        x.set_xlim(-5.1, 5.1); x.set_ylim(-5.1, 5.1); x.set_aspect('equal'); x.axis('off')
    ax[0, c].set_title(name, fontsize=12, weight='bold')
ax[0, 0].text(-5.6, 0, 'time', rotation=90, va='center', ha='right', fontsize=11); ax[1, 0].text(-5.6, 0, 'blue quicker, red slower\nthan usual so far away', rotation=90, va='center', ha='right', fontsize=9.5); f.suptitle('A place as a disc: rings up to 25, 50, 100, 200 and 400 km, north is up, grey: hardly anybody or not Germany', fontsize=12.5); f.savefig(sys.argv[2], dpi=100)
