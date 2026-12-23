"""python3 thumb_picture.py W PICTURE.png: the rule of thumb (idea 5zd) against the calculated times: a minute per kilometre, and at each end nothing for a city, 1 h for a town, 1 1/2 h for a small town, 2 h for the country, at each end."""
import sys; OUT = sys.argv[2]
import contextlib, io
with contextlib.redirect_stdout(io.StringIO()): from thumb import *
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
f, ax = plt.subplots(1, 3, figsize=(12.6, 4.6), layout='constrained', sharey=True); END = np.array([120, 90, 60, 0]); ok = (d > 20) & (y < 1000); e = (y - (END[K] + END[L] + d))[ok]; print('error, tenths 1 5 9:', np.quantile(e, [.1, .5, .9]))
for x, (u, v, t) in zip(ax, ((3, 3, 'City to city'), (3, 1, 'City to small town (or back)'), (1, 1, 'Small town to small town'))):
    m = ok & (((K == u) & (L == v)) | ((K == v) & (L == u))); dd, yy = d[m], y[m] / 60; edges = np.arange(20, 640, 40); mid, q = [], []
    for lo in edges:
        s = (dd >= lo) & (dd < lo + 40)
        if s.sum() > 60: mid.append(lo + 20); q.append(np.quantile(yy[s], [.1, .5, .9]))
    q = np.array(q); x.fill_between(mid, q[:, 0], q[:, 2], color='#cfe3f5', lw=0, label='8 of 10 trips'); x.plot(mid, q[:, 1], color='#1f5f99', lw=2.4, label='calculated, middle')
    k = np.array([0, 640]); x.plot(k, (END[u] + END[v] + k) / 60, color='#c2410c', lw=2.4, ls='--', label='rule of thumb'); a = (END[u] + END[v]) / 60; x.set_title(f'{t}:  ' + (f'{a:g} h + ' if a else '') + '1 min per km', fontsize=11, weight='bold'); g = np.abs(yy * 60 - END[u] - END[v] - dd) / (yy * 60); print(t, m.sum(), 'middle error', f'{np.median(g):.0%}', 'within a quarter', f'{(g <= .25).mean():.0%}')
    x.set_xlim(0, 640); x.set_ylim(0, 15); x.set_xlabel('km as the crow flies'); x.spines[['top', 'right']].set_visible(False); x.grid(axis='y', color='#eee')
ax[0].set_ylabel('hours, door to door'); ax[0].legend(frameon=False, loc='upper left'); f.savefig(OUT, dpi=105)
