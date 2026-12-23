# Reading the data like an X-ray: left against right (there against back), today against the earlier picture (weekday against weekend), one spot against its surroundings.
import sys, numpy as np, struct
from scipy.spatial import cKDTree
S = sys.argv[1]; b = open(S + '/tiles.bin', 'rb').read(); o = {}
for e in range(struct.unpack_from('<I', b, 12)[0]):
    at = 64 + 40 * e; nm = b[at:at + 24].rstrip(b'\0').decode(); c, off = struct.unpack_from('<II', b, at + 28)
    if nm != 'access_seconds': o[nm] = np.frombuffer(b, '<i4', c, off)
la, lo = o['latitude_e7'][::60] / 1e7, o['longitude_e7'][::60] / 1e7; n = len(la); lm = o['longitude_e7'] / 1e7
def field(name):
    parts = [np.fromfile(f'{S}/out/{name}.{i}', '<u2').reshape(-1, n, 24) for i in (0, 1)]; out = np.empty((sum(map(len, parts)), n), 'f4')
    for i in (0, 1): out[i::2] = parts[i].mean(2)
    return out
wf, wt, sf, uf = map(field, ('wf', 'wt', 'sf', 'uf'))
near = np.argsort(wf, 0)[:4]; pick = lambda f: np.take_along_axis(f, near, 0)           # the four hubs reached fastest
ok = np.median(pick(wf), 0) < 1200
tree = cKDTree(np.c_[la * 111, lo * 111 * np.cos(np.radians(la))])
def clusters(label, score, limit):
    bad = np.where(ok & (score > limit))[0]; print(f'\n{label}: {len(bad)} of {ok.sum()} tiles ({100 * len(bad) / ok.sum():.2f}%) above {limit} min; spread: 50/90/99/99.9% of all', np.round(np.quantile(score[ok], [.5, .9, .99, .999]), 0))
    left, out = set(bad), []
    while left:
        i = max(left, key=lambda t: score[t]); group = [i]; left.discard(i); at = 0
        while at < len(group):
            for j in tree.query_ball_point(tree.data[group[at]], 12):
                if j in left: left.discard(j); group.append(j)
            at += 1
        out.append(group)
    for g in sorted(out, key=lambda g: -len(g) * np.median(score[g]))[:22]: i = g[0]; print(f'  {la[g].mean():.3f},{lo[g].mean():.3f}  {len(g)} tiles, worst {score[i]:.0f}, middle {np.median(score[g]):.0f}; at the worst: from {np.median(pick(wf)[:, i]):.0f} to {np.median(pick(wt)[:, i]):.0f} Sat {np.median(pick(sf)[:, i]):.0f} Sun {np.median(pick(uf)[:, i]):.0f}')
d = np.median(pick(wf) - pick(wt), 0); clusters('There much slower than back', d, 90); clusters('Back much slower than there', -d, 90)
w = np.median(pick(wf) - np.minimum(pick(sf), pick(uf)), 0); clusters('Weekday much slower than the weekend', w, 90)
