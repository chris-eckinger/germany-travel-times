# Picture: the usual average beside "when is everybody there?"; with LEAVE_BY=1 beside "how late can you all leave?". python3 weekend_picture.py <folder of weekend_places.py> <prefix of weekend.c> <folder with the country outlines> <picture> City City City
import sys, json, glob, os; TARGET, WHO, OUT, HOUR = sys.argv[4], sys.argv[5:], sys.argv[3], int(os.environ.get('LEAVE', 16))      # LEAVE: 12, 14, 16, 17 or 18; sys.argv = sys.argv[:3]
from weekend_read import *
from scipy.spatial import cKDTree
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
g = [names.index(n) for n in WHO]; come = np.where(friday[:, :, (12, 14, 16, 17, 18).index(HOUR)] < NEVER, friday[:, :, (12, 14, 16, 17, 18).index(HOUR)], 4 * 86400).astype(float); avg = mean[g].mean(0); there = come[g].max(0) / 3600; leave = go[g].min(0) / 3600
clock = lambda h: ('Fri', 'Sat', 'Sun')[int(h // 24)] + f' {int(h % 24)}:{int(round(h % 1 * 60 - .5)):02d}'
for n in ('Frankfurt', 'Hamburg', 'Berlin', 'Cologne', 'Amsterdam', 'Copenhagen', 'Groningen', 'Leipzig'): i = names.index(n); print(f'{n:11s} average {avg[i]:.0f} min, longest {mean[g, i].max():.0f}, all there {clock(there[i])}, first has to leave {clock(leave[i])}; each: ' + ', '.join(f'{a} {clock(come[k, i] / 3600)}' for a, k in zip(WHO, g)))
i = avg.argmin(); print('best average', W[i], round(float(avg[i])), clock(there[i])); s = there <= 24; print('tiles with all there on Friday', round(100 * s.mean(), 1), '%'); near = avg <= avg[i] + 60; print('of tiles within an hour of the best average, all there on Friday:', round(100 * (s & near).sum() / near.sum(), 1), '%')
x, y = np.meshgrid(np.linspace(-1, 17.5, 1000), np.linspace(60, 46, 1250)); far, k = cKDTree(np.c_[W[:, 0] * 111.2, W[:, 1] * 68]).query(np.c_[y.ravel() * 111.2, x.ravel() * 68]); k = k.reshape(x.shape); blank = (far > 14).reshape(x.shape)
def paint(a, v, borders, colours, labels, title, under):
    p = np.array([matplotlib.colors.to_rgb(c) for c in colours])[np.digitize(v, borders, right=True)][k]; p[blank] = matplotlib.colors.to_rgb('#f3f2ee')
    a.imshow(p, extent=(-1, 17.5, 46, 60), aspect=1.64, interpolation='nearest'); a.set_xlim(-1, 17.5); a.set_ylim(46, 60); a.axis('off'); a.set_title(title, fontsize=15, loc='left', color='#0b0b0b', pad=24, weight='bold'); a.text(-1, 60.12, under, fontsize=10.5, color='#52514e', va='bottom')
    for f in glob.glob(OUT + '/*outline*.json'):
        j = json.load(open(f)); rings = []
        def walk(o):
            if isinstance(o, list) and o and isinstance(o[0], list) and o[0] and isinstance(o[0][0], (int, float)): rings.append(np.array([q[:2] for q in o]))
            elif isinstance(o, list): [walk(q) for q in o]
            elif isinstance(o, dict): [walk(q) for q in o.values()]
        walk(j)
        for q in rings: a.plot(q[:, 0], q[:, 1], color='white', lw=.7)
    for n in WHO + [n for n in ('Hamburg', 'Frankfurt', 'Berlin', 'Cologne') if n not in WHO]:
        c = names.index(n); home = n in WHO; a.plot(W[c, 1], W[c, 0], 'o', ms=9 if home else 5, mfc='#0b0b0b' if home else 'white', mec='white' if home else '#0b0b0b', mew=1.5 if home else 1)
        a.annotate(n, (W[c, 1], W[c, 0]), xytext=(7, 5), textcoords='offset points', fontsize=11 if home else 9.5, weight='bold' if home else 'normal', color='#0b0b0b', path_effects=[matplotlib.patheffects.withStroke(linewidth=3, foreground='white')])
    a.legend([plt.Rectangle((0, 0), 1, 1, fc=c) for c in colours], labels, loc='upper center', bbox_to_anchor=(.5, -.01), ncol=4, fontsize=10, frameon=False, handlelength=1.3, columnspacing=1.2)
import matplotlib.patheffects
fig, ax = plt.subplots(1, 2, figsize=(14, 10.4), facecolor='white')
paint(ax[0], avg, [300, 360, 420, 480, 600, 720], ['#08306b', '#1f5fa8', '#4f93cf', '#8dbfe6', '#c3dcf1', '#dfe6ec', '#eeeeec'], ['up to 5 h', 'up to 6 h', 'up to 7 h', 'up to 8 h', 'up to 10 h', 'up to 12 h', 'more'], 'Average time for the group', 'As the map shows it today: Monday to Thursday, all times of day')
if os.environ.get('LEAVE_BY'):                         # the picture of section 20: how late can everybody leave?
    L = load('leave', 3, np.int32)[g][:, :, 1] / 3600; last = L.min(0); hm = lambda h: 'not possible' if h < 0 else f'{int(h)}:{int(h % 1 * 60):02d}'
    for n in ('Frankfurt', 'Hamburg', 'Berlin', 'Cologne', 'Amsterdam', 'Copenhagen'): i = names.index(n); print(f'{n:11s} all there by 22:00 if everybody leaves by {hm(last[i])}: ' + ', '.join(f'{a} {hm(L[k, i])}' for k, a in enumerate(WHO)))
    i = last.argmax(); print('latest of all', W[i], hm(last[i]), 'average', round(float(avg[i])))
    paint(ax[1], -last, [-16, -14, -12, -9, -6], ['#08306b', '#1f5fa8', '#4f93cf', '#8dbfe6', '#c3dcf1', '#eeeeec'], ['16:00 or later', '14:00', '12:00', '9:00', '6:00', 'earlier'], 'How late can you all leave?', 'and still all be there on Friday by 22:00')
else:
    paint(ax[1], there, [22, 24, 30, 36], ['#08306b', '#4f93cf', '#f6c67f', '#fbe3bf', '#eeeeec'], ['Friday by 22:00', 'Friday by midnight', 'in the night, by 6:00', 'Saturday by noon', 'later'], 'When is everybody there?', f'Everyone leaves on Friday at {HOUR}:00 or after')
fig.tight_layout(w_pad=2); fig.savefig(TARGET, dpi=100, pil_kwargs={'quality': 86})
