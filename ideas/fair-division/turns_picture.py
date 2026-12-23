# The picture turns.png: ten members in two regions, five meetings, three ways to choose the city.   python3 turns_picture.py <numbers with list.f32> ../../docs/lists.json turns.png
import numpy as np, sys, json, matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
P = sys.argv[1]; c = json.load(open(sys.argv[2]))['lists'][0]['places']; names = [q['name'] for q in c]; T = np.fromfile(P + '/list.f32', np.float32).reshape(49, -1); la, lo = np.load(P + '/lat.npy'), np.load(P + '/lon.npy')
C = np.stack([T[:, np.hypot((la - q['latitude']) * 111.2, (lo - q['longitude']) * 70).argmin()] for q in c], 1)
west, east = ['Köln', 'Bonn', 'Düsseldorf', 'Dortmund', 'Bochum', 'Siegen'], ['Berlin', 'Potsdam', 'Frankfurt (Oder)', 'Halle']; who = west + east; X = C[[names.index(w) for w in who]]
fair = lambda M: (lambda s, n: (M.mean(0) * (1 + (2 * np.arange(1, n + 1) - n - 1) @ s / (n * s.sum(0)))).argmin())(np.sort(M, 0), len(M))
a, m, w, e = X.mean(0).argmin(), fair(X), fair(X[:6]), fair(X[6:]); plans = (('Always the lowest average', [a] * 5), ('Always the fairest middle', [m] * 5), ('Turns: 3 here, 2 there', [w, e, w, e, w]))
ink, soft, ground = '#0b0b0b', '#52514e', '#fcfcfb'; steps = ((60, '#86b6ef'), (120, '#b7d3f6'), (240, '#f0efec'), (9e9, '#f3b48f')); hm = lambda t: f'{round(t)//60}:{round(t)%60:02d}'
fig = plt.figure(figsize=(10, 6.6), facecolor=ground); ax = fig.add_axes([0, 0, 1, 1]); ax.set(xlim=(0, 100), ylim=(0, 66)); ax.axis('off')
ax.text(3, 62, 'Five meetings a year: who has to travel?', fontsize=17, weight='bold', color=ink); ax.text(3, 59, 'Ten members, six in the west, four in the east. One column per meeting, travel time in hours.', fontsize=10, color=soft)
for i, n in enumerate(who): ax.text(17, 46.6 - i * 3.4 - (1.5 if i > 5 else 0), n, ha='right', va='center', fontsize=10.5, color=ink)
for k, (title, plan) in enumerate(plans):
    x = 19 + k * 27; M = X[:, plan]; ax.text(x, 54.6, title, fontsize=11.5, weight='bold', color=ink); print(title, [names[j] for j in plan], M.mean().round(), M.mean(1).round(), (M <= 120).sum(1))
    for d, j in enumerate(plan):
        if len(set(plan)) > 1: ax.text(x + d * 5 + 2.4, 50.2 if d % 2 == 0 else 52, names[j], ha='center', fontsize=8.5, color=soft)
        for i in range(10):
            y = 46.6 - i * 3.4 - (1.5 if i > 5 else 0); ax.add_patch(plt.Rectangle((x + d * 5, y - 1.5), 4.7, 3, color=next(c for t, c in steps if M[i, d] <= t))); ax.text(x + d * 5 + 2.35, y, hm(M[i, d]), ha='center', va='center', fontsize=8.5, color=ink)
    if len(set(plan)) == 1: ax.text(x + 12.3, 50.2, 'every time in ' + names[plan[0]], ha='center', fontsize=8.5, color=soft)
    near = (M <= 120).sum(1); ax.text(x, 9.7, f'average trip {hm(M.mean())} h', fontsize=10, color=ink); ax.text(x, 7.2, f'{(near == 0).sum()} of 10 never have a meeting within 2 h', fontsize=9, color=ink)
for i, (label, (_, col)) in enumerate(zip(('up to 1 h', 'up to 2 h', 'up to 4 h', 'over 4 h'), steps)): ax.add_patch(plt.Rectangle((19 + i * 14, 2), 2.6, 1.8, color=col, ec='#c9c8c3', lw=.5)); ax.text(22.3 + i * 14, 2.9, label, va='center', fontsize=9.5, color=soft)
fig.savefig(sys.argv[3], dpi=140, facecolor=ground)
