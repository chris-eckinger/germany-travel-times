"""python3 small_spots.py W: does a quicker calculation lose the small spots, although it is right on average? Question from eye tests (note: 6, "Few hours").
A small spot: a tile at least 25% and 10 minutes quicker (or slower) than the middle of its 8 nearest sample tiles. Few hours stand for all 14; the colour borders of the page decide what is right."""
import warnings; warnings.filterwarnings('ignore')
from common import *
from scipy.spatial import cKDTree
E = np.array([15, 30, 40, 50, 60, 90, 120, 180, 240, 300, 360, 480, 720, 1080]); T = np.asarray(tiles()); T = T if len(T) < 30000 else T[::81]; near = cKDTree(T).query(T, 9)[1][:, 1:]
w = WEIGHTS['overall']; D = np.concatenate([field('wt'), field('wf')]).astype('f4'); full = D @ w; middle = np.median(full[:, near], 2); seen = full < 360
quick, slow = seen & (full < .75 * middle) & (middle - full >= 10), seen & (full > middle / .75) & (full - middle >= 10); calm = seen & (abs(full - middle) < .1 * middle)
print('share of tiles: quick spots %.1f%%, slow spots %.1f%%, like their surroundings %.0f%%' % tuple(100 * x.sum() / seen.sum() for x in (quick, slow, calm)))
for hours in ((8,), (8, 17), (8, 12, 17), (7, 9, 12, 16, 18)):
    v = np.array([w[h] for h in hours], 'f4'); est = D[:, :, list(hours)] @ (v / v.sum()); e_mid = np.median(est[:, near], 2); right = np.searchsorted(E, est, 'right') == np.searchsorted(E, full, 'right')
    kept_q, kept_s = (est < .85 * e_mid)[quick].mean(), (est > e_mid / .85)[slow].mean(); false = ((est < .75 * e_mid) & (e_mid - est >= 10))[calm].mean()
    print(hours, 'right colour: all %.0f%%, quick spots %.0f%%, slow spots %.0f%%, calm %.0f%% | still seen as a spot: quick %.0f%%, slow %.0f%% | quick spots that are none: %.2f%% of the calm tiles' % (*(100 * right[m].mean() for m in (seen, quick, slow, calm)), 100 * kept_q, 100 * kept_s, 100 * false))
