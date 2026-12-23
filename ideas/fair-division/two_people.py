# Two people: what does it cost to share the trip in a chosen way?   python3 two_people.py <numbers of prepare.py>
import numpy as np, sys, itertools; P = sys.argv[1]
T = np.fromfile(P + '/times.f32', np.float32).reshape(23, -1)[:18]; la, lo = np.load(P + '/lat.npy'), np.load(P + '/lon.npy'); names = open(P + '/order').read().split()[:18]; home = T.argmin(1); pop = np.fromfile(P + '/residents.u32', np.uint32)
city = np.array([(la[h], lo[h]) for h in home])
shares = (0, .1, .2, .3, .4, .5); rows = []; reach = []
for i, j in itertools.permutations(range(18), 2):
    a, b = T[i], T[j]; total = a + b; low = total.min(); s = a / np.maximum(total, 1); way = min(a[home[j]], b[home[i]])
    rows.append([way] + [total[np.abs(s - q) <= .03].min(initial=np.inf) - low for q in shares])
x = np.array(rows)
print('minutes more for both together than the lowest sum, when the first travels this share of the time (within 3 points)')
for lab, m in (('all', x[:, 0] > 0), ('trip under 3 h', x[:, 0] < 180), ('3 to 5 h', (x[:, 0] >= 180) & (x[:, 0] < 300)), ('over 5 h', x[:, 0] >= 300)):
    print(f'  {lab:15s} {m.sum():3d} pairs: ' + ', '.join(f'{int(100*q)}%: {np.median(x[m, k + 1]):.0f} (worst tenth from {np.sort(x[m, k + 1])[int(.9 * m.sum())]:.0f})' for k, q in enumerate(shares)))
print('weights cannot do it: the best WEIGHTED sum, weights from 5:95 to 95:5, and the share the first then travels')
hit = []
for i, j in itertools.combinations(range(18), 2):
    for w in np.arange(.05, .96, .05): k = (w * T[i] + (1 - w) * T[j]).argmin(); hit.append((T[i, k] / (T[i, k] + T[j, k]), w))
h = np.array(hit); print('  nobody near the middle: share under 10%% or over 90%% in %.0f%% of cases, between 30%% and 70%% in %.0f%%' % (100 * np.mean((h[:, 0] < .1) | (h[:, 0] > .9)), 100 * np.mean((h[:, 0] > .3) & (h[:, 0] < .7))))
for A, B in (('Hamburg', 'Muenchen'), ('Berlin', 'Koeln'), ('Berlin', 'Stuttgart')):
    a, b = T[names.index(A)], T[names.index(B)]; total = a + b; s = a / np.maximum(total, 1); print(A, B, 'lowest sum %.0f' % total.min())
    for q in (0, .2, .3, .4, .5, .6, .7, .8, 1):
        m = np.flatnonzero(np.abs(s - q) <= .03)
        if not len(m): print("   %d%%: no such place" % round(100 * q)); continue
        k = m[total[m].argmin()]; print(f'   {int(round(100*q)):3d}%: {a[k]:.0f} + {b[k]:.0f} min, sum +{total[k]-total.min():.0f}, at {la[k]:.3f} {lo[k]:.3f}')
print('what the views of the page give two people with equal weights (Short and fair = average x (1 + Gini) = 3/4 of the longer trip + 1/4 of the shorter)')
r = []
for i, j in itertools.combinations(range(18), 2):
    a, b = T[i], T[j]; hi, lw = np.maximum(a, b), np.minimum(a, b); row = []
    for v in (a + b, .75 * hi + .25 * lw, hi): k = v.argmin(); row += [lw[k] / (a[k] + b[k]), a[k] + b[k] - (a + b).min(), hi[k]]
    r.append(row)
r = np.array(r)
for n, lab in enumerate(('average', 'short and fair', 'longest trip')): q = r[:, 3 * n:3 * n + 3]; print(f'  {lab:15s} the shorter trip has at least 40% of the time in {100*np.mean(q[:,0]>=.4):.0f}%, at least 30% in {100*np.mean(q[:,0]>=.3):.0f}%, under 10% in {100*np.mean(q[:,0]<.1):.0f}% | both together +{np.median(q[:,1]):.0f} min, longer trip {np.median(q[:,2]):.0f} min')
