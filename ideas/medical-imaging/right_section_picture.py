"""python3 right_section_picture.py W FILE TILE OUT: the phone's view after adding a place, at zoom 9 (now) and 10. FILE from appointment.c, every tile, MINUTES 0; the mean over a few hours, so not the page's exact values."""
import sys; from common import *; import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
A = np.asarray(tiles()); r = np.fromfile(sys.argv[2], '<u2').reshape(-1, len(A), 2).astype('f4'); r[r == 65535] = np.nan; t = np.nanmean(np.nanmean(r, 0), 1); p = int(sys.argv[3])
E = [0, 15, 30, 40, 50, 60, 90, 120, 180, 240, 300, 360, 480, 720, 1080, 1e9]
ramp = lambda a, b, n: [tuple((1 - f) * int(a[i:i + 2], 16) / 255 + f * int(b[i:i + 2], 16) / 255 for i in (1, 3, 5)) for f in np.linspace(0, 1, n)]
C = np.array(ramp('#a5e68c', '#1f7a2c', 2) + ramp('#9ccdf7', '#0a2f6e', 3) + ramp('#ffe58f', '#d47800', 2) + ramp('#ffbdb3', '#42000b', 4) + ramp('#dcc6f7', '#2c0a58', 4)); fig, ax = plt.subplots(1, 2, figsize=(8.2, 6.4), dpi=130)
for a, z in zip(ax, (9, 10)):
    km = 40075 * np.cos(np.radians(51)) / 512 / 2 ** z; d = A - A[p]; m = (abs(d[:, 1]) < 200 * km) & (abs(d[:, 0]) < 285 * km); big = np.isfinite(t[m])
    a.scatter(d[m][big, 1], d[m][big, 0], s=(.36 / km) ** 2 * .55 * 1.6, c=C[np.searchsorted(E, t[m][big], 'right') - 1], marker='h', lw=0); a.plot(0, 0, 'o', mfc='none', mec='black', ms=9, mew=1.8)
    a.set_xlim(-195 * km, 195 * km); a.set_ylim(-280 * km, 280 * km); a.set_aspect('equal'); a.set_xticks([]); a.set_yticks([]); a.set_title(('Now: zoom 9' if z == 9 else 'One step closer: zoom 10') + ', %.0f km across' % (390 * km), fontsize=10)
fig.savefig(sys.argv[4], bbox_inches='tight')
