"""Traffic lights and slopes on the ways from a tile to its stops (up to 15 minutes in our tables).
  walks.py <tiles.bin> <stations.bin> <graph.npz> <folder with height tiles .tif> <name=south,west,north,east> ...
The first two are the map's own files; needs numpy, scipy, tifffile, imagecodecs."""
import glob, os, re, struct, sys
import numpy as np, tifffile
from scipy.ndimage import map_coordinates, uniform_filter
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import connected_components, dijkstra
from scipy.spatial import cKDTree
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../prep'))
from container import read_container

def tables(path):
    b = open(path, 'rb').read(); out = {}
    for i in range(struct.unpack('<I', b[12:16])[0]):
        h = 64 + 40*i; T = {1: 'u1', 2: '<u2', 4: '<i4'}[b[h+24]]; first, size = struct.unpack('<II', b[h+32:h+40])
        out[b[h:h+24].split(b'\0')[0].decode('latin1')] = np.frombuffer(b, T, size//int(T[-1]), first)
    return out

def tobler(s):                       # as in walking/add_slopes.py: mean of up and down, 1 on the flat
    f = lambda x: np.exp(3.5*(np.abs(x+0.05)-0.05))
    return np.minimum((f(s)+f(-s))/2, 4)
def measured(s):                     # 7,636 recorded walks in Britain, paved roads, going straight up or down
    a = np.degrees(np.arctan(s)); return np.minimum(np.exp(0.00218*a*a+0.00389*a)*np.cosh(0.00726*a), 4)
def spline(s):                       # 98 recorded hikes
    p = lambda e: 10.43-0.207*e+0.115*np.maximum(e+10, 0)+0.336*np.maximum(e, 0)+0.143*np.maximum(e-10, 0)
    return (p(100*s)+p(-100*s))/2/p(0)

for s in (.05, .1, .15, .2, .3): print(f"slope {s:.0%}: now {tobler(s):.2f}, 7,636 walks {measured(s):.2f}, 98 hikes {spline(s):.2f}")
t = tables(sys.argv[1]); la, lo = t['latitude_e7']/1e7, t['longitude_e7']/1e7
s = read_container(sys.argv[2])[1]; sa, so = s['latitude_e7']/1e7, s['longitude_e7']/1e7
g = np.load(sys.argv[3]); ll, e, kind = g['ll'], g['e'], g['kind']; n = len(ll); C = np.cos(np.radians(ll[:, 0].mean()))
height = np.full(n, np.nan)
for path in glob.glob(sys.argv[4]+'/*.tif'):
    N, E = map(int, re.search(r'(\d\d)_(\d\d\d)\.tif', path).groups()); k = (ll[:, 0] >= N) & (ll[:, 0] < N+1) & (ll[:, 1] >= E) & (ll[:, 1] < E+1)
    if k.any():
        d = tifffile.imread(path).astype(float); r, c = d.shape; d = uniform_filter(d, (3, 5))   # about 90 m
        height[k] = map_coordinates(d, [(N+1-ll[k, 0])*r-.5, (ll[k, 1]-E)*c-.5], order=1, mode='nearest')
xy = np.c_[ll[:, 0]*111200, ll[:, 1]*111200*C]; metres = np.hypot(*(xy[e[:, 0]]-xy[e[:, 1]]).T)+1e-3
slope = np.abs(height[e[:, 0]]-height[e[:, 1]])/np.maximum(metres, 10); slope[(slope < .04) | g['flat'] | np.isnan(slope)] = 0
sec = metres/(4.8/3.6); A, B = np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]]
net = lambda f: csr_matrix((np.r_[sec*f, sec*f], (A, B)), shape=(n, n))
G = [net(1), net(tobler(slope)), net(measured(slope))]
lab = connected_components(G[0], False)[1]; big = np.flatnonzero(lab == np.bincount(lab).argmax()); tree = cKDTree(xy[big])
def near(a, o): d, i = tree.query(np.c_[a*111200, o*111200*C]); return big[i], d
rng = np.random.default_rng(1)
for arg in sys.argv[5:]:
    name, box = arg.split('='); a0, o0, a1, o1 = map(float, box.split(','))
    I = np.flatnonzero((la > a0) & (la < a1) & (lo > o0) & (lo < o1)); I = rng.choice(I, min(220, len(I)), False); z, dz = near(la[I], lo[I]); rows = []
    for i, src, d0 in zip(I, z, dz):
        w = slice(t['access_offsets'][i], t['access_offsets'][i+1]); S, u = t['access_stations'][w], t['access_seconds'][w].astype(float); k = u <= 900
        if d0 > 150 or not k.any(): continue
        S, u = S[k], u[k]; tg, dt = near(sa[S], so[S])
        D, P = dijkstra(G[0], indices=src, limit=2000, return_predecessors=True); X = [dijkstra(q, indices=src, limit=5000) for q in G[1:]]
        for q, v, far in zip(tg, u, dt):
            if not np.isfinite(D[q]) or far > 60: continue
            lights = 0; last = 1e9; x = q
            while x != src and x >= 0:
                if kind[x] == 1:                       # a light for people on foot; two within 25 m count once
                    if last-D[x] > 19: lights += 1
                    last = D[x]
                x = P[x]
            rows.append((i, v, D[q], lights, X[0][q]-D[q], X[1][q]-D[q]))
    r = np.array(rows); first = np.array([q[np.argmin(q[:, 1])] for q in (r[r[:, 0] == i] for i in np.unique(r[:, 0]))])
    for what, q in (('all stops within 15 min', r), ('nearest stop', first)):
        a, m = q[:, 4], q[:, 5]
        print(f"{name}, {what}: {len(q)} ways, {q[:, 2].mean()/60:.1f} min | lights {q[:, 3].mean():.2f}, none on {np.mean(q[:, 3] == 0):.0%} | slopes as now +{a.mean():.0f} s (1 in 10: +{np.quantile(a, .9):.0f}), measured +{m.mean():.0f} s (1 in 10: +{np.quantile(m, .9):.0f})")
