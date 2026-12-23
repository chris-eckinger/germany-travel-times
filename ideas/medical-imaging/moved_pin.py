"""python3 moved_pin.py W: the pictures of moved_pin.c for W/moved.1 (from the place) and W/moved.0 (to it): how near does the old search with new ends come? "Overall", weighted by residents (idea 5ze)."""
from common import *
import os; res = np.maximum(np.fromfile(S + '/in/population.bin', '<i4', offset=104), 0)[::81].astype(float); w = WEIGHTS['overall']; share = lambda m, r: 100 * (m * r).sum() / r.sum()
for d, name in ((1, 'from the place'), (0, 'to the place')):
    if not os.path.exists(f'{S}/moved.{d}'): continue
    x = np.fromfile(f'{S}/moved.{d}', '<u2'); x = x[:len(x) // (4 * 3 * 19989 * 24) * (4 * 3 * 19989 * 24)].reshape(-1, 4, 3, 19989, 24) @ w; r = np.broadcast_to(res, x.shape[:1] + (19989,)); print(name, len(x), 'places')
    for k, km in enumerate((.3, 1, 3, 10)):
        t, old, new = x[:, k, 0], x[:, k, 1], x[:, k, 2]
        print(f'{km:4} km', *(f'| {n}: same colour {share(step(v) == step(t), r):.1f}%, one step at most {share(abs(step(v) - step(t)) < 2, r):.1f}%, within 2 min {share(abs(v - t) <= 2, r):.1f}%, mean {(abs(v - t) * r).sum() / r.sum():.1f} min, quicker by over 1 min {share(v < t - 1, r):.1f}%, worst place {min(share(step(a) == step(b), res) for a, b in zip(v, t)):.0f}%' for n, v in (('old picture', old), ('new ends', new))))
