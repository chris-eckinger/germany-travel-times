# no_way_out.py CENSUS.parquet NAMES.txt NAME:CODE=BUILT[,BUILT] ...: inhabited places whose stops have no connection to the rest of the country on the Monday-to-Thursday day.
# Stops belong together when a vehicle links them or they lie within 1 km. On an ordinary Wednesday a ferry may not sail that sails on Tuesday; the place is then an island on the map only.
# "Friday/Saturday/Sunday": the days on which the place is linked. "never": no link on any of our four days, so either a closed network, or a ferry that is missing or sails on another weekday.
import sys, os, re, gzip, duckdb, pyproj, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from legs_by_day import read
from scipy.spatial import cKDTree
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
rows = duckdb.connect().execute("select GRD_ID, T, CNTR_ID from read_parquet(?) where GRD_ID like 'CRS%' and T > 0", [sys.argv[1]]).fetchall()
XY = np.array([[int(v) for v in re.match(r'.*N(\d+)E(\d+)$', r[0]).groups()] for r in rows]) / 1000 + .5; people = np.array([r[1] for r in rows], float); code = np.array([r[2] for r in rows])
turn = pyproj.Transformer.from_crs(4326, 3035); names = [l.split('\t') for l in open(sys.argv[2], encoding='utf-8')]; places = cKDTree(np.array(turn.transform([float(r[4]) for r in names], [float(r[5]) for r in names])).T / 1000)
for arg in sys.argv[3:]:
    land, folders = arg.split('='); land, own = land.split(':'); SHIP = []; P, L, base = [], {k: [] for k in ('weekday', 'friday', 'saturday', 'sunday')}, 0
    for f in folders.split(','):
        p = read(f + '/stations.bin', ['latitude_e7', 'longitude_e7']); P.append(np.c_[p['latitude_e7'], p['longitude_e7']] / 1e7)
        for k in L:
            d = read(f'{f}/service-day-{k}.bin', ['trip_first_station', 'trip_hops', 'hop_arrival_station']); to = d['hop_arrival_station'].astype(np.int64); hops = d['trip_hops'].astype(np.int64); start = np.cumsum(d['trip_hops'].astype(np.int64)) - d['trip_hops']
            frm = np.empty_like(to); frm[1:] = to[:-1]; frm[start] = d['trip_first_station']; L[k].append(np.c_[frm, to] + base); g = [l.split('\t')[4:6] for l in gzip.open(f'{f}/trip-facts-{k}.tsv.gz', 'rt')][1:] if os.path.exists(f'{f}/trip-facts-{k}.tsv.gz') else []; boat = np.repeat(np.array([a == '4' or len(b.strip()) == 4 and b[:2] in ('10', '12') for a, b in g], bool), hops) if g else np.zeros(len(to), bool); SHIP.append(np.unique(np.r_[frm[boat], to[boat]]) + base)
        base += len(P[-1])
    P = np.concatenate(P); s = np.array(turn.transform(P[:, 0], P[:, 1])).T / 1000; walk = cKDTree(s).query_pairs(1.0, output_type='ndarray'); n = len(s); ship = np.zeros(n, bool); ship[np.concatenate(SHIP).astype(int)] = True; L = {k: np.unique(np.concatenate(v), axis=0) for k, v in L.items()}
    def parts(e): e = np.concatenate([e, walk]); return connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (n, n)), directed=False)[1]
    G = {k: parts(L[k]) for k in L}; big = {k: np.bincount(v).argmax() for k, v in G.items()}; w = G['weekday']; size = np.bincount(w); used = np.zeros(n, bool)
    for k in L: used[L[k].ravel()] = True
    main = cKDTree(s[used & (w == big['weekday'])]).query(XY)[0]; mine = np.flatnonzero((np.char.find(code, own) >= 0) & (main > 3)); far, at = cKDTree(s[used]).query(XY[mine], distance_upper_bound=3); ok = np.isfinite(far); mine, at = mine[ok], np.flatnonzero(used)[at[ok]]      # people more than 3 km from every linked stop, with some stop nearer
    live = np.bincount(w[at], people[mine], len(size)); out = []
    for c in np.flatnonzero(live >= 20):
        m = np.flatnonzero((w == c) & used); linked = [k for k in ('friday', 'saturday', 'sunday') if (G[k][m] == big[k]).any()]; out.append((not linked, -live[c], c, m, linked, main[mine[w[at] == c]].min()))
    out.sort(key=lambda r: r[:3]); print(f'\n{land}: {len(out)} places with 20 residents or more cut off Monday to Thursday, {sum(not r[0] for r in out)} of them linked on another day')
    for never, _, c, m, linked, gap in out:
        i = m[np.argmin(np.hypot(*(s[m] - s[m].mean(0)).T))]; q = places.query(s[i]); ends = np.unique(np.concatenate([L[k][np.isin(L[k], m).any(1)].ravel() for k in linked])) if linked else []
        print(f'   {P[i, 0]:.3f},{P[i, 1]:.3f} near {names[q[1]][1]} ({q[0]:.0f} km): {live[c]:6,.0f} residents, {len(m)} stops, {gap:.1f} km or more from a linked stop; ' + (', '.join(linked) if linked else 'never') + ('; SHIP' if ship[m].any() else '') + ('' if (np.isin(L['weekday'], m)).any() else '; no vehicle at all Mon-Thu'))
