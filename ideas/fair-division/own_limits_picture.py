# "Hamburg at most 3 h": the average, and how many can manage it (section 27).   python3 own_limits_picture.py <numbers of prepare.py> <picture>
import numpy as np, sys; P, TARGET = sys.argv[1:3]
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt, matplotlib.patheffects as pe; from matplotlib.colors import to_rgb; from scipy.spatial import cKDTree
WHO, LIMIT = ('Hamburg', 'Koeln', 'Muenchen'), (180, 330, 330); show = {'Koeln': 'Köln', 'Muenchen': 'München'}
order = open(P + '/order').read().split(); T = np.fromfile(P + '/times.f32', np.float32).reshape(23, -1); la, lo = np.load(P + '/lat.npy'), np.load(P + '/lon.npy')
X = T[[order.index(w) for w in WHO]]; mean = X.mean(0); can = (X <= np.array(LIMIT)[:, None]).sum(0); inside = can == len(WHO)
# the page's colours from two hours on (docs/settings.js), pale to strong inside each range
mix = lambda a, b, n: [tuple(np.array(to_rgb(a)) + (np.array(to_rgb(b)) - to_rgb(a)) * i / (n - 1)) for i in range(n)]
borders = [120, 180, 240, 300, 360]; colours = np.array([to_rgb('#d47800')] + mix('#ffbdb3', '#42000b', 4) + [to_rgb('#dcc6f7')]); COUNT = np.array([to_rgb(c) for c in ('#e4e3de', '#bcd9d6', '#5fa8a1', '#00302e')])   # nobody ... everybody: one hue, darker = more
gx, gy = np.meshgrid(np.linspace(5.7, 15.2, 900), np.linspace(55.1, 47.2, 1200)); d, k = cKDTree(np.c_[la * 111.2, lo * 70]).query(np.c_[gy.ravel() * 111.2, gx.ravel() * 70]); k, blank = k.reshape(gx.shape), (d > 6).reshape(gx.shape)
h = lambda m: f'{int(round(m)) // 60} h {int(round(m)) % 60:02d}'
fig, ax = plt.subplots(1, 2, figsize=(13, 10.2), facecolor='white')
for a, c, title, under in ((ax[0], colours[np.digitize(mean, borders, right=True)], 'Average of all three', 'Does not say who can manage the trip'), (ax[1], COUNT[can], 'How many can manage it?', 'Hamburg at most 3 h, Köln and München at most 5 h 30')):
    p = c[k]; p[blank] = 1
    if a is ax[1]:      # the few places for everybody are drawn a little larger, or they vanish at this size
        from scipy.ndimage import maximum_filter
        big = maximum_filter(inside[k] & ~blank, 5); p[big] = COUNT[3]
    a.imshow(p, extent=(5.7, 15.2, 47.2, 55.1), aspect=1.59, interpolation='nearest'); a.axis('off'); a.set_xlim(5.7, 15.2); a.set_ylim(47.2, 55.1)
    a.set_title(title, loc='left', fontsize=16, weight='bold', color='#0b0b0b', pad=26); a.text(5.7, 55.22, under, fontsize=11, color='#52514e')
    for n in WHO + ('Frankfurt', 'Hannover', 'Kassel'):
        t = T[order.index(n)].argmin()
        if n in WHO or a is ax[0]: a.plot(lo[t], la[t], 'o', ms=9 if n in WHO else 4, mfc='#0b0b0b' if n in WHO else 'white', mec='#0b0b0b', mew=1.4)
        text = show.get(n, n) + ('' if n in WHO else '\n' + ' / '.join(h(v) for v in X[:, t]))
        a.annotate(text, (lo[t], la[t]), xytext=(8, 5), textcoords='offset points', fontsize=12 if n in WHO else 10, weight='bold' if n in WHO else 'normal', color='#0b0b0b', path_effects=[pe.withStroke(linewidth=3, foreground='white')])
f = lambda c: plt.Rectangle((0, 0), 1, 1, fc=c)
ax[0].legend([f(c) for c in colours], ('up to 2 h', '2 to 3 h', '3 to 4 h', '4 to 5 h', '5 to 6 h', 'over 6 h'), loc='upper center', bbox_to_anchor=(.5, 0), ncol=3, frameon=False, fontsize=11)
ax[1].legend([f(c) for c in COUNT[::-1]], ('everybody', 'two of three', 'one of three', 'nobody'), loc='upper center', bbox_to_anchor=(.5, 0), ncol=2, frameon=False, fontsize=11)
fig.text(.5, .008, 'Numbers: trips from Hamburg / Köln / München', ha='center', fontsize=11, color='#52514e'); fig.tight_layout(rect=(0, .035, 1, .985)); fig.savefig(TARGET, dpi=100, pil_kwargs={'quality': 86})
for n in ('Frankfurt', 'Hannover', 'Kassel'): t = T[order.index(n)].argmin(); print(n, X[:, t].round(), 'average', mean[t].round())
m = np.where(inside, mean, 9e9).argmin(); print('tiles for everybody', inside.sum(), 'of', len(la), '; best of them', X[:, m].round(), '%.2f %.2f' % (la[m], lo[m]), '; two of three %.0f%%, one %.0f%%, nobody %.0f%%' % tuple(100 * np.mean(can == q) for q in (2, 1, 0)))
