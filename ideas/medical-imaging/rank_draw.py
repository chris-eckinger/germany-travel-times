"""python3 rank_draw.py W FOLDER: draws the tiles to be judged (120 by residents, 40 among all inhabited) and two lists of 1,024 destinations by residents: plain chance, and in golden order along a path through the country, so that every beginning of the list is a balanced sample."""
import sys; S = sys.argv[1]
from common import *
F = sys.argv[2]; T = tiles(); w = np.fromfile(S + '/in/population.bin', '<i4', offset=104).astype(float); rng = np.random.default_rng(5); q = w / w.sum(); live = np.flatnonzero(w)
judged = np.r_[rng.choice(len(w), 120, replace=False, p=q), rng.choice(live, 40, replace=False)]; np.savetxt(F + '/judged', judged, '%d')
g = ((T - T.min(0)) / np.ptp(T, axis=0).max() * 65535).astype('u8'); x, y = g.T.copy(); d = np.zeros(len(T), 'u8'); s = np.uint64(32768)                                   # Hilbert curve: neighbours on the path are neighbours in the country
one = np.uint64(1)
while s > 0:
    rx, ry = ((x & s) > 0).astype('u8'), ((y & s) > 0).astype('u8'); d += s * s * ((np.uint64(3) * rx) ^ ry); flip = ry == 0; back = flip & (rx == 1); x[back] = 65535 - x[back]; y[back] = 65535 - y[back]; x[flip], y[flip] = y[flip], x[flip].copy(); s >>= one
o = np.argsort(d); along = np.cumsum(w[o]) / w.sum(); u = (rng.random() + np.arange(1024) * (np.sqrt(5) - 1) / 2) % 1; np.savetxt(F + '/golden', o[np.searchsorted(along, u)], '%d'); np.savetxt(F + '/chance', rng.choice(len(w), 1024, p=q), '%d')
