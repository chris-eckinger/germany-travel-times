"""python3 stop_on_the_way.py W HOURS: where can one stop on the way from A to B, and what does the stop cost (idea 5zc)? Two maps added: from A to every tile, and from every tile to B, minus the direct trip at the same hour. Monday to Thursday, 47 cities, every 81st tile of Germany. HOURS: from each city to each, by hour of departure (sample.c with stride 0). Leaves at 8, 9 and 10 h (average), stays 3 hours, goes on."""
from common import *
own = np.sort(np.unique(P[:49], return_index=True)[1]); start = P[:49][own]; T = tiles(); at = np.arange(len(T))[::81]
H = np.fromfile(sys.argv[2], '<u2').reshape(47, 47, 24).astype('f4'); X, C = T[at], T[start]; LEAVE, STAY = (8, 9, 10), 180
res = np.maximum(np.fromfile(S + '/in/population.bin', '<i4', offset=104), 0).astype(float)[at]; km = lambda a, b: np.hypot(*(a - b).T)
def extra(there, on, direct):                       # [stop][24], [stop][24], [24]: minutes more on the way than without the stop, and the clock on arrival (minutes)
    e, end = [], []
    for h in LEAVE:
        a = there[:, h] + STAY; k = np.minimum(h * 60 + 30 + a, 2879); b = on[np.arange(len(on)), (k // 60).astype(int) % 24]; e.append(there[:, h] + b - direct[h]); end.append(h * 60 + 30 + a + b)
    return np.mean(e, 0), np.mean(end, 0)
if __name__ == '__main__':
    F, To = field('wf')[:49][own].astype('f4'), field('wt')[:49][own].astype('f4'); w = WEIGHTS['overall']; easyF, easyT, easyH = F @ w, To @ w, H @ w; rows, line, pick, back, agree = [], [], [], [], []
    for a in range(47):
        for b in range(47):
            d = H[a, b, list(LEAVE)].mean()
            if a == b or d < 180: continue
            e, end = extra(F[a], To[b], H[a, b]); away = (km(X, C[a]) > 30) & (km(X, C[b]) > 30); o, late = extra(H[a], H[:, b], H[a, b]); mid = (km(C, C[a]) > 30) & (km(C, C[b]) > 30); o2, _ = extra(H[b], H[:, a], H[b, a])
            bend = km(C, C[a]) + km(C, C[b]) - km(C[a], C[b]); easy = easyH[a] + easyH[:, b] - easyH[a, b]; off = np.abs(e + d - 0) * 0
            rows.append([d, *((away * res)[e <= m].sum() / res.sum() for m in (30, 60, 90)), *((mid & (o <= m)).sum() for m in (15, 30, 60)), np.mean(e < -5), np.mean(o[mid] < -5), late[mid & (o <= 30)].mean() if (mid & (o <= 30)).any() else np.nan])
            k = np.flatnonzero(mid); line.append(np.c_[bend[k], o[k], easy[k], o2[k]]); pick.append((o[k].min(), o[k[bend[k].argmin()]], o[k[easy[k].argmin()]], o[k[np.argsort(easy[k])[:3]]].min()))
    r = np.array(rows); print(len(r), 'trips of 3 hours and more between cities; stop saves over 5 min: tiles', f'{r[:, 7].mean():.2%}', 'cities', f'{r[:, 8].mean():.1%}', '; at the goal, middle:', f'{np.nanmedian(r[:, 9]) / 60:.1f} h')
    for lo, hi in ((180, 240), (240, 360), (360, 2000)):
        q = r[(r[:, 0] >= lo) & (r[:, 0] < hi)]; print(f'{lo}-{hi} min: {len(q)} trips; residents of Germany at most 30/60/90 min extra: ' + ' '.join(f'{v:.1%}' for v in np.median(q[:, 1:4], 0)) + '; cities at most 15/30/60 min extra ' + ' '.join(f'{np.median(q[:, k]):.0f} (none {np.mean(q[:, k] == 0):.0%})' for k in (4, 5, 6)))
    z = np.concatenate(line); f = lambda v: np.quantile(v, [.1, .5, .9]).round(); print('cities at most 25 km detour as the crow flies: extra tenth/middle/nine tenths', f(z[z[:, 0] <= 25, 1])); print('stops that cost at most 30 min: detour in km', f(z[z[:, 1] <= 30, 0]), '; the way back costs', f(z[z[:, 1] <= 30, 3]))
    u = np.array(pick); print('extra of the cheapest city', f(u[:, 0]), '| of the one nearest to the straight line', f(u[:, 1]), '| of the one picked by the plain averages', f(u[:, 2]), '| best of its first three', f(u[:, 3]))
    m = z[:, 1] <= 60; print('plain averages against the hours, stops up to 60 min: difference', f(z[m, 2] - z[m, 1]))
