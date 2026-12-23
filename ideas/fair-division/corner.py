# The worst case of section 28: the large groups all come from one corner of the country.   python3 corner.py <numbers with list.f32>
import numpy as np, sys; P = sys.argv[1]; T = np.fromfile(P + '/list.f32', np.float32).reshape(49, -1); la, lo = np.load(P + '/lat.npy'), np.load(P + '/lon.npy'); home = T.argmin(1); keep = np.arange(0, T.shape[1], 9); T = T[:, keep]
hy, hx = la[home] * 111.2, lo[home] * 70; y, x = la[keep] * 111.2, lo[keep] * 70
for many, times in ((5, 5), (10, 3), (10, 5), (15, 3)):
    out = []
    for c in range(49):
        near = np.argsort(np.hypot(hy - hy[c], hx - hx[c]))[:many]; w = np.ones(49); w[near] = times; m = w @ T / w.sum(); a, b = T.mean(0).argmin(), m.argmin(); out.append((m[a] - m[b], np.hypot(y[a] - y[b], x[a] - x[b]), w[near].sum() / w.sum()))
    o = np.array(out); print(f'49 places, {many} neighbouring ones with {times} people, the others 1 ({100*o[0,2]:.0f}% of all): without numbers {np.median(o[:,0]):.0f} min worse (middle), over 10 in {100*np.mean(o[:,0]>10):.0f}%, worst {o[:,0].max():.0f}')
