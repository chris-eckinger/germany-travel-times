# Ten known places, and homes with the same colour but other numbers of people: python3 people_read.py <folder of prepare.py> <folder of people.c>
import numpy as np, sys
P, F = sys.argv[1:3]; homes = np.load(F + '/homes.npy'); R = np.empty((len(homes), 4))
for p in range(4): R[p::4] = np.fromfile(f'{F}/r.{p}', np.float32).reshape(-1, 4)
NAMES = 'Berlin Alexanderplatz|Berlin-Kladow|Munich Marienplatz|Dachau|Cologne cathedral|Bad Homburg|Goettingen|Garmisch|Rothenburg o.d.T.|Wacken'.split('|')
for n, row in zip(NAMES, R): print(f'{n:24s} within 30, 45, 60, 90 min:', *(f'{v:10,.0f}' for v in row))
names = open(P + '/order').read().split(); T = np.fromfile(P + '/times.f32', np.float32).reshape(len(names), -1)[:, homes]; la, lo = np.load(P + '/lat.npy')[homes], np.load(P + '/lon.npy')[homes]
rank = lambda v: v.argsort().argsort()
for g, group in enumerate((['Frankfurt'], ['Muenchen'], ['Frankfurt', 'Darmstadt', 'Mainz'])):
    own = slice(10 + 150 * g, 160 + 150 * g); t, people = T[[names.index(n) for n in group]].mean(0)[own], R[own, 2]
    print('+'.join(group), f'rank agreement of time and people within an hour {np.corrcoef(rank(t), rank(people))[0, 1]:.2f}')
    for a in (30, 40, 50, 60):
        k = (t >= a) & (t < a + 10)
        if k.sum() > 7: low, mid, high = np.percentile(people[k], [10, 50, 90]); print(f'  {a}-{a+10} min: {k.sum():3d} homes, people 10% {low:,.0f}, middle {mid:,.0f}, 90% {high:,.0f}, factor {high/low:.1f}')
    pairs = [(abs(np.log(people[i] / people[j])), i, j) for i in range(150) for j in range(i) if abs(t[i] - t[j]) < 2 and 35 < t[i] < 65]
    for f, i, j in sorted(pairs, reverse=True)[:3]: print('  pair:', *(f'{t[x]:.0f} min, {people[x]:,.0f} people at {la[own][x]:.3f},{lo[own][x]:.3f};' for x in (i, j)))
