# Pictures and examples for four cities. python3 pictures.py <folder with times.f32, residents.u32, lat.npy, lon.npy, order>
import numpy as np, sys, matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
S = sys.argv[1]; names = open(S + '/order').read().split(); pop = np.fromfile(S + '/residents.u32', np.uint32); N = len(pop)
M = np.fromfile(S + '/times.f32', np.float32).reshape(len(names), N); lat, lon = np.load(S + '/lat.npy'), np.load(S + '/lon.npy')
who = ['Hamburg', 'Berlin', 'Koeln', 'Muenchen']; T = M[[names.index(x) for x in who]]; n = len(who)
def fair(T, w=None):
    w = np.ones(len(T)) / len(T) if w is None else np.array(w) / sum(w); m = (w[:, None] * T).sum(0)
    return m, m + sum(w[i] * w[j] * np.abs(T[i] - T[j]) for i in range(len(T)) for j in range(i))
def tell(label, T, k): m, f = fair(T[:, [k]]); print(f'{label}: {lat[k]:.3f},{lon[k]:.3f} average {m[0]:.0f}, fairness {100 * (2 - f[0] / m[0]):.0f}%, times', T[:, k].round().astype(int))
m, f = fair(T); G = 100 * (2 - f / m); best = m.min()
tell('best average', T, m.argmin()); tell('short and fair', T, f.argmin())
for low in (80, 90, 95): s = G >= low; print(f'fairness >= {low}%: {100 * pop[s].sum() / pop.sum():.1f}% of residents; of these more than 1 h / 2 h above the best average: {100 * pop[s & (m > best + 60)].sum() / pop[s].sum():.0f}% / {100 * pop[s & (m > best + 120)].sum() / pop[s].sum():.0f}%')
order = np.argsort(T.sum(0)); K = np.empty((0, n), np.float32)
for part in np.array_split(order, 400):
    x = T[:, part].T; ok = np.ones(len(x), bool)
    if len(K): ok = ~(K[None] <= x[:, None]).all(2).any(1)
    for y in x[ok]:
        if not (len(K) and (K <= y).all(1).any()): K = np.vstack([K, y])
gain = np.zeros(N, np.float32)
for part in np.array_split(np.arange(N), 400): gain[part] = np.maximum(0, (T[:, part].T[:, None] - K[None]).min(2).max(1))
print('tiles nothing beats for everybody:', len(K)); 
for limit in (10, 30, 60): print(f'  everybody at most {limit} min quicker elsewhere: {100 * pop[gain <= limit].sum() / pop.sum():.1f}% of residents')
print('  largest groups of such places (within 10 min), by half degree:'); s = gain <= 10; key = np.stack([np.round(lat[s] * 2) / 2, np.round(lon[s] * 2) / 2], 1); u, c = np.unique(key, axis=0, return_counts=True); print(u[np.argsort(-c)][:14].tolist(), np.sort(c)[::-1][:14])
total = np.zeros((n, 1), np.float32)
print('six meetings looking back:')
for i in range(6): k = fair(T + total)[1].argmin(); tell('  meeting %d' % (i + 1), T, k); total = total + T[:, [k]]
print('  travelled per meeting', (total[:, 0] / 6).round().astype(int))
last = T[:, [m.argmin()]]; m2, f2 = fair((T + last) / 2)
L = M[[names.index(x) for x in ('Frankfurt', 'Darmstadt', 'Hamburg')]]
for label, w in (('equal weights', (1, 1, 1)), ('5, 5 and a quarter trip a week', (5, 5, .25))): a = fair(L, w)[0]; k = a.argmin(); print('living,', label, f'{lat[k]:.3f},{lon[k]:.3f}', L[:, k].round().astype(int), 'hours a week, both ways', round(float((L[:, k] * np.array((5, 5, .25))).sum() * 2 / 60), 1))
fig, ax = plt.subplots(1, 4, figsize=(16, 6.2)); P = dict(s=.25, linewidths=0, rasterized=True)
def draw(a, colours, title, legend):
    a.scatter(lon, lat, c=colours, **P); a.set_aspect(1.55); a.axis('off'); a.set_title(title, fontsize=11)
    for name, colour in legend: a.scatter([], [], c=[colour], s=40, label=name, marker='h')
    a.legend(loc='lower center', bbox_to_anchor=(.5, -.2), ncol=2, fontsize=8, frameon=False)
    for i, x in enumerate(who): j = T[i].argmin(); a.plot(lon[j], lat[j], 'o', ms=5, mfc='white', mec='black'); a.annotate(x, (lon[j], lat[j]), xytext=(4, 4), textcoords='offset points', fontsize=8)
def steps(v, borders, colours): return np.array(matplotlib.colors.to_rgba_array(colours))[np.digitize(v, borders)]
C = ['#17375e', '#4f81bd', '#a9c4e4', '#e6e6e6']
draw(ax[0], steps(m, [210, 240, 300], C), 'Average time', list(zip(['up to 3 h 30', 'up to 4 h', 'up to 5 h', 'more'], C)))
draw(ax[1], steps(gain, [10, 30, 60], C), 'Is there a place that is quicker for everybody?', list(zip(['no, or by up to 10 min', 'by up to 30 min', 'by up to 1 h', 'by more'], C)))
W = ['#d95f02', '#7570b3', '#1b9e77', '#e6ab02']
draw(ax[2], np.array(matplotlib.colors.to_rgba_array(W))[T.argmax(0)], 'Who has the longest trip?', list(zip(who, W)))
draw(ax[3], steps(f2, [210, 240, 300], C), 'After a meeting in Berlin: short and fair for both together', list(zip(['up to 3 h 30', 'up to 4 h', 'up to 5 h', 'more'], C)))
fig.savefig(sys.argv[2], dpi=110, bbox_inches='tight', pil_kwargs={'quality': 85})
