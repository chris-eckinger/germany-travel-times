"""python3 ten_people.py W PICTURE.png: ten residents instead of a curve (idea 5y), from what every_tile.c wrote (49 places, all tiles, from the place, Monday to Thursday, "Overall"). Person k stands for the k-th tenth of Germany's residents, nearest first, and gets the time of the middle one of that tenth."""
from common import *
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt; from matplotlib.patches import Circle, FancyBboxPatch
w = np.maximum(np.fromfile(S + '/in/population.bin', '<i4', offset=104), 0).astype(float); N = len(w); live = np.flatnonzero(w > 0); q = (np.arange(10) + .5) / 10; R = np.empty((49, 10)); half = np.empty(49)
for i in range(3):
    m = np.memmap(f'{S}/every/from.{i}', '<u2', 'r').reshape(-1, N)
    for k in range(len(m)): v = m[k][live] / 10.; o = np.argsort(v, kind='stable'); c = np.cumsum(w[live][o]); c /= c[-1]; R[3 * k + i] = v[o][np.searchsorted(c, q)]; half[3 * k + i] = v[o][np.searchsorted(c, .5)]
_, at = np.unique(P[:49], return_index=True); R, half = R[np.sort(at)], half[np.sort(at)]; C = step(R)
print(len(R), 'places;', len({tuple(c) for c in C}), 'different rows; colours in a row: least', min(len(set(c)) for c in C), 'most', max(len(set(c)) for c in C))
D = [np.abs(C[i] - C[j]).sum() for i in range(len(C)) for j in range(i)]; print('two places differ in', np.mean([np.sum(C[i] != C[j]) for i in range(len(C)) for j in range(i)]).round(1), 'of ten people on average; not at all in', f'{np.mean(np.array(D) == 0):.1%} of the pairs')
print('best and worst half-of-Germany time', half.min(), half.max())
mix = lambda a, b, k, n: tuple((np.array([int(a[z:z + 2], 16) for z in (1, 3, 5)]) * (1 - k / (n - 1)) + np.array([int(b[z:z + 2], 16) for z in (1, 3, 5)]) * k / (n - 1)) / 255)
G = [('#a5e68c', '#1f7a2c', 2), ('#9ccdf7', '#0a2f6e', 3), ('#ffe58f', '#d47800', 2), ('#ffbdb3', '#42000b', 4), ('#dcc6f7', '#2c0a58', 4)]; COL = [mix(a, b, k, n) for a, b, n in G for k in range(n)] + [(.54, .43, .36)]
show = [(n, int(np.flatnonzero(P[:49][np.sort(at)] == t)[0])) for n, t in (x.split(':') for x in sys.argv[3:]) for t in [int(t)]]; fig, ax = plt.subplots(figsize=(9, 1.25 * len(show) + .5)); hm = lambda m: f'{int(m) // 60}:{int(m) % 60:02}'
for r, (n, i) in enumerate(show):
    y = -1.5 * r; ax.text(-.2, y + .45, n, ha='right', va='center', fontsize=12); print(n, ' '.join(hm(x) for x in R[i]))
    for k in range(10): c = COL[C[i][k]]; ax.add_patch(Circle((k + .5, y + .84), .17, color=c)); ax.add_patch(FancyBboxPatch((k + .32, y + .12), .36, .46, boxstyle='round,pad=0,rounding_size=.15', color=c)); ax.text(k + .5, y - .06, hm(R[i][k]), ha='center', va='center', fontsize=8.5, color='#555')
ax.set_title('Ten residents of Germany travel home from here: how long does each need?', fontsize=12, loc='left'); ax.set_xlim(-2, 10.2); ax.set_ylim(-1.5 * (len(show) - 1) - .25, 1.15); ax.set_aspect('equal'); ax.axis('off'); plt.tight_layout(); plt.savefig(sys.argv[2], dpi=110)
