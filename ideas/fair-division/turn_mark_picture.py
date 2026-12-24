# turn_mark.png: python3 turn_mark_picture.py <folder of prepare.py> turn_mark.png
import numpy as np, sys, matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as p
P, O = sys.argv[1:3]; N = open(P + '/order').read().split(); T = np.fromfile(P + '/times.f32', np.float32).reshape(len(N), -1); st = np.fromfile(P + '/stations.i32', np.int32)
who = ['Rostock', 'Freiburg', 'Koeln', 'Berlin']; g = [N.index(q) for q in who]; show = ['Rostock', 'Freiburg', 'Köln', 'Berlin']; H = T[np.ix_(g, st[g])].copy(); np.fill_diagonal(H, 0); mark = H.mean(1); x = T[g]
m = x.mean(0); a = m.argmin(); b = np.where((x <= mark[:, None]).all(0), m, 1e9).argmin(); s = np.sort(x, 0); sf = m * (1 + ((2 * np.arange(4) - 3) @ s) / (4 * s.sum(0))); f = sf.argmin(); la, lo = np.load(P + '/lat.npy'), np.load(P + '/lon.npy')
t = lambda v: f'{int(round(v))//60} h {int(round(v))%60:02d}'
for n, i in (('best average', a), ('best with all marks kept', b), ('short and fair', f)): print(n, round(float(la[i]), 3), round(float(lo[i]), 3), t(m[i]), [t(v) for v in x[:, i]], 'marks', [t(v) for v in mark])
G, ax = p.subplots(1, 2, figsize=(11, 4.7), dpi=150, sharey=True); G.patch.set_facecolor('#fcfcfb')
for q, i, name in ((ax[0], a, 'Frankfurt'), (ax[1], b, 'Erfurt')):
    q.set_facecolor('#fcfcfb'); y = np.arange(4)[::-1]; q.barh(y, x[:, i], .5, color='#2a78d6'); q.set_xlim(0, 640); q.set_ylim(-.6, 3.6)
    for k in range(4):
        q.plot([mark[k]] * 2, [y[k] - .4, y[k] + .4], color='#0b0b0b', lw=2.5); q.text(10, y[k], t(x[k, i]), va='center', fontsize=13, color='white', weight='bold')
    q.set_yticks(y, show, fontsize=13); q.set_xticks([]); q.tick_params(length=0); [v.set_visible(False) for v in q.spines.values()]; q.set_title(f'{name}   on average {t(m[i])}', loc='left', fontsize=15, weight='bold', color='#0b0b0b')
G.text(.012, .93, 'Two places with almost the same average', fontsize=18, weight='bold', color='#0b0b0b'); G.text(.012, .035, '▎Black line: own average if the four visited each other in turn. In Erfurt everybody travels less than that; in Frankfurt, Rostock and Berlin do not.', fontsize=11, color='#52514e')
G.subplots_adjust(left=.085, right=.99, top=.80, bottom=.1, wspace=.08); G.savefig(O, facecolor=G.get_facecolor())
