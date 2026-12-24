"""python3 quicker_next_door.py W: how often is it clearly quicker a short way off, and does the map show it anyway? Idea from guided ultrasound (the device says which way to move the probe).
Reads every/from.0 (idea 5s): the average "Overall" from places in Germany to EVERY tile, Monday-Thursday, tenths of a minute."""
from common import *
from scipy.spatial import cKDTree
A = np.asarray(tiles()); tree = cKDTree(A); rng = np.random.default_rng(1); T = np.memmap(S + '/every/from.0', '<u2', 'r').reshape(-1, len(A)); print('places', len(T), 'tiles', len(A), 'to the next tile, km %.2f' % np.median(tree.query(A[:3000], 2)[0][:, 1]))
some = rng.choice(len(A), 40000, replace=False)
for km in (.6, 1.1, 2.1):
    near = tree.query_ball_point(A[some], km); size = np.array(list(map(len, near))); flat = np.concatenate(near).astype(int); start = np.r_[0, np.cumsum(size)[:-1]]; r = []
    for t in T:
        t = np.asarray(t, 'f4') / 10; here, best = t[some], np.minimum.reduceat(t[flat], start); ok = here < 180; gain = here - best; big = ok & (gain >= 10) & (gain >= .15 * here)
        r.append((100 * big.sum() / ok.sum(), 100 * (step(best) < step(here))[big].mean(), np.median(gain[ok]), np.quantile(gain[ok], .9), 100 * (gain[ok] >= 15).mean()))
    print(f'within {km} km (about {np.median(size):.0f} tiles): at least 10 minutes and 15%% quicker somewhere: %.0f%% of the tiles up to 3 hours; of these the quicker one has another colour: %.0f%% | gain middle %.0f, every tenth %.0f min; 15 min or more: %.0f%%' % tuple(np.mean(r, 0)))
