"""python3 touch_map.py W TILE LAT,LON OUT.stl PICTURE.png: the travel-time map to hold in the hand. Each colour range is one terrace: the start is the summit, far land is low. 150 mm high, 1 mm cells, terraces of 2 mm, so a printer with one nozzle can change the colour once per terrace. "Overall", Monday-Thursday."""
from common import *
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt; from scipy.spatial import cKDTree; from scipy import ndimage
i = int(np.flatnonzero(P == int(sys.argv[2]))[0]); la, lo = map(float, sys.argv[3].split(',')); v = field('wf')[i].astype('f4') @ WEIGHTS['overall'].astype('f4'); T = tiles(); km = T.min(0), T.max(0); T = T[::81]
SIDE, BASE, RISE = 150, 2.0, 2.0; k = (km[1][0] - km[0][0]) / (SIDE - 6); ny, nx = SIDE, int(np.ceil((km[1][1] - km[0][1]) / k)) + 6; gy, gx = np.mgrid[0:ny, 0:nx]; at = np.c_[(gy.ravel() - 2.5) * k + km[0][0], (gx.ravel() - 2.5) * k + km[0][1]]
d, n = cKDTree(T).query(at, k=5); land = (d[:, 0] < 9).reshape(ny, nx); t = np.median(v[n], 1).reshape(ny, nx); limits = [60, 120, 180, 240, 300, 360, 480]; level = np.where(land, 1 + len(limits) - np.searchsorted(limits, t), 0)
lab, m = ndimage.label(land); size = ndimage.sum(land, lab, range(1, m + 1)); level[(lab > 0) & np.isin(lab, 1 + np.flatnonzero(size < 4))] = 0      # islets a printer would lose
for g in range(1, 9):                                                                                                     # single towers of one cell break off: a terrace keeps only pieces of 3 cells or more
    l, m = ndimage.label(level >= g); z = ndimage.sum(level >= g, l, range(1, m + 1)); level[(l > 0) & np.isin(l, 1 + np.flatnonzero(z < 3))] = g - 1
h = BASE + RISE * level; tri = []
def quad(a, b, c, e): tri.extend(((a, b, c), (a, c, e)))
H = np.zeros((ny + 2, nx + 2)); H[1:-1, 1:-1] = h; zs = [0.0] + sorted(set(h.ravel()))
def wall(p, q, low, high):                                                                                                # split at every terrace, so neighbours share all corners (watertight)
    z = [x for x in zs if low <= x <= high]
    for a, b in zip(z, z[1:]): quad((*p, a), (*q, a), (*q, b), (*p, b))
for y in range(ny):
    for x in range(nx):
        t_ = h[y, x]; quad((x, y, t_), (x + 1, y, t_), (x + 1, y + 1, t_), (x, y + 1, t_)); quad((x, y, 0), (x, y + 1, 0), (x + 1, y + 1, 0), (x + 1, y, 0))
        for o, p, q in ((H[y, x + 1], (x, y), (x + 1, y)), (H[y + 1, x + 2], (x + 1, y), (x + 1, y + 1)), (H[y + 2, x + 1], (x + 1, y + 1), (x, y + 1)), (H[y + 1, x], (x, y + 1), (x, y))):
            if o < t_: wall(p, q, o, t_)
tri = np.array(tri, 'f4'); normal = np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0]); area = np.linalg.norm(normal, axis=1); rec = np.zeros(len(tri), np.dtype([('n', '<f4', 3), ('v', '<f4', (3, 3)), ('a', '<u2')])); rec['n'] = normal / area[:, None]; rec['v'] = tri
with open(sys.argv[4], 'wb') as f: f.write(b'travel times from one place'.ljust(80)); f.write(struct.pack('<I', len(tri))); f.write(rec.tobytes())
e = {}
for a, b, c in tri.astype(int).tolist():
    a, b, c = map(tuple, (a, b, c))
    for u, w in ((a, b), (b, c), (c, a)): e[u, w] = e.get((u, w), 0) + 1
bad = sum(e.get((w, u), 0) != q for (u, w), q in e.items()); vol = np.einsum('ij,ij->i', tri[:, 0].astype(float), np.cross(tri[:, 1], tri[:, 2]).astype(float)).sum() / 6
print(f'{nx} x {ny} x {h.max():.0f} mm, {k:.1f} km a cell, {len(tri)} triangles; open edges {bad}; volume {vol / 1000:.0f} cm3 (cells say {h.sum() / 1000:.0f}); share of the land per terrace, far to near:', ' '.join(f'{np.mean(level[level > 0] == g):.0%}' for g in range(1, 9)))
from matplotlib.colors import LightSource, ListedColormap
C = ListedColormap(['#cfd4da', '#7a1f3d', '#b5342f', '#dd6a2b', '#f0a93a', '#f7dc6b', '#a9d67a', '#4fae57', '#1f6fb2']); big = np.kron(h, np.ones((6, 6))); rgb = C(np.kron(level, np.ones((6, 6), int)) / 8.0)[..., :3]; shade = LightSource(315, 40).shade_rgb(rgb[::-1], ndimage.gaussian_filter(big, .8)[::-1] * 6, blend_mode='soft')
f, ax = plt.subplots(figsize=(7, 9), layout='constrained'); ax.imshow(shade); ax.axis('off'); ax.set_title('Travel times from Göttingen to hold in the hand:\neach colour is a terrace, the start is the summit'); f.savefig(sys.argv[5], dpi=90)
