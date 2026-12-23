"""python3 where_time_goes_picture.py W STATIONS TILES GOAL_TILE POINTS NAME PICTURE.png: six homes with about three hours to one goal; above each the way in tenths, below the same tenths by time."""
import sys; from where_time_goes import *
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
C = []
for q, hour, t, p, who in trips(sys.argv[5], int(sys.argv[4])):
    if hour or not 172 <= t[-1] <= 188: continue
    d = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]; x = d + np.arange(len(d)) * 1e-9; cut = np.interp(np.linspace(0, d[-1], 11), x, t); cut[0], cut[-1] = 0, t[-1]
    if d[-1] > 120: C.append((cut[1] / t[-1], d[-1], cut, name(who[1])))
C.sort(key=lambda c: -c[0]); pick = [C[round(k)] for k in np.linspace(0, len(C) - 1, 6)]; print(len(C), 'homes')
f, a = plt.subplots(figsize=(10.5, 6.2), layout='constrained'); col = plt.cm.viridis(np.linspace(.05, .92, 10))
for n, (share, D, cut, stop) in enumerate(pick):
    y = -n * 1.0; T_ = cut[-1]; s = 100 / T_
    for k in range(10):
        a.fill([k * 10, k * 10 + 10, cut[k + 1] * s, cut[k] * s], [y, y, y - .28, y - .28], color=col[k], alpha=.3, lw=0); a.barh(y + .06, 10, left=k * 10, height=.12, color=col[k], ec='white', lw=.8); a.barh(y - .37, (cut[k + 1] - cut[k]) * s, left=cut[k] * s, height=.18, color=col[k], ec='white', lw=.8)
        if (cut[k + 1] - cut[k]) * s > 5: a.text((cut[k] + cut[k + 1]) / 2 * s, y - .37, f'{cut[k + 1] - cut[k]:.0f}', ha='center', va='center', fontsize=9, color='white' if k < 7 else 'black')
    a.text(-1.5, y - .13, f'from {stop}\n{D:.0f} km, {int(T_ // 60)} h {T_ % 60:02.0f}', ha='right', va='center', fontsize=9.5)
a.set(xlim=(-1, 101), ylim=(-5.6, .45), yticks=[], xticks=[]); f.suptitle(f'About three hours to {sys.argv[6]}, there by noon. Above: the way in tenths. Below: the minutes each tenth takes', fontsize=12); a.spines[:].set_visible(False)
f.savefig(sys.argv[7], dpi=130)
