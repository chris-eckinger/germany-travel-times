"""python3 homunculus.py W TILE NAME PICTURE.png [TILE NAME]...: the same travel times twice: land as it is, and stretched so that every resident gets the same room (flow-based cartogram after Gastner, Seguy and More 2018, written anew). "Overall", from the place, Monday-Thursday, every 81st tile."""
from common import *
import time, matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt; from matplotlib.colors import BoundaryNorm, ListedColormap; from scipy.fft import dctn, idctn; from scipy.ndimage import gaussian_filter, map_coordinates; from scipy.spatial import cKDTree
B = [0, 15, 30, 40, 50, 60, 90, 120, 180, 240, 300, 360, 480, 720, 1080, 1441]; A = tiles(); T = A[::81]; w = np.fromfile(S + '/in/population.bin', '<i4', offset=104).astype(float); g = int(sys.argv[2]); marks = [(int(a), b) for a, b in zip(sys.argv[5::2], sys.argv[6::2])]
v = np.minimum(field('wf')[np.flatnonzero(P == g)[0]], 1440).astype('f4') @ WEIGHTS['overall'].astype('f4')
n, h = 512, 2.6; lo = (A.min(0) + A.max(0)) / 2 - n * h / 2                                # square of 1,331 km, 2.6 km a cell; everything outside gets the average density
ij = lambda q: (q - lo) / h - .5
c = np.clip(np.round(ij(A)).astype(int), 0, n - 1); pop = np.zeros((n, n)); np.add.at(pop, (c[:, 0], c[:, 1]), w); land = np.zeros((n, n), bool); land[c[:, 0], c[:, 1]] = True
Y, X = np.meshgrid(np.arange(n), np.arange(n), indexing='ij'); mean = pop[land].mean(); t0 = time.time()
def stretch(pts, sigma=1.2, floor=.08):
    r = np.where(land, pop + floor * mean, mean * (1 + floor)); r = gaussian_filter(r, sigma, mode='nearest'); avg = r.mean(); k = 2 - 2 * np.cos(np.pi * np.arange(n) / n); K = k[:, None] + k[None]; K[0, 0] = 1; f = dctn(r - avg, type=2, norm='ortho') / -K; f[0, 0] = 0; u = idctn(f, type=2, norm='ortho'); gy, gx = np.gradient(u); p = pts.copy(); t, dt = 0., 1e-3
    vel = lambda q, t: np.stack([map_coordinates(a / ((1 - t) * r + t * avg), q.T, order=1, mode='nearest') for a in (gy, gx)], 1)
    while t < 1:
        dt = min(dt, 1 - t); a = vel(p, t); b = vel(p + a * dt / 2, t + dt / 2); e = np.abs(b - a).max() * dt
        if e > .2: dt /= 2; continue
        p += b * dt; t += dt; dt *= 1.4 if e < .08 else 1
    return p
e = np.stack(np.meshgrid(np.arange(n + 1) - .5, np.arange(n + 1) - .5, indexing='ij'), -1); q = stretch(e.reshape(-1, 2)).reshape(e.shape); print('stretching', round(time.time() - t0, 1), 's')
centre = np.stack([(Y[land] + .5) * h + lo[0], (X[land] + .5) * h + lo[1]], 1); val = np.full((n, n), np.nan); val[land] = v[cKDTree(T).query(centre)[1]]
d1, d2 = q[1:, 1:] - q[:-1, :-1], q[1:, :-1] - q[:-1, 1:]; area = np.abs(d1[..., 0] * d2[..., 1] - d1[..., 1] * d2[..., 0]) / 2; print('share of the picture against share of residents, cells of the place: closeness (correlation)', round(np.corrcoef(area[land], pop[land])[0, 1], 3))
for lim in (120, 180, 240, 300, 360): m = land & (val <= lim); print(f'up to {lim // 60} h: {m.sum() / land.sum():.0%} of the land, {area[m].sum() / area[land].sum():.0%} of the stretched picture, {pop[m].sum() / pop.sum():.0%} of the residents')
cmap = ListedColormap(plt.get_cmap('Spectral_r')(np.linspace(0, 1, len(B) - 1))); norm = BoundaryNorm(B, len(B) - 1); f, ax = plt.subplots(1, 2, figsize=(11.6, 7.4), layout='constrained')
for a, z, t in zip(ax, (e, q), ('The land as it is', 'Every resident gets about the same room')):
    s = a.pcolormesh(z[..., 1], z[..., 0], np.ma.masked_invalid(val), cmap=cmap, norm=norm, linewidth=0, antialiased=False); a.set_aspect('equal'); a.axis('off'); a.set_title(t, loc='left', fontsize=12)
    m = z[:-1, :-1][land]; a.set_xlim(m[:, 1].min() - 4, m[:, 1].max() + 4); a.set_ylim(m[:, 0].min() - 4, m[:, 0].max() + 4)
    for tile, name in [(g, sys.argv[3])] + marks:
        o = ij(A[tile]); o = np.array([map_coordinates(z[..., k], (o + .5)[:, None], order=1)[0] for k in (0, 1)]); a.plot(o[1], o[0], 'o', ms=8 if tile == g else 4, mfc='white', mec='black'); a.annotate(name, (o[1], o[0]), (5, 4), textcoords='offset points', fontsize=8, weight='bold')
b = f.colorbar(s, ax=ax, orientation='horizontal', shrink=.5, ticks=B[1:-1]); b.ax.set_xticklabels([f'{x} min' if x < 60 else f'{x // 60}h{x % 60:02d}' if x % 60 else f'{x // 60} h' for x in B[1:-1]], fontsize=7, rotation=50); f.savefig(sys.argv[4], dpi=85)
