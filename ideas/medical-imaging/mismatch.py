"""python3 mismatch.py FILE PLACES: the "mismatch" of stroke imaging: tiles that are slow in the usual hour but quick in the best one.
FILE: hours per tile from sample.c (u16 [place][tile][24]). Day = 6 to 20. usual = mean of these hours, best = the hour with the smallest value (still the mean of its 12 moments)."""
import sys, numpy as np
B = np.array([15, 30, 40, 50, 60, 90, 120, 180, 240, 300, 360, 480, 720, 1080, 1439.99]); step = lambda v: np.searchsorted(B, v, 'left')
F = np.fromfile(sys.argv[1], '<u2').reshape(int(sys.argv[2]), -1, 24)[:, :, 6:20].astype('f4')
for p, f in enumerate(F):
    f = f[(f < 1440).all(1)]; usual, best = f.mean(1), f.min(1); gain = usual - best; s = step(usual) - step(best); two = np.sort(f, 1)[:, :2].mean(1)
    # is the gain only the length of the trip in another dress? rank correlation, and the spread among trips of alike length
    r = lambda v: np.argsort(np.argsort(v)); alike = (usual > 180) & (usual < 240)
    print(f'place {p}: {len(f)} tiles; best hour quicker by: middle {np.median(gain):.0f} min, 1 in 10 more than {np.quantile(gain, .9):.0f}; share of the usual time {np.median(gain / usual):.0%}; one colour step or more {(s > 0).mean():.0%}, two or more {(s > 1).mean():.0%}; '
          f'rank correlation with the length {np.corrcoef(r(usual), r(gain))[0, 1]:.2f}; usual 3 to 4 h: gain from {np.quantile(gain[alike], .1):.0f} to {np.quantile(gain[alike], .9):.0f} min; best two hours together: {np.median(usual - two):.0f} min')
