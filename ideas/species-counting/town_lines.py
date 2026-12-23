# town_lines.py FOLDER south,west,north,east [--plant] [lat,lon=name ...]: does a town have what towns of its size have?
# After the "benchmark species" of nature recorders: few finds in a place mean little; the absence of what is common in every like place means that nobody looked.
# The common "species" of a town are trips that stay inside it. A suburb may lack them, but then the city next door serves it: there the total is high. FOLDER holds the search inputs of a whole site and population.bin.
import sys, os, numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'medical-imaging'))
from legs_by_day import read
from scipy.spatial import cKDTree
f, box = sys.argv[1], [float(v) for v in sys.argv[2].split(',')]; known = [a.split('=') for a in sys.argv[3:] if '=' in a]
t = read(f + '/tiles.bin', ['latitude_e7', 'longitude_e7', 'access_offsets', 'access_stations', 'access_seconds']); pop = read(f + '/population.bin', ['population'])['population'].astype(float)
la, lo = t['latitude_e7'] / 1e7, t['longitude_e7'] / 1e7; tile = np.repeat(np.arange(len(la)), np.diff(t['access_offsets'])); st, sec = t['access_stations'], t['access_seconds'].astype(int)
far = np.argsort(-sec, kind='stable'); ns = 1 + max(int(st.max()), int(read(f + '/weekday.bin', ['hop_arrival_station'])['hop_arrival_station'].max())); sy, sx = np.full(ns, np.nan), np.full(ns, np.nan); sy[st[far]] = la[tile[far]]; sx[st[far]] = lo[tile[far]]
k = np.cos(np.radians((box[0] + box[2]) / 2)) * 111.2; P = np.c_[la * 111.2, lo * k]; S = np.c_[sy * 111.2, sx * k]
inside = (la > box[0]) & (la < box[2]) & (lo > box[1]) & (lo < box[3]) & (pop > 0); I = np.where(inside)[0]; tree = cKDTree(P[I])
IN, OUT = 3.0, 6.0                                                      # km: residents counted within IN, a trip is the town's own when every stop lies within OUT
cand = I[np.argsort(-pop[I])][:60000]; near = np.array([pop[I[g]].sum() for g in tree.query_ball_point(P[cand], IN)]); towns = []
free = np.ones(len(cand), bool); ct = cKDTree(P[cand])
for i in np.argsort(-near):
    if near[i] < 15000: break
    if free[i]: towns.append(cand[i]); free[ct.query_ball_point(P[cand[i]], 8)] = False
R = np.array([pop[I[g]].sum() for g in tree.query_ball_point(P[towns], IN)]); T = P[towns]; tt = cKDTree(T); n = len(T)
d = read(f + '/weekday.bin', ['trip_first_station', 'trip_hops', 'hop_arrival_station']); hops = d['trip_hops'].astype(np.int64); to = d['hop_arrival_station'].astype(np.int64); first = d['trip_first_station'].astype(np.int64)
start = np.cumsum(hops) - hops; last = to[start + hops - 1]; frm = np.empty_like(to); frm[1:] = to[:-1]; frm[start] = first; ok = np.where(~np.isnan(S[:, 0]))[0]
low = np.minimum(np.fmin.reduceat(S[to], start), np.nan_to_num(S[first], nan=1e9)); high = np.maximum(np.fmax.reduceat(S[to], start), np.nan_to_num(S[first], nan=-1e9))
mid, reach = (low + high) / 2, np.hypot(*(high - low).T) / 2; c = np.where((hops >= 4) & (reach < OUT) & np.isfinite(mid).all(1))[0]
dist, home = tt.query(mid[c]); keep = dist + reach[c] < OUT; c, home = c[keep], home[keep]
own = np.bincount(home, hops[c], n); stops = [ok[g] for g in cKDTree(S[ok]).query_ball_point(T, IN)]; made = np.bincount(frm, minlength=ns); total = np.array([made[g].sum() for g in stops], float)
order = np.log(R); like = [np.argsort(abs(order - order[i]))[1:41] for i in range(n)]
def judge(own, total, i):                                                # against the 40 towns nearest in size
    g = like[i]; a, b = np.median(own[g] / R[g]), np.median(total[g] / R[g]); return own[i] / R[i] / max(a, 1e-9), total[i] / R[i] / max(b, 1e-9)
V = np.array([judge(own, total, i) for i in range(n)])
def verdict(v): return 'missing' if v[0] < .1 and v[1] < .25 else 'half?' if v[0] < .4 and v[1] < .4 else ''
W = np.array([verdict(v) for v in V]); large = R >= 30000
print(f'{f.split("/")[-1]}: {n} towns of 15,000 or more, {large.sum()} of 30,000 or more within {IN:.0f} km. missing: {(W == "missing").sum()} ({(W[large] == "missing").sum()} large), half?: {(W == "half?").sum()} ({(W[large] == "half?").sum()} large)')
def show(i, name=''): print(f'   {name or f"{T[i, 0] / 111.2:.3f},{T[i, 1] / k:.3f}":16s} residents {R[i]:7.0f}  own trips {V[i, 0]:5.2f} of the usual, all stops made {V[i, 1]:5.2f} of the usual  {W[i]}')
used = set()
for w in known: i = tt.query([float(w[0].split(',')[0]) * 111.2, float(w[0].split(',')[1]) * k])[1]; used.add(i); show(i, w[1])
if known: print(f'   named: {sum(W[i] == "missing" for i in used)} missing, {sum(W[i] == "half?" for i in used)} half, of {len(used)}. The others:')
for i in np.argsort(-R):
    if W[i] and i not in used: show(i)
if '--plant' in sys.argv:                                                # take lines away from towns that look normal; a line is the same pair of ends with the same number of stops
    rng = np.random.default_rng(1); line = np.minimum(first, last) * 1000003 + np.maximum(first, last); good = np.where((W == '') & (V[:, 0] > .4))[0]
    for what, sel in (('30,000 or more', good[R[good] >= 30000]), ('15,000 to 30,000', good[R[good] < 30000])):
        pick = rng.choice(sel, min(80, len(sel)), replace=False)
        for share in (1, .8, .5):
            m = h = 0
            for i in pick:
                near = np.where(mid[c][:, 0] < 1e8)[0][home == i]; l = np.unique(line[c[near]]); out = c[near][np.isin(line[c[near]], rng.choice(l, int(round(share * len(l))), replace=False))]
                hop = np.concatenate([np.arange(start[a], start[a] + hops[a]) for a in out]) if len(out) else np.zeros(0, int)
                o2, t2 = own.copy(), total.copy(); o2[i] -= hops[out].sum(); t2[i] -= np.isin(frm[hop], stops[i]).sum(); v = verdict(judge(o2, t2, i)); m += v == 'missing'; h += v == 'half?'
            print(f'  planted, {what}: {share:.0%} of the lines of its own gone on all days: missing {m}, half? {h}, of {len(pick)}')
