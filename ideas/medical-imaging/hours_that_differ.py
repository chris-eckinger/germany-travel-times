"""python3 hours_that_differ.py W: like condensing the film of a capsule endoscopy: which few hours of the day show really different maps? 96 places, every 81st tile, times from the place, Monday-Thursday. Every hour is shown by the most similar of the chosen hours; counted: tiles in another colour."""
from common import *
from itertools import combinations
V = field('wf')[::3]; C = step(V.astype('f4')); d = np.array([[np.mean(C[..., a] != C[..., b]) for a in range(24)] for b in range(24)])
print('tiles in another colour than the hour before:', ' '.join(f'{h}:{d[h, h - 1]:.0%}' for h in range(24)))
for k in range(1, 6):
    best = min(combinations(range(24), k), key=lambda c: d[:, c].min(1).mean()); near = np.array(best)[d[:, best].argmin(1)]
    print(k, 'hours:', best, f'{d[:, best].min(1).mean():.0%} other colour on average, worst hour {d[:, best].min(1).max():.0%};', ' '.join(f'{h}>{n}' for h, n in enumerate(near)))
