# company_test.py BUILT RESIDENTS south,west,north,east OUTLINE [--all] [REGISTER]: which sign betrays a town whose company is missing, and from what share on?
# BUILT = country-data/<country>/built with trip facts, RESIDENTS = search inputs that hold tiles.bin and population.bin.
# OUTLINE = docs/data/countries/<country>-outline…json, a list of rings. REGISTER = a list of all stops from elsewhere (NaPTAN csv), the second observer: stops that are known there and where nothing calls.
# Takes the largest company of each normal town out of the whole country, as a missing file does, and looks at the town again.
import sys, os, gzip, json, numpy as np
from matplotlib.path import Path
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'medical-imaging'))
from legs_by_day import read
from scipy.spatial import cKDTree
b, f, box = sys.argv[1], sys.argv[2], [float(v) for v in sys.argv[3].split(',')]; IN, OUT = 3.0, 6.0
s = read(b + '/stations.bin', ['latitude_e7', 'longitude_e7']); k = np.cos(np.radians((box[0] + box[2]) / 2)) * 111.2; S = np.c_[s['latitude_e7'] / 1e7 * 111.2, s['longitude_e7'] / 1e7 * k]; ns = len(S)
t = read(f + '/tiles.bin', ['latitude_e7', 'longitude_e7']); pop = read(f + '/population.bin', ['population'])['population'].astype(float); la, lo = t['latitude_e7'] / 1e7, t['longitude_e7'] / 1e7
I = np.where((la > box[0]) & (la < box[2]) & (lo > box[1]) & (lo < box[3]) & (pop > 0))[0]
land = np.zeros(len(I), bool)
for poly in json.load(open(sys.argv[4])): land |= Path(np.array(poly)).contains_points(np.c_[lo[I], la[I]])
I = I[land]; P = np.c_[la[I] * 111.2, lo[I] * k]; pop = pop[I]
d = read(b + '/service-day-weekday.bin', ['trip_first_station', 'trip_hops', 'hop_arrival_station']); hops = d['trip_hops'].astype(np.int64); to = d['hop_arrival_station'].astype(np.int64); first = d['trip_first_station'].astype(np.int64)
who = np.array([l.split('\t')[3] for l in list(gzip.open(b + '/trip-facts-weekday.tsv.gz', 'rt', encoding='utf-8'))[1:]]); names, who = np.unique(who, return_inverse=True)
start = np.cumsum(hops) - hops; frm = np.empty_like(to); frm[1:] = to[:-1]; frm[start] = first; hw = np.repeat(who, hops)
tree = cKDTree(P); cand = np.argsort(-pop)[:60000]; near = np.array([pop[g].sum() for g in tree.query_ball_point(P[cand], IN)]); free = np.ones(len(cand), bool); ct = cKDTree(P[cand]); towns = []
for i in np.argsort(-near):
    if near[i] < 15000: break
    if free[i]: towns.append(cand[i]); free[ct.query_ball_point(P[cand[i]], 8)] = False
T = P[towns]; tt = cKDTree(T); n = len(T); home = tree.query_ball_point(T, IN); R = np.array([pop[g].sum() for g in home]); stops = cKDTree(S).query_ball_point(T, IN); order = np.log(R)
like = [np.argsort(abs(order - order[i]))[1:41] for i in range(n)]
low = np.minimum(np.minimum.reduceat(S[to], start), S[first]); high = np.maximum(np.maximum.reduceat(S[to], start), S[first]); mid, reach = (low + high) / 2, np.hypot(*(high - low).T) / 2
c = np.where((hops >= 4) & (reach < OUT))[0]; dist, at = tt.query(mid[c]); q = dist + reach[c] < OUT; c, at = c[q], at[q]
nw = len(names); OWN = np.zeros((n, nw)); np.add.at(OWN, (at, who[c]), hops[c]); spot = {}
where = np.full(ns, -1)
for i in range(n): where[stops[i]] = i                                   # towns are 8 km apart, circles of 3 km do not overlap
w = where[frm]; m = w >= 0; TOT = np.zeros((n, nw)); np.add.at(TOT, (w[m], hw[m]), 1)
key = np.unique(frm * nw + hw, return_counts=True); st, op = key[0] // nw, key[0] % nw
def bare(i, gone=-1):                                                  # share of residents without 10 departures a day within 600 m
    z = np.isin(st, NEAR[i]) & (op != gone); g = np.bincount(st[z], key[1][z], ns); a = NEAR[i][g[NEAR[i]] >= 10]
    return 1. if len(a) == 0 else pop[home[i]][cKDTree(S[a]).query(P[home[i]])[0] > .6].sum() / R[i]
NEAR = [np.array(g, int) for g in cKDTree(S).query_ball_point(T, IN + .6)]
reg = [a for a in sys.argv[5:] if a.endswith('.csv')]
if reg:
    import csv; X = np.array([(float(r['Latitude']) * 111.2, float(r['Longitude']) * k) for r in csv.DictReader(open(reg[0], encoding='utf-8-sig')) if r['Status'] == 'active' and r['StopType'] in ('BCT', 'BCS', 'BCQ') and r['Latitude']]); XT = cKDTree(X).query_ball_point(T, IN)
def silent(i, gone=-1):                                                # share of the registered bus stops without a call within 40 m
    if not reg or not XT[i]: return 0.
    z = np.isin(st, NEAR[i]) & (op != gone); a = np.unique(st[z]); return 1. if len(a) == 0 else (cKDTree(S[a]).query(X[XT[i]])[0] > .04).mean()
own, tot = OWN.sum(1), TOT.sum(1); B = np.array([bare(i) for i in range(n)]); Q = np.array([silent(i) for i in range(n)])
def signs(o, a, u, q, i): g = like[i]; r = lambda v, all_: v / R[i] / max(np.median(all_[g] / R[g]), 1e-9); return r(o, own), r(a, tot), u - np.median(B[g]), q
V = np.array([signs(own[i], tot[i], B[i], Q[i], i) for i in range(n)]); good = (V[:, 0] > .4) & (V[:, 1] > .4)
rows = []
for i in np.where(good)[0]:
    j = int(TOT[i].argmax()); rows.append((TOT[i, j] / tot[i],) + signs(own[i] - OWN[i, j], tot[i] - TOT[i, j], bare(i, j), silent(i, j), i) + (R[i],))
G = np.array(rows); 
def score(v): return np.log(np.maximum(v[..., 1], .01)) + .35 * np.log(np.maximum(v[..., 0], .01)) - 3 * np.maximum(v[..., 2], 0)
old = lambda v: ((v[:, 0] < .1) & (v[:, 1] < .25)) | ((v[:, 0] < .4) & (v[:, 1] < .4)); base = V if '--all' in sys.argv else V[good]        # --all: a country without known gaps; every town counts as really like that, also those with few buses
print(f'{b.split("/")[-2]}: {n} towns, {good.sum()} normal, compared with {len(base)}')
print('  share of all stops the lost company made | cases | rule from town_lines | towns as they are ranked above the case (1 = perfect): own trips, all stops, residents without stops, together')
for a, e in ((0, .2), (.2, .4), (.4, .6), (.6, .8), (.8, 1.01)):
    x = G[(G[:, 0] >= a) & (G[:, 0] < e)]
    if len(x) == 0: continue
    auc = lambda p, q: np.mean([(p > y).mean() + (p == y).mean() / 2 for y in q]); y = x[:, 1:5]
    lim = np.quantile(score(base), .05)
    both = lambda v: score(v) - 3 * v[..., 3]; limit = np.quantile(both(base), .05)
    print(f'   {a:.0%} to {min(e, 1):.0%}: {len(x):4d} | {old(y).mean():4.0%} | {auc(base[:, 0], y[:, 0]):.2f} {auc(base[:, 1], y[:, 1]):.2f} {auc(-base[:, 2], -y[:, 2]):.2f} {auc(score(base), score(y)):.2f}, silent stops {auc(-base[:, 3], -y[:, 3]):.2f} | found when 5% of the towns may be false alarms: {(score(y) < lim).mean():.0%}, silent stops {(y[:, 3] > np.quantile(base[:, 3], .95)).mean():.0%}, everything {(both(y) < limit).mean():.0%}')
if reg:
    print('  towns with the most silent stops:')
    for i in np.argsort(-Q)[:45]: print(f'   {T[i, 0] / 111.2:.3f},{T[i, 1] / k:.3f} residents {R[i]:.0f} registered {len(XT[i])} silent {Q[i]:.0%} own {V[i, 0]:.2f} all {V[i, 1]:.2f}')
