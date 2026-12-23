# towns_by_census.py CENSUS.parquet NAMES.txt CODE=BUILT ...: towns without the bus service that towns of their size have, ranked, for each country.
# Residents come from the census per km² of 2021 (Eurostat), not from the page's tiles, whose figures are partly wrong near ports and big cities. NAMES: GeoNames, cities5000.
# BUILT: a country's built/ folder, or several with commas between them where a country is stored in parts. All folders count for every town, so a town at a border keeps the lines of a neighbour that is given too. A place on the list is a question, not a finding.
import sys, os, re, duckdb, pyproj, numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'medical-imaging'))
from legs_by_day import read
from scipy.spatial import cKDTree
IN, OUT, LEAST = 3.0, 6.0, 12000                                       # km around the middle for residents and stops; km for the town's own lines; residents
rows = duckdb.connect().execute("select GRD_ID, CNTR_ID, T from read_parquet(?) where GRD_ID like 'CRS%' and T > 0", [sys.argv[1]]).fetchall()
XY = np.array([[int(v) for v in re.match(r'.*N(\d+)E(\d+)$', r[0]).groups()] for r in rows]) / 1000 + .5; people = np.array([r[2] for r in rows], float); land = np.array([r[1] for r in rows])   # north, east in km
turn = pyproj.Transformer.from_crs(4326, 3035); back = pyproj.Transformer.from_crs(3035, 4326)
names = [l.split('\t') for l in open(sys.argv[2], encoding='utf-8')]; places = cKDTree(np.array(turn.transform([float(r[4]) for r in names], [float(r[5]) for r in names])).T / 1000)
tree = cKDTree(XY); near = np.zeros(len(XY)); big = np.flatnonzero(people > 300); near[big] = [people[g].sum() for g in tree.query_ball_point(XY[big], IN)]
STOPS, CALLS, OWN = [], [], []; built = dict(a.split('=') for a in sys.argv[3:]); T, home = [], []
for code in built:
    mine = big[(land[big] == code) & (near[big] >= LEAST)]; mine = mine[np.lexsort((-people[mine], -near[mine]))]; free = np.ones(len(mine), bool); own = cKDTree(XY[mine])
    for j, i in enumerate(mine):
        if free[j]: T.append(i); home.append(code); free[own.query_ball_point(XY[i], 8)] = False
T, home = np.array(T), np.array(home); R = near[T]; P = XY[T]; towns = cKDTree(P); inside = np.zeros(len(T))
for folder in [f for v in built.values() for f in v.split(',')]:
    p = read(folder + '/stations.bin', ['latitude_e7', 'longitude_e7']); s = np.array(turn.transform(p['latitude_e7'] / 1e7, p['longitude_e7'] / 1e7)).T / 1000
    d = read(folder + '/service-day-weekday.bin', ['trip_first_station', 'trip_hops', 'hop_arrival_station']); hops, to, first = (d[k].astype(np.int64) for k in ('trip_hops', 'hop_arrival_station', 'trip_first_station')); start = np.cumsum(hops) - hops
    frm = np.empty_like(to); frm[1:] = to[:-1]; frm[start] = first; STOPS.append(s); CALLS.append(np.bincount(frm, minlength=len(s)))
    low, high = np.minimum(np.minimum.reduceat(s[to], start), s[first]), np.maximum(np.maximum.reduceat(s[to], start), s[first]); reach = np.hypot(*(high - low).T) / 2
    c = np.flatnonzero((hops >= 4) & (reach < OUT)); far, at = towns.query((low + high)[c] / 2); ok = far + reach[c] < OUT; inside += np.bincount(at[ok], hops[c][ok], len(T))
s, calls = np.concatenate(STOPS), np.concatenate(CALLS); total = np.array([calls[g].sum() for g in cKDTree(s).query_ball_point(P, IN)], float); served = cKDTree(s[calls >= 10])
away = served.query(XY)[0] > 1; bare = np.array([people[g][away[g]].sum() for g in tree.query_ball_point(P, IN)]) / R
for code in built:
    g = np.flatnonzero(home == code); few = len(g) < 41; pool = np.arange(len(T)) if few else g; out = []
    for i in g:
        like = pool[np.argsort(abs(np.log(R[pool]) - np.log(R[i])))]; like = like[like != i][:40]
        a, b = inside[i] / R[i] / max(np.median(inside[like] / R[like]), 1e-9), total[i] / R[i] / max(np.median(total[like] / R[like]), 1e-9); out.append((np.log(max(b, .01)) + .35 * np.log(max(a, .01)) - 3 * max(bare[i] - np.median(bare[like]), 0), i, a, b))
    out.sort(); print(f'\n{code}: {len(g)} towns of {LEAST:,} or more within {IN:.0f} km' + (', compared with towns of all countries' if few else ''), '| missing' , sum(a < .1 and b < .25 for _, _, a, b in out), '| half', sum(a < .4 and b < .4 and not (a < .1 and b < .25) for _, _, a, b in out))
    gone = sorted((r for r in out if r[2] < .1 and r[3] < .25), key=lambda r: -R[r[1]]); label = lambda i: max(places.query_ball_point(P[i], 4) or [places.query(P[i])[1]], key=lambda q: int(names[q][14]))
    if len(gone) > 10: print('  the largest missing: ' + ', '.join(f'{names[label(r[1])][1]} ({R[r[1]]:,.0f})' for r in gone[:20]))
    for sc, i, a, b in out[:16]:
        y, x = back.transform(*(P[i] * 1000)); n = label(i); edge = {v for c in land[tree.query_ball_point(P[i], 12)] for v in c.split('-')} - {code} - set(built)
        print(f'  {sc:6.2f}  {names[n][1][:26]:26s} {y:.3f},{x:.3f}  {R[i]:7,.0f} residents  all calls {b:4.0%}, own lines {min(a, 9.99):4.0%} of the usual, without a served stop within 1 km {bare[i]:4.0%}', 'border: ' + ','.join(sorted(edge)) if edge else '')
