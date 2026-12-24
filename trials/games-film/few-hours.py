# Fewer hours: the mean of 6 to 22 from a few exact hours of the new place, plus what the old places say about the rest.
#     python3 few-hours.py HOURS NEW,NEW,...      HOURS: from hours.c, 10 places; every 7th tile
import sys
import numpy as np
BORDERS = np.array([15, 30, 40, 50, 60, 90, 120, 180, 240, 300, 360, 480, 720, 1080]); colour = lambda v: np.digitize(v, BORDERS)
H = np.array(np.memmap(sys.argv[1], np.uint16).reshape(-1, 1619098, 24)[:, ::7], np.float32); M = H[:, :, 6:22].mean(2)
for hours in ((12,), (8, 17), (7, 11, 15, 19), (6, 8, 10, 12, 14, 16, 18, 20), (9, 10, 11, 12), (6, 7, 20, 21)):
    F = H[:, :, list(hours)].mean(2); rows = []
    for new in map(int, sys.argv[2].split(',')):
        old = [p for p in range(len(H)) if p != new][:8]; ok = M[new] < 600
        for e in (F[new], F[new] + np.median(M[old] - F[old], 0), F[new] + (M[old[0]] - F[old[0]])):
            d = np.abs(e - M[new])[ok]; rows.append((100 * (colour(e) == colour(M[new]))[ok].mean(), np.percentile(d, 90), np.percentile(d, 99)))
    r = np.array(rows).reshape(-1, 3, 3).mean(0); print('hours %-24s ' % ','.join(map(str, hours)) + '   '.join('%s %.1f%% right, 9 of 10 below %.0f, 99 of 100 below %.0f min' % (k, *v) for k, v in zip(('alone', 'with 8 old', 'with 1 old'), r)), flush=True)
