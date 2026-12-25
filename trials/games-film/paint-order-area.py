# Paint order by residents (paint-order.py): other countries, the screens as the page sees them, and the price: does the well reached area look larger than it is?
#     python3 paint-order-area.py INPUTS HOURS PLACE FIRST_TILE SOUTH NORTH [PICTURE]      INPUTS: folder with tiles.bin, residents.bin, fine.bin; HOURS: from hours.c; PLACE: its number there; only tiles from FIRST_TILE on between these latitudes
import sys
import struct
import numpy as np
folder, hours, place, start, south, north = sys.argv[1], sys.argv[2], *map(int, sys.argv[3:5]), *map(float, sys.argv[5:7])
raw = np.memmap(folder + '/tiles.bin', np.uint8); head = raw[:64 + 400].tobytes()
def stream(want):
    for i in range(struct.unpack_from('<I', head, 12)[0]):
        a = 64 + 40 * i
        if head[a:a + 24].rstrip(b'\0').decode() == want: c, o = struct.unpack_from('<II', head, a + 28); return np.frombuffer(raw[o:o + 4 * c].tobytes(), np.int32)
lat, lon = stream('latitude_e7') / 1e7, stream('longitude_e7') / 1e7; N = len(lat); keep = np.flatnonzero((np.arange(N) >= start) & (lat > south) & (lat < north)); lat, lon = lat[keep], lon[keep]; n = len(keep)
people, fine = np.fromfile(folder + '/residents.bin', np.int32)[keep], np.fromfile(folder + '/fine.bin', np.uint8)[keep]; value = np.memmap(hours, np.uint16).reshape(-1, N, 24)[place][keep][:, 6:22].mean(1)
borders = np.array([15, 30, 40, 50, 60, 90, 120, 180, 240, 300, 360, 480, 720, 1080, 1440]); step = np.digitize(value, borders); W = people / people.sum()
y = np.degrees(np.log(np.tan(np.pi / 4 + np.radians(lat) / 2))); wide, tall = np.ptp(lon) * 1.05, np.ptp(y) * 1.05; middle = np.cos(np.radians((lat.min() + lat.max()) / 2)); area = np.where(fine, 1 / 7, 1.)
print('%d tiles, %.1f million residents, %d small tiles' % (n, people.sum() / 1e6, fine.sum()))
def stamp(size):
    angle = np.radians(60 * np.arange(6) + 20); across, down = size * np.cos(angle), size * np.sin(angle); part = np.linspace(0, 1, 201)[:, None]; ax = (across * (1 - part) + np.roll(across, -1) * part).ravel(); dn = (down * (1 - part) + np.roll(down, -1) * part).ravel(); rows = []
    for row in range(int(np.ceil(down.min() - .75)), int(np.floor(down.max() + .75)) + 1):
        near = np.abs(dn - np.clip(row, down.min(), down.max())) <= .5; f, t = round(ax[near].min() - .75), round(ax[near].max() + .75); rows.append((row, f, max(f + 1, t)))
    return rows
orders = {'as now': np.arange(n), 'four passes': np.argsort(np.digitize(people, (20, 100, 300)), kind='stable')}; orders['centres'] = None; limits = (30, 60, 120, 360); true = [100 * area[value < m].sum() / area.sum() for m in limits]
print('share of the land reached within 30/60/120/360 min, true: ' + ' / '.join('%.2f' % v for v in true) + '%')
for name, across, high, sharp in (('computer 1200 x 850', 1200, 850, 1), ('phone 390 x 700, canvas (2 pixels per point)', 390, 700, 2), ('phone 390 x 700, 3 pixels per point', 390, 700, 3)):
    scale = min(across / wide, high / tall) * sharp; X, Y = np.round((lon - lon.min()) * scale).astype(int) + 4, np.round((y.max() - y) * scale).astype(int) + 4; w, h = X.max() + 8, Y.max() + 8; here = Y * w + X
    ground = (np.cos(2 * np.arctan(np.exp(np.radians(y.max() - (np.arange(h) - 4) / scale))) - np.pi / 2) ** 2)[:, None] * np.ones(w); print(name + ', %.2f km per pixel' % (111.32 * middle / scale))
    for order_name, order in orders.items():
        centres = order is None; order = np.arange(n) if centres else order      # centres: everything as now, then the pixel in the middle of every tile with 20 residents or more, in passes
        rank = np.empty(n, np.int32); rank[order] = np.arange(n, dtype=np.int32); seen = np.full(w * h, -1, np.int32)
        for kind, km in ((0, .531), (1, .531 / 7 ** .5)):
            who = np.flatnonzero(fine == kind)
            for row, f, t in stamp(km / 111.32 / middle * scale):
                for dx in range(f, t): np.maximum.at(seen, here[who] + row * w + dx, rank[who])
        if centres:
            top = np.full(w * h, -1, np.int64); who = np.flatnonzero(people >= 20); np.maximum.at(top, here[who], np.digitize(people[who], (100, 300)).astype(np.int64) * n + who); seen = np.where(top >= 0, top % n, seen)
        tile = order[np.maximum(seen, 0)]; land = seen >= 0; g = ground.ravel(); d = step[tile[here]] == step; share = [100 * g[land & (value[tile] < m)].sum() / g[land].sum() for m in limits]
        # fairer than the middle alone: 19 points spread over the tile
        radius = np.where(fine, .531 / 7 ** .5, .531) / 111.32 / middle * scale; points = [(0, 0)] + [(.4, a) for a in range(20, 380, 60)] + [(.75, a) for a in range(5, 365, 30)]; spread = np.zeros(n)
        for far, a in points:
            px = np.clip(np.round((lon - lon.min()) * scale + radius * far * np.cos(np.radians(a))).astype(int) + 4, 0, w - 1); py = np.clip(np.round((y.max() - y) * scale + radius * far * np.sin(np.radians(a))).astype(int) + 4, 0, h - 1); at = py * w + px; spread += land[at] & (step[tile[at]] == step)
        img = np.where(land, step[tile], 99).reshape(h, w); m = img[1:-1, 1:-1]; lone = (m < 99) & (m != img[1:-1, :-2]) & (m != img[1:-1, 2:]) & (m != img[:-2, 1:-1]) & (m != img[2:, 1:-1])
        if len(sys.argv) > 7: np.save('%s-%s-%d' % (sys.argv[7], order_name.replace(' ', '-'), round(scale)), img.astype(np.uint8))
        print('   %-12s 19 points: residents %.1f%%, all land %.1f%%, lone pixels %.2f%%' % (order_name, 100 * (W * spread).sum() / len(points), 100 * (area * spread).sum() / area.sum() / len(points), 100 * lone.sum() / (m < 99).sum()))
        print('   %-12s residents who see their own colour %.1f%%, tiles with fewer than 20 residents %.1f%%; land that looks reached %s%%, times the truth %s' % (order_name, 100 * W[d].sum(), 100 * d[people < 20].mean(), ' / '.join('%.2f' % v for v in share), ' / '.join('%.2f' % (v / t) if t else '-' for v, t in zip(share, true))), flush=True)
