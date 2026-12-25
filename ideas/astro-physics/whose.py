# whose.py FOLDER : several goals of the same kind (offices, airports): which is quickest from a tile, and does the answer hold all day?
import numpy as np, sys
H = np.fromfile(sys.argv[1] + '/out/ref0e', '<u2').reshape(-1, 19989, 24).astype('f4'); D = np.zeros(24); D[6:22] = 1/16
r = np.random.default_rng(3); print(H.shape, 'no connection', (H >= 1440).mean().round(4))
for n in (2, 3, 5):
    out = []
    for _ in range(300):
        X = H[r.choice(len(H), n, False)]; A = X @ D; s = np.sort(A, 0); win = A.argmin(0); ok = s[0] < 360
        same = (X[:, :, 6:22].argmin(0) == win[:, None]).mean(1)[ok]; gap = (s[1] - s[0])[ok]; loss = (np.take_along_axis(A, win[None], 0)[0] - (X.min(0) @ D))[ok]
        out.append((ok.mean(), (gap <= 10).mean(), (gap <= 30).mean(), (gap <= 60).mean(), (same == 1).mean(), (same < .75).mean(), (same[gap > 30] == 1).mean(), (same[(gap <= 10)] < .75).mean(), np.median(loss), (loss > 10).mean()))
    print(n, 'goals: ' + ', '.join(f'{k} {100*v:.0f}%' for k, v in zip(('counted', 'gap<=10', 'gap<=30', 'gap<=60', 'same goal all 16 h', 'under 12 of 16 h', 'same all day when gap>30', 'flips when gap<=10'), np.mean(out, 0))), '| loss min', np.mean(out, 0)[8].round(1), 'loss>10:', (100*np.mean(out, 0)[9]).round(0))
