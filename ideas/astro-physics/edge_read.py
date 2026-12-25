"""Idea 72: python3 -I edge_read.py <output of edge.js> <folder with the outlines of countries> <keys,with,commas>. Germany's tiles by distance to the named neighbours: how many residents get another time once the neighbour is there."""
import json, sys, glob, numpy as np
D = json.load(open(sys.argv[1])); T = D.pop("tiles"); la, lo, p = (np.array(T[k], float) for k in ("la", "lo", "p"))
def points(x):
    if isinstance(x, (list, tuple)):
        if len(x) == 2 and all(isinstance(z, (int, float)) for z in x): yield x
        else:
            for y in x: yield from points(y)
    elif isinstance(x, dict):
        for y in x.values(): yield from points(y)
E = np.array([q for k in sys.argv[3].split(",") for q in points(json.load(open(glob.glob(f"{sys.argv[2]}/{k}-outline*")[0]))) ], float); print("outline points", len(E), E[:1])
if abs(E[0][0]) > 40: E = E[:, ::-1]                                   # to (longitude, latitude)
E = E[(E[:, 0] > 5) & (E[:, 0] < 16) & (E[:, 1] > 47) & (E[:, 1] < 56)]; K = 111.2; C = np.cos(np.radians(51))
near = np.full(len(la), 1e9)
for i in range(0, len(E), 50):
    e = E[i:i + 50]; near = np.minimum(near, np.sqrt(((la[:, None] - e[None, :, 1]) * K) ** 2 + ((lo[:, None] - e[None, :, 0]) * K * C) ** 2).min(1))
np.save(sys.argv[1] + ".near.npy", near)
for name, r in D.items():
    a, b = np.array(r["alone"]), np.array(r["joined"]); ok = (a > 0) & (b > 0) & (p > 0); g = a - b
    print(f"\n{name}: tiles {ok.sum()}, residents {p[ok].sum()/1e6:.1f} M; quicker by 5+ min {100*p[ok&(g>=5)].sum()/p[ok].sum():.2f}%, 15+ {100*p[ok&(g>=15)].sum()/p[ok].sum():.2f}%, 30+ {100*p[ok&(g>=30)].sum()/p[ok].sum():.2f}%; slower by 1+ {100*p[ok&(g<=-1)].sum()/p[ok].sum():.2f}%")
    for u, v in ((0, 5), (5, 10), (10, 20), (20, 50), (50, 1000)):
        m = ok & (near >= u) & (near < v); w = p[m].sum(); print(f"  {u:>3}-{v:<4} km: {w/1e6:5.2f} M; 5+ {100*p[m&(g>=5)].sum()/w:5.1f}%  15+ {100*p[m&(g>=15)].sum()/w:5.1f}%  30+ {100*p[m&(g>=30)].sum()/w:5.1f}%  mean gain {np.average(g[m],weights=p[m]):.1f} min")
    o = np.argsort(-(g * ok * np.minimum(p, 500))); s = []; 
    for i in o[:4000]:
        if all((la[i] - la[j]) ** 2 + (lo[i] - lo[j]) ** 2 > .02 for j in s): s.append(i)
        if len(s) == 6: break
    print("  most:", [(round(la[i], 3), round(lo[i], 3), a[i], b[i]) for i in s])
