# which_limit_example.py FOLDER : three real cities, one limit loosened at a time (sample: every 81st tile)
import numpy as np, struct, sys
S = sys.argv[1]; D = np.zeros(24); D[6:22] = 1 / 16; T = np.fromfile(S + '/out/ref0e', '<u2').reshape(-1, 19989, 24).astype('f4') @ D
b = open(S + '/in/tiles.bin', 'rb').read(); o = {}
for e in range(struct.unpack_from('<I', b, 12)[0]):
    a = 64 + 40 * e; nm = b[a:a+24].rstrip(b'\0').decode(); c, f = struct.unpack_from('<II', b, a + 28)
    if 'e7' in nm: o[nm] = np.frombuffer(b, '<i4', c, f)[::81] / 1e7
la, lo = o['latitude_e7'], o['longitude_e7']; own = T.argmin(1); C = dict(Hamburg=(53.55, 10), Koeln=(50.94, 6.96), Muenchen=(48.14, 11.58), Berlin=(52.52, 13.40), Frankfurt=(50.11, 8.68), Leipzig=(51.34, 12.37), Stuttgart=(48.78, 9.18), Bremen=(53.08, 8.8))
P = {}
for n, (y, x) in C.items():
    d = np.hypot((la[own] - y) * 111, (lo[own] - x) * 70); i = d.argmin(); P[n] = i; print(n, 'nearest place', round(d[i], 1), 'km')
for names, L in ((('Hamburg', 'Koeln', 'Muenchen'), (180, 240, 240)), (('Hamburg', 'Koeln', 'Muenchen'), (180, 300, 300)), (('Berlin', 'Koeln', 'Stuttgart'), (180, 240, 240)), (('Berlin', 'Frankfurt', 'Hamburg'), (180, 180, 180)), (('Berlin', 'Koeln', 'Muenchen'), (240, 240, 240))):
    X = T[[P[n] for n in names]]; L = np.array(L, float); ok = X <= L[:, None]; k = len(L); out = []
    for i in range(k):
        rest = np.delete(ok, i, 0).all(0); m = (X[i][rest] - L[i]).min() if rest.any() else np.inf; j = np.flatnonzero(rest)[X[i][rest].argmin()] if rest.any() else -1
        out.append(f'{names[i]} {m:+.0f} min; +30 min: {(rest & (X[i] <= L[i] + 30)).sum()}, no limit: {rest.sum()} tiles; best at {la[j]:.2f},{lo[j]:.2f}')
    print(dict(zip(names, L / 60)), 'now', ok.all(0).sum(), '|', ' | '.join(out))
