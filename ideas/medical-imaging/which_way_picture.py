"""python3 which_way_picture.py W STATIONS PICTURE.png NAME:TILE:FILE...: Germany coloured by the way one leaves a place (idea 5z), from which_way.c (12 hours each). Ways whose first far station lies in nearly the same direction (15 degrees) count as one."""
from common import *
import re, matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
T = tiles(); N = len(T); w = np.maximum(np.fromfile(S + '/in/population.bin', '<i4', offset=104), 0).astype(float); F = sys.argv[2] + '/'; rd = lambda k, d: np.fromfile(F + k, d); XY = np.c_[rd('latitude_e7', '<i4') * 110.6e-7, rd('longitude_e7', '<i4') * 111.3e-7 * np.cos(np.radians(51))]; off, txt = rd('name_offsets', '<u4'), open(F + 'names_utf8', 'rb').read()
COL = np.array([[int(c[k:k + 2], 16) for k in (1, 3, 5)] for c in ('#2f6fb5', '#e08a1e', '#3a9a6b', '#b8478f', '#8a7a2c', '#6a5acd')]) / 255; REST = np.array([.62, .62, .60])
px = 1.6; r = ((T[:, 0].max() - T[:, 0]) / px).astype(int); c = ((T[:, 1] - T[:, 1].min()) / px).astype(int); shape = (r.max() + 1, c.max() + 1); fig, axes = plt.subplots(1, len(sys.argv) - 4, figsize=(5.2 * (len(sys.argv) - 4), 7.4))
for ax, arg in zip(np.atleast_1d(axes), sys.argv[4:]):
    name, p, f = arg.split(':'); x = np.fromfile(f, '<i4').reshape(-1, N); H = len(x); u, inv = np.unique(x, return_inverse=True); inv = inv.reshape(x.shape); share = np.bincount(inv.ravel(), weights=np.tile(w, H), minlength=len(u)); d = XY[u] - T[int(p)]; b = np.degrees(np.arctan2(d[:, 1], d[:, 0])); lead = np.full(len(u), -1); heads = []
    for k in np.argsort(-share):
        if u[k] < 0: continue
        j = next((h for h in heads if abs((b[h] - b[k] + 180) % 360 - 180) < 15), k); lead[k] = j
        if j == k: heads.append(k)
    tot = {h: share[lead == h].sum() / share.sum() for h in heads}; heads = sorted((h for h in heads if tot[h] >= .02), key=lambda h: -tot[h])[:6]; g = np.full(len(u), 6); [g.__setitem__(lead == h, i) for i, h in enumerate(heads)]; g[u < 0] = 7; way = g[inv]; votes = np.stack([(way == i).sum(0) for i in range(8)]); best = votes.argmax(0); sure = votes.max(0) / H
    short = lambda h: re.split(r',| Hbf| Hauptbahnhof| Bahnhof| \(| Bf', re.sub(r'^S ', '', txt[off[u[h]]:off[u[h] + 1]].decode()))[0]
    print(name, '|', ', '.join(f'{short(h)} {tot[h]:.0%}' for h in heads), '| same way at 11 or 12 of 12 hours:', f'{np.average(sure >= .9, weights=w):.0%} of the residents, at 9 or more {np.average(sure >= .74, weights=w):.0%}; middle {np.median(sure):.2f}')
    img = np.zeros(shape + (3,)); cnt = np.zeros(shape); base = np.vstack([COL, REST, [.93, .93, .92]])[best]; mixw = np.clip((sure - .4) / .6, .15, 1)[:, None]; v = 1 - (1 - base) * mixw
    for q in range(3): np.add.at(img[..., q], (r, c), v[:, q])
    np.add.at(cnt, (r, c), 1); a = np.where(cnt[..., None] > 0, img / np.maximum(cnt, 1)[..., None], 1); ax.imshow(a, interpolation='nearest'); ax.plot(c[int(p)], r[int(p)], 'o', ms=9, mfc='white', mec='black', mew=2); ax.axis('off'); ax.set_title(f'From {name}: which way out?', fontsize=12)
    for i, h in enumerate(heads): ax.text(shape[1] * (.03 if i % 2 == 0 else .53), shape[0] * 1.04 + 26 * (i // 2), f'■ by {short(h)} {tot[h]:.0%}', color=COL[i], fontsize=10.5, fontweight='bold')
plt.tight_layout(); plt.savefig(sys.argv[3], dpi=100, bbox_inches='tight')
