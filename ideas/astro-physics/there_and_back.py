"""python3 -I there_and_back.py FOLDER : connections with clearly fewer trips back than there on one kind of day, although another kind of day is balanced.
Adds to one_way_built.py (genetics session), which finds only those with no trip back at all. FOLDER: stations.bin, <kind>.bin, <kind>.tsv.gz of one country."""
import sys, os, gzip, collections
import numpy as np
from scipy.spatial import cKDTree
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "prep"))
from container import read_container
F = sys.argv[1]; KINDS = ('weekday', 'friday', 'saturday', 'sunday'); s = read_container(F + '/stations.bin')[1]
lat, lon = s['latitude_e7'] / 1e7, s['longitude_e7'] / 1e7; raw, off = s['names_utf8'].tobytes(), s['name_offsets']; name = lambda i: raw[off[i]:off[i + 1]].decode()
p, q = np.radians(lat), np.radians(lon); xyz = np.c_[np.cos(p) * np.cos(q), np.cos(p) * np.sin(q), np.sin(p)] * 6371; tree = cKDTree(xyz); days = {}
TAXI = ('AST', 'ALT', 'ALF', 'Helmo', 'Ruf', 'ruf', 'Taxi', 'TAXI', 'flex', 'Flex', 'on demand', 'On-Demand')
for k in KINDS:
    t = read_container(f'{F}/{k}.bin')[1]; hops = t['trip_hops'].astype(np.int64); n = len(hops)
    lines = [l.split('\t') for l in gzip.open(f'{F}/{k}.tsv.gz', 'rt').read().split('\n')[1:] if l]; line = np.array([f[1] + '|' + f[3] for f in lines]); taxi = np.array([any(w in x for w in TAXI) for x in line])
    st = np.r_[t['trip_first_station'], t['hop_arrival_station']]; tr = np.r_[np.arange(n), np.repeat(np.arange(n), hops)]; pl = np.r_[np.full(n, -1), np.arange(hops.sum())]
    keep = ~taxi[tr]; st, tr, pl = st[keep], tr[keep], pl[keep]; o = np.argsort(st, kind='stable')
    days[k] = dict(first=np.searchsorted(st[o], np.arange(len(lat) + 1)), trip=tr[o], place=pl[o], a=t['trip_first_station'], b=t['hop_arrival_station'][np.cumsum(hops) - 1], line=line, taxi=taxi, hops=hops, at=np.r_[0, np.cumsum(hops)[:-1]], to=t['hop_arrival_station'])
def calls(d, near):
    tr = np.concatenate([d['trip'][d['first'][s]:d['first'][s + 1]] for s in near]); pl = np.concatenate([d['place'][d['first'][s]:d['first'][s + 1]] for s in near])
    o = np.lexsort((pl, tr)); tr, pl = tr[o], pl[o]; ids, f = np.unique(tr, return_index=True); return ids, pl[f], (pl[np.r_[f[1:], len(tr)] - 1] if len(ids) else pl)
def ways(d, A, B):
    ta, fa, la = calls(d, A); tb, fb, lb = calls(d, B); _, i, j = np.intersect1d(ta, tb, assume_unique=True, return_indices=True); return int((fa[i] < lb[j]).sum()), int((fb[j] < la[i]).sum())
ends = set()
for d in days.values():
    ok = ~d['taxi']; P, c = np.unique(np.c_[d['a'], d['b']][ok], axis=0, return_counts=True); ends |= {tuple(x) for x in P[(c >= 8) & (np.linalg.norm(xyz[P[:, 0]] - xyz[P[:, 1]], axis=1) >= 5)].tolist()}
print(len(ends), 'connections'); near = {}; found = []; total = collections.Counter()
for a, b in sorted(ends):
    for x in (a, b): near.setdefault(x, tree.query_ball_point(xyz[x], 1.0))
    c = {k: ways(d, near[a], near[b]) for k, d in days.items()}
    ratio = {k: v[1] / v[0] for k, v in c.items() if v[0] >= 10}
    for r in ratio.values(): total[min(20, int(r * 10))] += 1
    if ratio and max(ratio.values()) >= .85:
        bad = [k for k, r in ratio.items() if 0 < r <= .6]
        if bad: found.append((max(c[k][0] - c[k][1] for k in bad), a, b, c, bad))
print('back/there in tenths:', sorted(total.items())); found.sort(key=lambda f: -f[0]); print(len(found), 'connections')
# A trip back that is only cut in two is no loss: follow a middle trip there and count both ways on every leg of 1.5 km or more, all lines.
real = []
for d, a, b, c, bad in found:
    best = None
    for k in bad:
        w = days[k]; trips = np.flatnonzero((w['a'] == a) & (w['b'] == b))
        if not len(trips): continue
        x = trips[len(trips) // 2]; stops = [a] + w['to'][w['at'][x]:w['at'][x] + w['hops'][x]].tolist(); last = a; short = whole = 0; legs = []
        for y in stops[1:]:
            length = np.linalg.norm(xyz[y] - xyz[last])
            if length < 1.5: continue
            v = ways(w, tree.query_ball_point(xyz[last], .6), tree.query_ball_point(xyz[y], .6)); whole += length; legs.append(v)
            if v[1] <= .6 * v[0]: short += length
            last = y
        if whole and (best is None or short > best[0]): best = (short, whole, k, legs, w['line'][x])
    if best and best[0] >= .5 * best[1]: real.append((best[0] * d, a, b, c, best))
real.sort(key=lambda r: -r[0]); print(len(real), 'where trips back are short on half the way or more')
for _, a, b, c, (short, whole, k, legs, l) in real:
    print(f"  {l}: {name(a)} -> {name(b)} | " + ' '.join(f"{c[q][0]}/{c[q][1]}" for q in KINDS) + f" | {k}: short on {short:.0f} of {whole:.0f} km, legs " + ' '.join(f'{x}/{y}' for x, y in legs))
