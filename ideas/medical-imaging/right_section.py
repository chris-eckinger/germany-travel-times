"""python3 right_section.py W: how much does the map say at each zoom around one place? (idea 5zi) 96 places, every 81st tile, both directions, usual average.
over 80% one range: share of the places whose view is that much in one of the five colour ranges. The page opens at zoom 7.5 on a phone and 8.6 on a laptop."""
import warnings; warnings.filterwarnings('ignore')
from common import *
A = np.asarray(tiles()); T = A[::81]; w = WEIGHTS['overall']; both = (field('wt') @ w + field('wf') @ w) / 2; ranges = np.searchsorted([30, 60, 120, 360], both, 'left'); off = T[None] - A[P][:, None]
res = np.maximum(np.fromfile(S + '/in/population.bin', '<i4', offset=104), 0); small = np.array([res[np.hypot(*(A - A[p]).T) < 5].sum() for p in P]) < 50000; print('places with fewer than 50,000 residents within 5 km:', small.sum(), 'others', (~small).sum())
r = [np.quantile(np.hypot(*o.T)[t <= 90], .9) for o, t in zip(off, both) if (t <= 90).sum() >= 4]; print('radius in km that holds 90% of the tiles within 90 minutes, places 5/50/95%:', np.quantile(r, [.05, .5, .95]).round(), 'of', len(r), 'places')
for name, wide, high, zooms in (('phone', 390, 560, (7.5, 8, 8.5, 9, 9.5, 10)), ('laptop', 1000, 760, (8.63, 9, 9.5, 10))):
    for z in zooms:
        km = 40075 * np.cos(np.radians(51)) / 512 / 2 ** z; k = np.array([np.bincount(ranges[i][(abs(off[i, :, 1]) < wide / 2 * km) & (abs(off[i, :, 0]) < high / 2 * km)], minlength=5) for i in range(len(P))]); n = k.sum(1); k = k / n[:, None]; top = k.max(1) > .8
        print(name, 'zoom', z, '%.0f km wide' % (wide * km), '| over 80%% one range: %.0f%% (small places %.0f%%, others %.0f%%)' % (100 * top.mean(), 100 * top[small].mean(), 100 * top[~small].mean()), '| within an hour, share of the view, middle: %.0f%%' % (100 * np.median(k[:, 0] + k[:, 1])), '| sampled tiles in view', int(np.median(n)))
