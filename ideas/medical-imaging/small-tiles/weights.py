"""python3 weights.py FILE PLACES: a list keeps one mean per place and tile, and one common day shape. What does a changed weight cost?
value(new weights, hours) = sum of new weights x means + (hours of the old list - its mean). Exact for "Overall", an estimate for other hours.
In brackets: the share when the old picture is left as it is."""
import sys, numpy as np
B = np.array([15, 30, 40, 50, 60, 90, 120, 180, 240, 300, 360, 480, 720, 1080, 1439.99]); step = lambda v: np.searchsorted(B, v, 'left')
F = np.fromfile(sys.argv[1], '<u2').reshape(int(sys.argv[2]), -1, 24); F = F[:, (F < 1440).all((0, 2))].astype('f4'); n = len(F)
part = lambda hours: np.isin(np.arange(24), hours) / len(hours)
M, D, E, N = part([6, 7, 8, 9]), part(range(10, 16)), part(range(16, 20)), part([20, 21, 22, 23, 0, 1, 2, 3, 4, 5]); O = .4 * M + .2 * D + .4 * E
old = np.ones(n) / n; mean = F @ O.astype('f4'); shape = np.tensordot(old, F, 1); shape -= (shape @ O)[:, None]
print(f'{n} places, {F.shape[1]} tiles'); changes = {'one place counts double': [1], 'one place counts five times': [4], 'one place removed': [-1]}
for name, (more,) in changes.items():
    row = []
    for view, share in (('Overall', O), ('6-9', M), ('10-15', D), ('16-19', E), ('night', N), ('7', part([7]))):
        other = untouched = two = count = 0; most = 0
        for p in range(n):
            w = np.ones(n); w[p] += more; w /= w.sum(); truth = np.tensordot(w, F @ share.astype('f4'), 1); got = w @ mean + shape @ share; before = np.tensordot(old, F @ share.astype('f4'), 1)
            d = abs(step(got) - step(truth)); other += (d > 0).sum(); two += (d > 1).sum(); most = max(most, d.max()); untouched += (step(before) != step(truth)).sum(); count += len(truth)
        row.append(f'{view} {100 * other / count:.1f}% ({100 * untouched / count:.1f}%), largest {most}')
    print(' ', name + ': other colour (old picture left as it is):', '; '.join(row))
