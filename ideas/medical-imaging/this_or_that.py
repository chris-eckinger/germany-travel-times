"""python3 this_or_that.py W [STATIONS]: "better like this, or like this?" (idea 5u). How many questions between two real towns until the place suggested suits the group's hidden wish?
Hidden wish (invented): cost = average + a * (longest - average), a drawn evenly from 0 (only the average) to 1 (only the longest trip). The answers follow that cost; with noise, a difference of 10 minutes is judged the wrong way round in about 1 of 5 cases, one of 20 minutes in 1 of 17.
Places: best tile (47 places, from, "Overall", Monday-Thursday) of each of 4,000 most populated H3-like squares of about 5 km. Regret: minutes of the hidden cost above its best place."""
from common import *
rng = np.random.default_rng(4); T = tiles(); w = np.fromfile(S + '/in/population.bin', '<i4', offset=104).astype(float); N = len(w); V = np.empty((49, N), 'u2')
for i in range(3): V[i::3] = np.fromfile(f'{S}/every/from.{i}', '<u2').reshape(-1, N)
V = V[np.unique(P[:49], return_index=True)[1]]; sq = np.unique((T // 5).astype(int), axis=0, return_inverse=True)[1].ravel(); people = np.bincount(sq, w); top = np.argsort(-people)[:4000]; mean = V.mean(0); order = np.lexsort((mean, sq)); f = np.r_[0, np.flatnonzero(np.diff(sq[order])) + 1]; best = order[f]; U = V[:, best[top]].astype(float) / 10
A = np.linspace(0, 1, 41); out = {}
for size in (3, 4, 6):
    for noise in (0, 1):
        reg = {k: [] for k in ('average', 'short and fair', 'longest', 0, 1, 2, 3, 4, 5)}; gain = []
        for _ in range(500):
            t = U[rng.choice(len(U), size, replace=False)]; avg, mx = t.mean(0), t.max(0); cost = lambda a: avg + a * (mx - avg); a = rng.random(); c = cost(a); b = c.min()
            srt = np.sort(t, 0); gini = (srt * (2 * np.arange(1, size + 1) - size - 1)[:, None]).sum(0) * 2 / (2 * size * size * avg); fair = avg * (1 + gini)
            for k, x in (('average', avg), ('short and fair', fair), ('longest', mx + avg * 1e-3)): reg[k].append(c[x.argmin()] - b)
            C = avg[None] + A[:, None] * (mx - avg)[None]; pick = C.argmin(1); p = np.ones(len(A)) / len(A); R = C[:, pick] - C.min(1)[:, None]          # R[a, i]: regret of the best place of A[i] when a is true
            for q in range(6):
                i = (p @ R).argmin(); reg[q].append(c[pick[i]] - b); u = np.unique(pick)
                if q == 5: break
                gainbest = None
                for x in range(len(u)):                                                                   # the pair whose answer leaves the smallest expected regret
                    for y in range(x):
                        d = C[:, u[x]] - C[:, u[y]]; like = 1 / (1 + np.exp(np.clip(d / 7.2, -30, 30))); e = min((p * like) @ R[:, j] for j in range(len(A))) if 0 else ((p * like) @ R).min() + ((p * (1 - like)) @ R).min()
                        if gainbest is None or e < gainbest[0]: gainbest = (e, u[x], u[y], like)
                if gainbest is None: continue
                _, x, y, like = gainbest; d = c[x] - c[y]; says = d < 0 if not noise else rng.random() < 1 / (1 + np.exp(d / 7.2)); p = p * (like if says else 1 - like); p /= p.sum()
            gain.append(len(np.unique(pick)))
        print(f'{size} people, {"answers with mistakes" if noise else "sure answers"}; places in play {np.median(gain):.0f} | ' + ' | '.join(f'{k}{" questions" if isinstance(k, int) else ""}: {np.mean(v):.1f} ({np.quantile(v, .9):.0f})' for k, v in reg.items()), flush=True)

# One question only, asked of wishes the question knows nothing about. The two places: the ones that share the wishes a = 0 ... 1 best between them (smallest mean regret).
def two(t):
    avg, mx = t.mean(0), t.max(0); C = avg[None] + A[:, None] * (mx - avg)[None]; u = np.unique(C.argmin(1)); 
    if len(u) == 1: return u, len(u)
    return min(((np.minimum(C[:, x], C[:, y]).mean(), np.array([x, y])) for i, x in enumerate(u) for y in u[:i]), key=lambda q: q[0])[1], len(u)
def wishes(t):
    avg = t.mean(0); srt = np.sort(t, 0)[::-1]; n = len(t); g = (srt[::-1] * (2 * np.arange(1, n + 1) - n - 1)[:, None]).sum(0) * 2 / (2 * n * n * avg)
    return {'power 2 (long trips count more)': np.sqrt((t ** 2).mean(0)), 'power 4': (t ** 4).mean(0) ** .25, 'short and fair': avg * (1 + g), 'the two longest trips': srt[:2].mean(0), 'nobody over 4 h, else average': avg + 5 * np.maximum(t - 240, 0).sum(0)}
print('one question, other wishes: minutes worse than the best place for that wish, mean (9 of 10 below): best average | best longest trip | after the question'); km = lambda i, j: np.hypot(*(T[best[top[i]]] - T[best[top[j]]]))
for size in (3, 4, 6):
    res, n, far, dav, dmx = {}, [], [], [], []
    for _ in range(1000):
        t = U[rng.choice(len(U), size, replace=False)]; u, k = two(t); n.append(k); avg, mx = t.mean(0), t.max(0)
        if k > 1: x, y = sorted(u, key=lambda i: avg[i]); far.append(km(x, y)); dav.append(avg[y] - avg[x]); dmx.append(mx[x] - mx[y])
        for name, c in wishes(t).items(): res.setdefault(name, []).append((c[avg.argmin()] - c.min(), c[(mx + avg * 1e-3).argmin()] - c.min(), c[u].min() - c.min()))
    n = np.array(n); print(size, 'people: places in play 1 / 2 / 3 / more:', ' / '.join(f'{x:.0%}' for x in ((n == 1).mean(), (n == 2).mean(), (n == 3).mean(), (n > 3).mean())), f'; the two lie {np.median(far):.0f} km apart; second one: average {np.median(dav):.0f} min longer, longest trip {np.median(dmx):.0f} min shorter')
    for name, q in res.items(): q = np.array(q); print('   ', name, '|', ' | '.join(f'{q[:, i].mean():.1f} ({np.quantile(q[:, i], .9):.0f})' for i in range(3)))
if len(sys.argv) > 2:
    F = sys.argv[2] + '/'; rd = lambda k, d: np.fromfile(F + k, d); tr = np.flatnonzero(rd('train_station', 'u1')); XY = np.c_[rd('latitude_e7', '<i4')[tr] / 1e7 * 110.6, rd('longitude_e7', '<i4')[tr] / 1e7 * 111.3 * np.cos(np.radians(51))]; off, txt = rd('name_offsets', '<u4'), open(F + 'names_utf8', 'rb').read(); near = lambda t: (lambda i: txt[off[i]:off[i + 1]].decode())(tr[np.argmin(np.hypot(*(XY - T[t]).T))])
    ids = np.unique(P[:49]); hm = lambda m: f'{round(m) // 60}:{round(m) % 60:02}'
    for group in ({'Berlin': 774886, 'Hamburg': 527915, 'Munich': 1056262}, {'Aachen': 1114072, 'Berlin': 774886, 'Munich': 1056262, 'Hamburg': 527915}, {'Dresden': 704341, 'Göttingen': 415836, 'Frankfurt': 1606450, 'Greifswald': 174531}):
        t = U[[int(np.flatnonzero(ids == k)[0]) for k in group.values()]]; u, k = two(t); print(', '.join(group), '-', k, 'places in play')
        for i in sorted(u, key=lambda i: t[:, i].mean()): print('   ', near(best[top[i]]), 'average', hm(t[:, i].mean()), '|', ', '.join(f'{n_} {hm(m)}' for n_, m in zip(group, t[:, i])))
