# The pixel in the middle for inhabited tiles, on the page that loads by region: zoomed out it holds one tile per cell of resolution 7 and paints that cell.
#     python3 middle-on-regions.py FOLDER HOURS PLACE FIRST_TILE SOUTH NORTH      as stand-in.py; add the word most to let the tile with most residents stand for its cell
import sys, struct
import numpy as np
folder, hours, place, start, south, north = sys.argv[1], sys.argv[2], *map(int, sys.argv[3:5]), *map(float, sys.argv[5:7])
raw = np.memmap(folder + '/tiles.bin', np.uint8); head = raw[:464].tobytes()
def stream(i): c, o = struct.unpack_from('<II', head, 64 + 40 * i + 28); return np.frombuffer(raw[o:o + 4 * c].tobytes(), np.int32) / 1e7
lat, lon = stream(0), stream(1); N = len(lat); keep = np.flatnonzero((np.arange(N) >= start) & (lat > south) & (lat < north)); lat, lon = lat[keep], lon[keep]
P = np.fromfile(folder + '/residents.bin', np.int32)[keep]; fine = np.fromfile(folder + '/fine.bin', np.uint8)[keep]; rank = np.fromfile(folder + '/crank.bin', np.float64)[keep]; _, cell = np.unique(np.fromfile(folder + '/c7.bin', np.int32)[keep], return_inverse=True)
v = np.memmap(hours, np.uint16).reshape(-1, N, 24)[place][keep][:, 6:22].mean(1); B = np.array([15, 30, 40, 50, 60, 90, 120, 180, 240, 300, 360, 480, 720, 1080, 1440]); s = np.digitize(v, B); W = P / P.sum(); area = np.where(fine, 1 / 7, 1.)
y = np.degrees(np.log(np.tan(np.pi / 4 + np.radians(lat) / 2))); wide, tall = np.ptp(lon) * 1.05, np.ptp(y) * 1.05; middle = np.cos(np.radians((lat.min() + lat.max()) / 2))
FIRST = np.lexsort((rank, cell)); MOST = np.lexsort((rank, -P, cell)); o = MOST if sys.argv[7:] == ['most'] else FIRST; pick = o[np.unique(cell[o], return_index=True)[1]]
def centre(x): return np.bincount(cell, x * area) / np.bincount(cell, area)
cx, cy = centre(lon), centre(y)      # the middle of the cell, near enough
def stamp(size):
    angle = np.radians(60 * np.arange(6) + 40); across, down = size * np.cos(angle), size * np.sin(angle); part = np.linspace(0, 1, 201)[:, None]; ax = (across * (1 - part) + np.roll(across, -1) * part).ravel(); dn = (down * (1 - part) + np.roll(down, -1) * part).ravel(); rows = []
    for row in range(int(np.ceil(down.min() - .75)), int(np.floor(down.max() + .75)) + 1):
        near = np.abs(dn - np.clip(row, down.min(), down.max())) <= .5; f, t = round(ax[near].min() - .75), round(ax[near].max() + .75); rows.append((row, f, max(f + 1, t)))
    return rows
for name, across, high, sharp in (('computer', 1200, 850, 1), ('phone', 390, 700, 2), ('three times as wide a view, computer', 400, 283, 1)):
    points = min(across / wide, high / tall); scale = points * sharp; at = lambda a, b: (np.round((y.max() - b) * scale).astype(int) + 6) * w + np.round((a - lon.min()) * scale).astype(int) + 6
    w, h = int(np.ptp(lon) * scale) + 14, int(np.ptp(y) * scale) + 14; level = 7 if .0132 * points < 1.9 else 8; seen = np.full(w * h, -1, np.int64); here = at(cx, cy)
    for row, f, t in stamp(1.405 / 111.32 / middle * scale):
        for dx in range(f, t): np.maximum.at(seen, here + row * w + dx, np.arange(len(pick)))
    top = np.full(w * h, -1, np.int64); who = np.flatnonzero(P[pick] >= 20); np.maximum.at(top, here[who], np.digitize(P[pick][who], (100, 300)).astype(np.int64) * len(pick) + who); mid = np.where(top >= 0, top % len(pick), seen); tiles = at(lon, y)
    print('%s, %.2f km per pixel, the page loads resolution %d' % (name, 111.32 * middle / scale, level), end='')
    for label, m in (('as now', seen), ('middle pixel', mid)): d = s[pick[m[tiles]]] == s; land = m >= 0; print(' | %s: residents %.1f%%, within 2 h looks %.2f of the truth' % (label, 100 * W[d].sum(), (land & (v[pick[np.maximum(m, 0)]] < 120)).sum() / land.sum() / (area[v < 120].sum() / area.sum())), end='')
    print(flush=True)
