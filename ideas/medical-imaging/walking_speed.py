# How much does the map change when people walk at another speed? sample.c with a walk factor, against the normal one (32 places, from, Monday-Thursday)
from common import *
a = np.fromfile(S + '/out/wf.0', '<u2').reshape(-1, 19989, 24) @ WEIGHTS['overall']
for name, speed in (('w102', 4.7), ('w105', 4.6), ('w114', 4.2)):
    b = np.fromfile(f'{S}/out/{name}', '<u2').reshape(-1, 19989, 24) @ WEIGHTS['overall']; same = step(a) == step(b)
    print(f'{speed} km/h: one place {100 * same.mean():.1f}% same colour (worst {100 * same.mean(1).min():.1f}), list of 17: {100 * (step(a[:17].mean(0)) == step(b[:17].mean(0))).mean():.1f}%, middle shift {np.median(b - a):.1f} min')
