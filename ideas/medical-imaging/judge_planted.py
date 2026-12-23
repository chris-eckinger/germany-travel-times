# After plant_errors.py: how many planted spots do the two ways of reading find, and how many ordinary spots do they flag?
import sys, numpy as np, struct
S = sys.argv[1] + '/in'; b = open(S + '/tiles.bin', 'rb').read(); o = {}
for e in range(struct.unpack_from('<I', b, 12)[0]):
    at = 64 + 40 * e; nm = b[at:at + 24].rstrip(b'\0').decode(); c, off = struct.unpack_from('<II', b, at + 28)
    if 'e7' in nm: o[nm] = np.frombuffer(b, '<i4', c, off) / 1e7
la, lo = o['latitude_e7'], o['longitude_e7']; f = lambda x, d: np.fromfile(f'{S}{x}/out/d{d}', '<u2').reshape(4, -1, 24).mean(2)
sp = np.load(S + '_planted/spots.npy'); xl, xo = la[::20], lo[::20]; around = lambda y, x: np.where(((xl - y) * 111) ** 2 + ((xo - x) * 70) ** 2 < 9)[0]
near = [g for s in sp if len(g := around(la[s], lo[s]))]; ordinary = [g for i in np.random.default_rng(1).integers(len(xl), size=1500) if len(g := around(xl[i], xo[i])) > 1]
A = {x: np.median(f(x, 1) - f(x, 0), 0) for x in ('', '_planted')}; V = {x: np.median(f(x, 1), 0) for x in A}
for lim in (15, 30, 45, 60, 90):
    hit = lambda v, g: np.mean(np.abs(v[g]) > lim) > .3
    print(f'limit {lim} min: there against back finds', sum(hit(A['_planted'], g) for g in near), 'of', len(near), f'(before planting {sum(hit(A[""], g) for g in near)}), flags {100 * np.mean([hit(A[""], g) for g in ordinary]):.1f}% of ordinary spots | against the earlier picture', sum(hit(V['_planted'] - V[''], g) for g in near))
