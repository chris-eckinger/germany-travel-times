# which_limit.py FOLDER : everybody has a longest trip; loosen one limit at a time, as physicists leave out one cut at a time.
# FOLDER/out/ref0e: 47 places x 19,989 tiles (every 81st) x 24 hours, u16 minutes.
import numpy as np, sys
D = np.zeros(24); D[6:22] = 1 / 16; T = np.fromfile(sys.argv[1] + '/out/ref0e', '<u2').reshape(-1, 19989, 24).astype('f4') @ D
r = np.random.default_rng(5); print(T.shape)
for n in (3, 4, 6):
    for label, choice in (('limits 3 to 6 h at random', (180, 240, 300, 360)), ('one 2 h 30, the others 5 h', None)):
        none, some = [], []
        for _ in range(1000):
            X = T[r.choice(len(T), n, False)]; L = (r.choice(choice, n) if choice else np.r_[150, np.full(n - 1, 300)]).astype(float)
            over = X - L[:, None]; ok = over <= 0; count = ok.sum(0); alone = np.array([(count - ok[i] == n - 1) for i in range(n)])      # alone[i]: all others keep theirs
            tight = L == L.min()
            if not (count == n).any():
                need = np.array([over[i][alone[i]].min() if alone[i].any() else np.inf for i in range(n)]); i = need.argmin()
                spread = np.sort(need)
                none.append((need[i] <= 30, need[i] <= 60, np.isfinite(need[i]), tight[i], np.isfinite(need).sum(), spread[1] - spread[0] if np.isfinite(spread[1]) else np.inf))
            else:
                now = (count == n).sum(); more = np.array([(alone[i] & (over[i] <= 30)).sum() / now for i in range(n)]); i = more.argmax(); s = np.sort(more)
                drop = np.array([alone[i].sum() / now for i in range(n)])
                some.append((tight[i], more[i], s[-2], s[0], drop.argmax() == i, tight.mean()))
        a, b = np.array(none, float).reshape(-1, 6), np.array(some, float).reshape(-1, 6)
        f = a[a[:, 2] == 1]
        print(f'{n} places, {label}: nothing fits in {len(a)/10:.0f}%. Of these one limit alone solves it in {100*a[:,2].mean():.0f}%, with up to 30 min in {100*a[:,0].mean():.0f}%, up to 60 min in {100*a[:,1].mean():.0f}%; the cheapest is (one of) the tightest in {100*f[:,3].mean():.0f}%; second cheapest costs {np.median(f[:,5]):.0f} min more (middle)')
        print(f'   something fits: half an hour more for the best one multiplies the area by {np.median(b[:,1]):.2f}, for the second by {np.median(b[:,2]):.2f}, for the worst by {np.median(b[:,3]):.2f}; the best is (one of) the tightest in {100*b[:,0].mean():.0f}% (by chance {100*b[:,5].mean():.0f}%); same one as when a limit is left out altogether in {100*b[:,4].mean():.0f}%')
