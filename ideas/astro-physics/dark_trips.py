"""dark_trips.py FOLDER : from 47 places (weekday, every 81st German tile): quickest tile with a dark sky, leaving 18-19 h; and home again, leaving 23-24 h.
FOLDER/out/ref0e = from the place, ref1e = to the place (hour of departure), out/glow.npz, in/tiles.bin"""
import sys, struct, numpy as np
S = sys.argv[1]; b = open(S + '/in/tiles.bin', 'rb').read(); o = {}
for e in range(struct.unpack_from('<I', b, 12)[0]):
    a = 64 + 40 * e; nm = b[a:a+24].rstrip(b'\0').decode(); k, c, f, s = struct.unpack_from('<4I', b, a + 24)
    if 'e7' in nm: o[nm] = np.frombuffer(b, '<i4', c, f)[::81] / 1e7
la, lo = o['latitude_e7'], o['longitude_e7']; V = np.load(S + '/out/glow.npz')['V']
R, a0, o0 = 6371., np.radians(50.), np.radians(8.); a, q = np.radians(la), np.radians(lo) - o0; k = np.sqrt(2 / (1 + np.sin(a0) * np.sin(a) + np.cos(a0) * np.cos(a) * np.cos(q)))
v = V[(R * k * (np.cos(a0) * np.sin(a) - np.sin(a0) * np.cos(a) * np.cos(q)) + 700).astype(int), (R * k * np.cos(a) * np.sin(q) + 700).astype(int)]
T0, T1 = (np.fromfile(S + f'/out/ref{d}e', '<u2').reshape(-1, len(la), 24).astype('f4') for d in (0, 1))
print('sample tiles', len(la), 'dark (<87):', round(100 * (v < 87).mean(), 1), '% ; very dark (<44):', round(100 * (v < 44).mean(), 1), '%')
home = T0.mean(2).argmin(1); print('typical minutes out 18 h, all tiles', np.median(T0[:, :, 18]), 'home 23 h', np.median(T1[:, :, 23]))
rows = []
for limit in (87, 44):
    dark = np.flatnonzero(v < limit); out, back = T0[:, dark, 18], T1[:, dark, 23]
    i = out.argmin(1); r = np.arange(len(i)); s = (out + back).argmin(1)
    print(f'limit {limit}: quickest dark tile, minutes: median {np.median(out[r, i]):.0f}, quarter {np.percentile(out[r, i], [25, 75])}; home from there {np.median(back[r, i]):.0f}; home within 3 h {np.mean(back[r, i] < 180)*100:.0f} % of places; best there and back {np.median((out + back)[r, s]):.0f} = {np.median(out[r, s]):.0f} + {np.median(back[r, s]):.0f}; back within 3 h {np.mean(back[r, s] < 180)*100:.0f} %')
    C = dict(Hamburg=(53.55, 10), Koeln=(50.94, 6.96), Muenchen=(48.14, 11.58), Berlin=(52.52, 13.40), Frankfurt=(50.11, 8.68), Leipzig=(51.34, 12.37), Stuttgart=(48.78, 9.18), Dortmund=(51.51, 7.47))
    for n, (Y, X) in C.items():
        d = np.hypot((la[home] - Y) * 111, (lo[home] - X) * 70); p = d.argmin()
        if d[p] > 15: continue
        g, m = dark[i[p]], dark[s[p]]; print(f'  {n} (sky {v[home[p]]:.0f}): quickest out {out[p, i[p]]:.0f} min at {la[g]:.2f},{lo[g]:.2f} (sky {v[g]:.0f}), home {back[p, i[p]]:.0f}; best both ways {out[p, s[p]]:.0f}+{back[p, s[p]]:.0f} at {la[m]:.2f},{lo[m]:.2f} (sky {v[m]:.0f})')
