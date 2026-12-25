"""skyglow.py RESIDENTS.npz OUT.npz : how much brighter than natural the night sky is above each tile, estimated from residents alone.
Every resident gives the same light; it falls with distance d as (d^2 + h^2)^-1.25 (Walker: d^-2.5 far from a town). Two numbers, the light per resident C
and the softening h, are fitted to two German figures of the light atlas (Falchi 2016, table 2); the other figures are the check."""
import sys, numpy as np
from scipy.signal import fftconvolve
z = np.load(sys.argv[1]); R = 6371.; a0, o0 = np.radians(50.), np.radians(8.)
def plane(lat, lon):
    a, o = np.radians(lat), np.radians(lon) - o0; k = np.sqrt(2 / (1 + np.sin(a0) * np.sin(a) + np.cos(a0) * np.cos(a) * np.cos(o)))
    return R * k * np.cos(a) * np.sin(o), R * k * (np.cos(a0) * np.sin(a) - np.sin(a0) * np.cos(a) * np.cos(o))
x, y = plane(z['lat'], z['lon']); near = (x > -700) & (x < 900) & (y > -700) & (y < 800); pop = z['pop']
G = np.zeros((1500, 1600), 'f8'); np.add.at(G, ((y[near] + 700).astype(int), (x[near] + 700).astype(int)), pop[near])
# The page's data has no residents in Poland, Austria and Switzerland: the larger towns near the border, in thousands, rounded from memory.
TOWNS = [(53.43,14.55,390),(53.91,14.25,40),(53.34,15.04,65),(52.73,15.24,115),(51.94,15.51,140),(51.15,15.0,30),(51.21,16.16,95),(50.9,15.74,80),(51.11,17.03,670),(52.41,16.93,540),(51.27,15.57,40),
 (47.8,13.05,155),(48.31,14.29,210),(48.16,14.03,63),(48.26,13.04,17),(47.27,11.39,130),(47.58,12.17,20),(47.41,9.74,50),(47.5,9.74,30),(47.24,9.6,35),(48.21,16.37,1900),(47.07,15.44,290),
 (47.38,8.54,430),(47.42,8.6,250),(47.5,8.72,115),(47.42,9.37,76),(47.7,8.63,37),(47.56,7.59,175),(47.53,7.7,90),(47.39,8.05,80),(47.05,8.31,130),(46.95,7.45,135),(47.56,8.9,25),(47.65,9.17,22)]
for la, lo, n in TOWNS:
    X, Y = plane(la, lo); X, Y = int(X + 700), int(Y + 700); m = np.exp(-(np.arange(-6, 7)[:, None]**2 + np.arange(-6, 7)[None]**2) / (2 * 2.5**2)); G[Y-6:Y+7, X-6:X+7] += n * 1000 * m / m.sum()
t = np.arange(-200, 201); d2 = t[:, None]**2 + t[None]**2
de = z['de']; at = ((y[de] + 700).astype(int), (x[de] + 700).astype(int)); pd, ad = pop[de], z['area'][de]
target_pop, target_area = {87: 96.0, 688: 41.6, 3000: 2.7}, {87: 74.2, 688: 4.8, 3000: 0.1}
def shares(V): return {k: 100 * (pd * (V > k)).sum() / pd.sum() for k in target_pop}, {k: 100 * (ad * (V > k)).sum() / ad.sum() for k in target_area}
best = None
for h in (1, 2, 3, 4, 5, 6, 8, 10):
    ker = np.where(d2 <= 195**2, (d2 + h * h)**-1.25, 0); V = fftconvolve(G, ker, 'same')[at]
    # C from the area above 87 (74.2 %), then the misfit of the people above 688 (41.6 %)
    o = np.argsort(V); c = np.cumsum(ad[o]) / ad.sum(); C = 87 / V[o][np.searchsorted(c, 1 - 0.742)]; p, a = shares(C * V); print('h', h, 'C %.4g' % C, 'people', {k: round(v, 1) for k, v in p.items()}, 'area', {k: round(v, 1) for k, v in a.items()})
    m = abs(p[688] - 41.6)
    if best is None or m < best[0]: best = (m, h, C)
_, h, C = best; ker = np.where(d2 <= 195**2, (d2 + h * h)**-1.25, 0); V = C * fftconvolve(G, ker, 'same')
print('atlas: people', target_pop, 'area', target_area, '| chosen h', h)
np.savez(sys.argv[2], V=V.astype('f4'), G=G.astype('f4'))
for n, la, lo in (('Berlin', 52.52, 13.40), ('Westhavelland dark sky park', 52.69, 12.31), ('Rhoen dark sky reserve', 50.50, 9.95), ('Eifel national park', 50.60, 6.45), ('Winklmoosalm', 47.66, 12.57), ('Pellworm', 54.52, 8.64), ('Spiekeroog', 53.77, 7.70), ('Dortmund', 51.51, 7.47), ('Potsdam', 52.40, 13.06), ('Warsaw-side check Szczecin', 53.43, 14.55), ('Vienna', 48.2, 16.37), ('Milan', 45.46, 9.19)):
    X, Y = plane(la, lo); v = V[int(Y + 700), int(X + 700)]; print(f'{n}: {v:.0f} microcd/m2 artificial = {22 - 2.5 * np.log10(1 + v / 174):.2f} mag/arcsec2')

# For the page: one byte per 0.02 x 0.0125 degrees of Germany: 0 = not Germany, else 1 + 25 * log2(1 + artificial / natural), natural 174.
import zlib, os
W, N, w, n = 5.8, 55.1, 470, 640; row, col = ((N - z['lat'][de]) / 0.0125).astype(int), ((z['lon'][de] - W) / 0.02).astype(int)
B = np.zeros((n, w)); np.maximum.at(B, (row, col), V[at]); inside = np.zeros((n, w), bool); inside[row, col] = True
byte = np.where(inside, np.clip(np.round(1 + 25 * np.log2(1 + B / 174)), 1, 255), 0).astype('u1'); open(os.path.dirname(sys.argv[2]) + '/sky.bin', 'wb').write(zlib.compress(byte.tobytes(), 9)); print('sky.bin', os.path.getsize(os.path.dirname(sys.argv[2]) + '/sky.bin'), 'bytes; Germany fills', inside.sum(), 'cells')
