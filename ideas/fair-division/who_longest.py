# Who has the longest trip, plain and with strength (section 22)?   python3 who_longest.py <numbers of prepare.py> <picture> Hamburg Koeln Muenchen
import numpy as np, sys; P, TARGET, WHO = sys.argv[1], sys.argv[2], sys.argv[3:]
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt, matplotlib.patheffects as pe; from scipy.spatial import cKDTree
order = open(P + '/order').read().split(); T = np.fromfile(P + '/times.f32', np.float32).reshape(23, -1); la, lo = np.load(P + '/lat.npy'), np.load(P + '/lon.npy'); pop = np.fromfile(P + '/residents.u32', np.uint32)
X = T[[order.index(w) for w in WHO]]; who = X.argmax(0); mean = X.mean(0); more = X.max(0) - mean; show = {'Koeln': 'Köln', 'Muenchen': 'München', 'Nuernberg': 'Nürnberg', 'Muenster': 'Münster'}
near = mean <= mean.min() + 60
for a, m in (('all tiles with residents', np.ones(len(la), bool)), ('up to 1 h above the best average', near)): print(a, ': longest trip up to 45 min above the average in %.0f%%, to 90: %.0f%%, to 150: %.0f%%, more: %.0f%%' % tuple(100 * np.mean(x[m]) for x in (more <= 45, (more > 45) & (more <= 90), (more > 90) & (more <= 150), more > 150)))
for n in ('Kassel', 'Hannover', 'Frankfurt', 'Berlin'): k = T[order.index(n)].argmin(); print(n, X[:, k].round(), 'average', mean[k].round(), 'longest', WHO[who[k]], '+%.0f' % more[k])
gx, gy = np.meshgrid(np.linspace(5.7, 15.2, 900), np.linspace(55.1, 47.2, 1200)); d, k = cKDTree(np.c_[la * 111.2, lo * 70]).query(np.c_[gy.ravel() * 111.2, gx.ravel() * 70]); k, blank = k.reshape(gx.shape), (d > 6).reshape(gx.shape)
base = [np.array(matplotlib.colors.to_rgb(c)) for c in ('#2a78d6', '#eb6834', '#1baf7a', '#eda100')]; even = np.array(matplotlib.colors.to_rgb('#f7f6f2')); step = np.digitize(more, [45, 90, 150], right=True); mix = np.array([0, .3, .62, 1])
def paint(a, colour, title, under):
    p = colour[k]; p[blank] = matplotlib.colors.to_rgb('#d3d6d8'); a.imshow(p, extent=(5.7, 15.2, 47.2, 55.1), aspect=1.59, interpolation='nearest'); a.axis('off'); a.set_title(title, loc='left', fontsize=15, weight='bold', color='#0b0b0b', pad=24); a.text(5.7, 55.17, under, fontsize=10.5, color='#52514e')
    a.set_xlim(5.7, 15.2); a.set_ylim(47.2, 55.1)
    for n in WHO + [n for n in ('Kassel', 'Frankfurt', 'Hannover', 'Berlin') if n not in WHO]:
        c = T[order.index(n)].argmin(); home = n in WHO; a.plot(lo[c], la[c], 'o', ms=10 if home else 5, mfc=base[WHO.index(n)] if home else 'white', mec='#0b0b0b', mew=1.4); a.annotate(show.get(n, n), (lo[c], la[c]), xytext=(8, 5), textcoords='offset points', fontsize=12 if home else 10, weight='bold' if home else 'normal', path_effects=[pe.withStroke(linewidth=3, foreground='white')])
gap = X.max(0) - X.min(0); first = X.argmin(0)
for n in ('Kassel', 'Hannover', 'Frankfurt', 'Berlin'): c = T[order.index(n)].argmin(); print(n, 'shortest', WHO[first[c]], 'gap between shortest and longest %.0f' % gap[c])
print('gap up to 1.5, 3, 4.5 h, more: ' + ', '.join('%.0f%%' % (100 * v) for v in np.bincount(np.digitize(gap, [90, 180, 270], right=True), minlength=4) / len(gap)), '; within 1 h of the best average', ', '.join('%.0f%%' % (100 * v) for v in np.bincount(np.digitize(gap[near], [90, 180, 270], right=True), minlength=4) / near.sum()))
blend = lambda step, person: (1 - mix[step])[:, None] * even + mix[step][:, None] * np.array(base)[person]
patch = lambda c, e='none': plt.Rectangle((0, 0), 1, 1, fc=c, ec=e)
def legend(a, texts, pale):
    h, l = [], []
    for i, w in enumerate(WHO):
        for m, t in zip(mix[1:], texts): h.append(patch((1 - m) * even + m * base[i])); l.append(show.get(w, w) + ': ' + t)
    h.append(patch(even, '#8a8983')); l.append(pale); a.legend(h, l, loc='upper center', bbox_to_anchor=(.5, 0), ncol=3, frameon=False, fontsize=9, columnspacing=1, handlelength=1.3)
fig, ax = plt.subplots(1, 3, figsize=(19.5, 9.4), facecolor='white')
paint(ax[0], np.array(base)[who], 'Who has the longest trip?', 'As in section 5: one colour per person')
ax[0].legend([patch(b) for b in base[:len(WHO)]], [show.get(w, w) for w in WHO], loc='upper center', bbox_to_anchor=(.5, 0), ncol=4, frameon=False, fontsize=11)
paint(ax[1], blend(step, who), 'Who has the longest trip, and by how much?', 'Strong colour = much longer than the average of the group')
legend(ax[1], ('45 min to 1 h 30 more', 'up to 2 h 30 more', 'over 2 h 30 more'), 'nobody over 45 min more')
paint(ax[2], blend(np.digitize(gap, [90, 180, 270], right=True), first), 'Whom does it suit best?', 'Colour of the shortest trip; the paler, the more equal the trips')
legend(ax[2], ('1 h 30 to 3 h apart', '3 h to 4 h 30', 'over 4 h 30'), 'trips at most 1 h 30 apart')
fig.tight_layout(w_pad=2); fig.savefig(TARGET, dpi=100, pil_kwargs={'quality': 86})
