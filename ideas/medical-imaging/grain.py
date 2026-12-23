"""python3 grain.py W OUT_PICTURE: the grain of the country (idea 5zh). From about 3,000 tiles: is one direction quicker than the one across it, as water in the brain moves more easily along the nerves?
Reads what appointment.c wrote (MINUTES 0, hours 9, 13, 17, every 243rd tile): there and back averaged. Trips of 15 to 80 km straight."""
import warnings; warnings.filterwarnings('ignore')
import sys; from common import *
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt; from matplotlib.collections import LineCollection; from scipy.spatial import cKDTree
A = np.asarray(tiles()); B = A[::243]; O, M = [], []
for i in range(4):
    p = np.loadtxt(f'{S}/grain/p.{i}', dtype=int); r = np.fromfile(f'{S}/grain/o.{i}', '<u2').reshape(len(p), 3, len(B), 2).astype('f4'); r[r == 65535] = np.nan; O.append(p); M.append(r.mean(3).mean(1))
O = np.concatenate(O); M = np.concatenate(M); order = np.argsort(O); O, M = A[O[order]], M[order]
d = B[None] - O[:, None]; if_y = d[..., 0]; x = d[..., 1]; far = np.hypot(if_y, x); ok = (far >= 15) & (far <= 80) & np.isfinite(M); th = np.arctan2(if_y, x); print('starts', len(O), 'trips', ok.sum())
L = np.where(ok, np.log(M), np.nan); ld = np.log(far); k = np.polyfit(ld[ok], L[ok], 2); R = L - np.polyval(k, ld)
for _ in range(12): R -= np.nanmean(R, 1, keepdims=True); R -= np.nanmean(R, 0, keepdims=True)             # each start and each goal may be well or badly served as a whole
print('spread left of the logarithm of the time', np.nanstd(R).round(3))
def fit(pick):
    out = np.full((len(O), 2), np.nan)
    for i in range(len(O)):
        m = pick[i] & np.isfinite(R[i])
        if m.sum() < 60: continue
        t = th[i, m]; X = np.c_[np.ones(m.sum()), np.cos(t), np.sin(t), np.cos(2 * t), np.sin(2 * t)]; out[i] = -np.linalg.lstsq(X, R[i, m], rcond=None)[0][3:]   # leaning to one side (cos t, sin t) is not the grain
    return out
rng = np.random.default_rng(1); half = rng.random(len(B)) < .5; one, two, V = fit(ok & half), fit(ok & ~half), fit(ok); g = np.isfinite(one[:, 0] + two[:, 0] + V[:, 0])
def angle(a, b): c = (a * b).sum(1) / np.hypot(*a.T) / np.hypot(*b.T); return np.degrees(np.arccos(np.clip(c, -1, 1))) / 2
gain = lambda v: 100 * (np.exp(2 * np.hypot(*v.T)) - 1); print('starts with enough goals', g.sum(), '| across takes longer than along, %:', np.quantile(gain(V[g]), [.1, .25, .5, .75, .9]).round())
print('direction from one half of the goals against the other half, degrees (45 = chance):', np.quantile(angle(one[g], two[g]), [.25, .5, .75]).round()); st = g & (gain(V) >= 20); print('the same for starts with at least 20%:', st.sum(), np.quantile(angle(one[st], two[st]), [.25, .5, .75]).round())
n = cKDTree(O[g]).query(O[g], 2)[1][:, 1]; print('against the nearest other start:', np.quantile(angle(V[g], V[g][n]), [.25, .5, .75]).round())
U = np.full_like(V, np.nan); tr = cKDTree(O[g]); U[g] = [V[g][tr.query_ball_point(p, 20)].mean(0) for p in O[g]]; np.savez(S + '/grain/v.npz', O=O, V=V, U=U)
from matplotlib.colors import LinearSegmentedColormap
edge = cKDTree(A[::27]).query_ball_point(O[g], 25, return_length=True); inner = edge > .93 * np.quantile(edge, .9)      # tiles within 25 km: fewer near the border and the sea
s = gain(U[g]); print('smoothed over 20 km, across longer than along, %%: inland %.0f, near border or sea %.0f (middle); inland against its nearest start %.0f degrees' % (np.median(s[inner]), np.median(s[~inner]), np.median(angle(V[g], V[g][n])[inner])))
a = np.arctan2(U[g, 1], U[g, 0]) / 2; q = O[g]; ln = np.clip(s / 30, .12, 1) * 9; dx, dy = np.cos(a) * ln, np.sin(a) * ln; fig, ax = plt.subplots(figsize=(7.4, 9.6), dpi=130)
ax.scatter(A[::27, 1], A[::27, 0], s=5, c='#eceae4', lw=0); cm = LinearSegmentedColormap.from_list('', ['#b9c6d6', '#2f6fae', '#0a2f6e'])
ax.add_collection(LineCollection(np.stack([np.c_[q[:, 1] - dx, q[:, 0] - dy], np.c_[q[:, 1] + dx, q[:, 0] + dy]], 1), colors=cm(np.clip(s / 35, 0, 1)), linewidths=.7 + np.clip(s / 18, 0, 2)))
for name, la, lo in (('Hamburg', 53.55, 10.0), ('Berlin', 52.52, 13.38), ('Köln', 50.94, 6.96), ('Frankfurt', 50.11, 8.66), ('München', 48.14, 11.56), ('Stuttgart', 48.78, 9.18), ('Göttingen', 51.54, 9.93), ('Leipzig', 51.34, 12.38), ('Freiburg', 48.0, 7.85), ('Rostock', 54.09, 12.13), ('Nürnberg', 49.45, 11.08), ('Dresden', 51.05, 13.74), ('Dortmund', 51.51, 7.47), ('Bremen', 53.08, 8.8)):
    y, x_ = la * 110.6, lo * 111.3 * np.cos(np.radians(51)); ax.plot(x_, y, 'o', c='#b3261e', ms=4); ax.annotate(name, (x_, y), (4, 3), textcoords='offset points', fontsize=8.5, color='#222', bbox=dict(fc='white', ec='none', alpha=.75, pad=.6))
ax.set_aspect('equal'); ax.axis('off'); ax.set_title('Which way is it quick? Dashes point along the quicker direction,\nthe longer and darker, the more it differs from the direction across', fontsize=10, loc='left'); fig.savefig(sys.argv[2], bbox_inches='tight')
