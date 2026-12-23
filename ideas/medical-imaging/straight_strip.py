"""python3 straight_strip.py W STATIONS TIMES START_NAME PICTURE.png STATION...: a railway line pulled straight (idea 5t).
STATIONS: folder of station_places.mjs. TIMES: u16 per tile, tenths of a minute (every_tile.c). The line: the way over railway hops of the timetable between the named stations, small steps preferred, so that it follows the rails."""
from common import *
import heapq
from scipy.spatial import cKDTree
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt; from matplotlib.colors import ListedColormap, BoundaryNorm
F, times, start, picture, stops = sys.argv[2] + '/', sys.argv[3], sys.argv[4], sys.argv[5], sys.argv[6:]
rd = lambda n, t: np.fromfile(F + n, t); la, lo, train = rd('latitude_e7', '<i4') / 1e7, rd('longitude_e7', '<i4') / 1e7, rd('train_station', 'u1'); off, txt = rd('name_offsets', '<u4'), open(F + 'names_utf8', 'rb').read(); name = lambda i: txt[off[i]:off[i + 1]].decode()
xy = np.c_[lo * 111.3 * np.cos(np.radians(51)), la * 110.6]; b = np.memmap(S + '/in/weekday.bin', 'u1', 'r'); head = bytes(b[:4096]); a = {}
for e in range(struct.unpack_from('<I', head, 12)[0]):
    at = 64 + 40 * e; c, o = struct.unpack_from('<II', head, at + 28)
    if c: a[head[at:at + 24].rstrip(b'\0').decode()] = np.frombuffer(b, {1: 'u1', 2: '<u2', 4: '<i4'}[head[at + 24]], c, o)
arr = a['hop_arrival_station']; first = np.r_[0, np.cumsum(a['trip_hops'].astype(int))][:-1]; dep = np.r_[0, arr[:-1]]; dep[first[a['trip_hops'] > 0]] = a['trip_first_station'][a['trip_hops'] > 0]
ok = (train[dep] > 0) & (train[arr] > 0) & (dep != arr); pairs, n = np.unique(dep[ok].astype(np.int64) << 32 | arr[ok], return_counts=True); u, v = pairs >> 32, pairs & 0xFFFFFFFF; d = np.hypot(*(xy[u] - xy[v]).T); near = {}
for i, j, k in zip(u.tolist(), v.tolist(), d.tolist()): near.setdefault(i, []).append((j, k ** 1.25 + .02))
names = {}
for i in np.flatnonzero(train): names.setdefault(name(i), []).append(int(i))
def find(q): c = [i for n_, l in names.items() if q == n_ for i in l] or [i for n_, l in names.items() if q in n_ for i in l]; c = [i for i in c if i in near]; return max(c, key=lambda i: len(near[i]))
def way(s, t):
    best, prev, heap = {s: 0}, {}, [(0, s)]
    while heap:
        c, i = heapq.heappop(heap)
        if i == t: break
        if c > best[i]: continue
        for j, k in near.get(i, ()):
            if c + k < best.get(j, 1e18): best[j] = c + k; prev[j] = i; heapq.heappush(heap, (c + k, j))
    p = [t]
    while p[-1] != s: p.append(prev[p[-1]])
    return p[::-1]
ids = [find(q) for q in stops]; line = [ids[0]]
for s, t in zip(ids, ids[1:]): line += way(s, t)[1:]
print(len(line), 'stops:', ', '.join(name(i) for i in line)); pts = xy[line]; keep = np.r_[True, np.hypot(*np.diff(pts, axis=0).T) > .3]; pts = pts[keep]; km = np.r_[0, np.cumsum(np.hypot(*np.diff(pts, axis=0).T))]; s = np.arange(0, km[-1], .5); raw = np.c_[np.interp(s, km, pts[:, 0]), np.interp(s, km, pts[:, 1])]
from scipy.ndimage import gaussian_filter1d
turn = gaussian_filter1d(raw, 16, axis=0, mode='nearest'); tang = np.gradient(turn, axis=0); tang /= np.hypot(*tang.T)[:, None]; normal = np.c_[-tang[:, 1], tang[:, 0]]           # the direction across turns gently, the middle stays on the rails
T = tiles()[:, ::-1]; tree = cKDTree(T); val = np.fromfile(times, '<u2') / 10; W = 20; across = np.arange(W, -W - .1, -.5); q = raw[None] + across[:, None, None] * normal[None]; dist, idx = tree.query(q); Z = np.where(dist < 1.2, val[idx], np.nan); prof = np.array([val[k].min() if len(k) else np.nan for k in tree.query_ball_point(raw, 1.0)])
mix = lambda one, other, n: [tuple(np.array(matplotlib.colors.to_rgb(one)) * (1 - k / max(1, n - 1)) + np.array(matplotlib.colors.to_rgb(other)) * k / max(1, n - 1)) for k in range(n)]   # between the two ends as the page names them (web/settings.js)
colours = mix('#a5e68c', '#1f7a2c', 2) + mix('#9ccdf7', '#0a2f6e', 3) + mix('#ffe58f', '#d47800', 2) + mix('#ffbdb3', '#42000b', 4) + mix('#dcc6f7', '#2c0a58', 4); cm = ListedColormap(colours); cm.set_bad('#e9edf0'); norm = BoundaryNorm(np.r_[0, B[:-1], 1441], 15, clip=True)
later = np.minimum.accumulate(np.where(np.isnan(prof), 1e9, prof)[::-1])[::-1]; lag = prof - later; known = ~np.isnan(prof)
print(f'{(lag[known] > .05).mean():.0%} of the line is slower than some point farther on; by more than 15 min: {(lag[known] > 15).mean():.0%}, 30 min: {(lag[known] > 30).mean():.0%}, 60 min: {(lag[known] > 60).mean():.0%}')
f = plt.figure(figsize=(12.4, 7.6), layout='constrained'); g = f.add_gridspec(2, 2, width_ratios=[1, 3.5], height_ratios=[1.5, 1]); m, x, y = f.add_subplot(g[:, 0]), f.add_subplot(g[0, 1]), f.add_subplot(g[1, 1])
box = [raw[:, 0].min() - 25, raw[:, 0].max() + 25, raw[:, 1].min() - 25, raw[:, 1].max() + 25]; gx, gy = np.meshgrid(np.arange(box[0], box[1], .7), np.arange(box[3], box[2], -.7)); dd, ii = tree.query(np.c_[gx.ravel(), gy.ravel()]); m.imshow(np.where(dd < 1.2, val[ii], np.nan).reshape(gx.shape), extent=box, cmap=cm, norm=norm, interpolation='nearest'); m.plot(*raw.T, c='w', lw=3.2); m.plot(*raw.T, c='k', lw=1.4); m.set_title(f'The map, from {start}', loc='left', fontsize=11); m.axis('off')
import re
short = lambda n_: re.sub(r' (Hauptbahnhof|Bahnhof.*|Bad Bf|\(Main\).*)$', '', n_); marks = [(s[np.argmin(np.hypot(*(raw - xy[i]).T))], short(q_)) for i, q_ in zip(ids, stops)]
for (at, n_), i in zip(marks, ids): m.annotate(n_, xy[i], (-6, 3), ha='right', textcoords='offset points', fontsize=8.5, weight='bold', bbox=dict(fc='w', ec='none', alpha=.75, pad=.8)); m.plot(*xy[i], 'o', c='k', ms=4)
top = np.nanmax(prof) * 1.05; c = cm(norm(np.where(known, prof, 0)))
x.bar(s, np.nan_to_num(prof), width=.55, color=c, linewidth=0); x.plot(s, prof, c='#222', lw=1); x.set_xlim(0, s[-1]); x.set_ylim(0, top); x.set_yticks(np.arange(0, top, 60)); x.set_yticklabels([f'{int(t // 60)} h' for t in x.get_yticks()]); x.set_title('Travel time along the railway, like a mountain profile: every station is a valley (best tile within 1 km)', loc='left', fontsize=11)
for k, (at, n_) in enumerate(marks): h = prof[max(0, int(at * 2) - 3):int(at * 2) + 4]; x.annotate(f'{n_}\n{round(float(np.nanmin(h))) // 60}:{round(float(np.nanmin(h))) % 60:02}' if k else n_, (min(at, s[-1]), top), ha='left' if k == 0 else 'right' if k == len(marks) - 1 else 'center', va='bottom', xytext=(0, -30), textcoords='offset points', fontsize=8.5, weight='bold', bbox=dict(fc='w', ec='none', alpha=.8, pad=.8)); x.axvline(at, c='k', lw=.6, ls=':')
y.imshow(Z, extent=[0, s[-1], -W, W], cmap=cm, norm=norm, aspect='auto', interpolation='nearest'); y.axhline(0, c='k', lw=.8); y.set_yticks([-W, 0, W]); y.set_yticklabels([f'{W} km right', 'the line', f'{W} km left']); y.set_xlabel('km along the line'); y.set_title('The same map, the line pulled straight', loc='left', fontsize=11)
x.set_ylim(0, top * 1.14)
for z in (x, y):
    for k in ('top', 'right'): z.spines[k].set_visible(False)
f.savefig(picture, dpi=90); print(round(s[-1]), 'km'); print([(n_, round(at), round(float(np.nanmin(prof[max(0, int(at * 2) - 3):int(at * 2) + 4])))) for at, n_ in marks])
