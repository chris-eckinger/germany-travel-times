"""python3 picked_up.py W STATIONS [GOAL_TILE NAME]: somebody picks you up at a station (a narrow spot opened, idea 5zb). Times "Overall" from 47 places to all tiles (every_tile.c). Drive: straight line x 1.3 at 45 km/h and 3 minutes; the pick-up counts from the arrival at the station's own tile."""
from common import *
from scipy.spatial import cKDTree
F = sys.argv[2] + '/'; res = np.maximum(np.fromfile(S + '/in/population.bin', '<i4', offset=104), 0).astype(float); T = tiles(); n = len(T)
V = np.empty((49, n), 'f4')
for i in range(3): V[i::3] = np.fromfile(f'{S}/every/from.{i}', '<u2').reshape(-1, n) / 10
own = np.unique(P[:49], return_index=True)[1]; V = V[own]; start = P[:49][own]
b = np.memmap(S + '/in/weekday.bin', 'u1', 'r'); head = bytes(b[:4096]); a_ = {}
for e in range(struct.unpack_from('<I', head, 12)[0]):
    at = 64 + 40 * e; c, off = struct.unpack_from('<II', head, at + 28)
    if c: a_[head[at:at + 24].rstrip(b'\0').decode()] = np.frombuffer(b, {1: 'u1', 2: '<u2', 4: '<i4'}[head[at + 24]], c, off)
m_ = np.repeat(a_['trip_mode'], a_['trip_hops'].astype(int)); rd = lambda x, t: np.fromfile(F + x, t); size = len(rd('latitude_e7', '<i4')); trains, buses = (np.bincount(a_['hop_arrival_station'][m_ == k], minlength=size) for k in (2, 0)); calls = np.where(trains > buses, trains, 0)   # real train stations: 12 trains a day or more, and more trains than buses (some buses are marked as trains)
tr = np.flatnonzero(calls >= 12); la, lo = rd('latitude_e7', '<i4')[tr] / 1e7, rd('longitude_e7', '<i4')[tr] / 1e7; q = np.c_[la * 110.6, lo * 111.3 * np.cos(np.radians(51))]
off, txt = rd('name_offsets', '<u4'), open(F + 'names_utf8', 'rb').read(); name = lambda i: txt[off[tr[i]]:off[tr[i] + 1]].decode()
d, at = cKDTree(T).query(q); ok = d < 1; q, at, tr = q[ok], at[ok], tr[ok]; tree = cKDTree(q); drive = lambda km: km * 1.3 / 45 * 60 + 3
def options(g, most):                                                                    # stations within a drive of `most` minutes
    k = np.array(tree.query_ball_point(T[g], (most - 3) / 60 * 45 / 1.3), int); return k, drive(np.hypot(*(q[k] - T[g]).T))
if __name__ == '__main__':
    rng = np.random.default_rng(1); G = rng.choice(n, 4000, p=res / res.sum()); far = V[:, G] >= 60; print('47 places,', len(G), 'homes drawn by residents; trips of an hour and more')
    print('drive at most | trips that gain 10 min or more | gain where they do: tenth / middle / nine tenths | minutes gained for each minute one way at the wheel | by the total before: 1-2 h, 2-4 h, over 4 h (share gaining 10 min or more, middle gain of all)')
    for most in (10, 15, 20, 30):
        gain, used, near, own_, common, stations = np.zeros((47, len(G))), np.zeros((47, len(G))), np.zeros((47, len(G))), [], [], []
        for i, g in enumerate(G):
            k, m = options(g, most)
            if not len(k): continue
            t = V[:, at[k]] + m; best = t.argmin(1); gain[:, i] = np.maximum(V[:, g] - t.min(1), 0); used[:, i] = m[best]; near[:, i] = np.maximum(V[:, g] - t[:, m.argmin()], 0)
            use = far[:, i] & (gain[:, i] >= 10)
            if use.sum() >= 5: b_ = best[use]; stations.append(len({tuple(np.round(q[k[j]] / 2)) for j in b_})); five = rng.choice(np.flatnonzero(use), 5, replace=False); all_ = np.minimum(t[five], V[five, g][:, None]); common.append((V[five, g].mean() - all_.min(1).mean(), V[five, g].mean() - all_.mean(0).min()))
        x = gain[far]; w = x >= 10; c = np.array(common); s = V[:, G][far]; band = ' '.join(f'{w[(s >= a) & (s < b)].mean():.0%} {np.median(x[(s >= a) & (s < b)]):.0f};' for a, b in ((60, 120), (120, 240), (240, 9999)))
        print(f'{most} | {w.mean():.0%} | {" / ".join(f"{v:.0f}" for v in np.quantile(x[w], [.1, .5, .9]))} | {np.median(x[w] / used[far][w]):.1f} | {band}')
        print(f'    the nearest station instead of the best: {(near[far][w]).mean():.0f} instead of {x[w].mean():.0f} min gained, no worse than 5 min in {np.mean(near[far][w] >= x[w] - 5):.0%}; different best stations for one home: {np.quantile(stations, [.1, .5, .9])}; five guests each at their best station {c[:, 0].mean():.0f} min gained, all at one {c[:, 1].mean():.0f}')
