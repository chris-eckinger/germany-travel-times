# Zoomed out, several tiles share a pixel and the last one painted is seen. Does it help to paint tiles with more residents later?
#     python3 paint-order.py TILES RESIDENTS FINE VALUES PICTURE       FINE: uint8 per tile, isFine of loadTiles in web/tiles.js; VALUES: float32 minutes per tile
# The stamps follow paintStamps in web/mapview.js, with a regular hexagon as the model tile.
import sys
import numpy as np
from PIL import Image
n = np.fromfile(sys.argv[2], np.int32).size; raw = np.memmap(sys.argv[1], np.uint8); lat = np.frombuffer(raw[264:264 + 4 * n].tobytes(), np.int32) / 1e7; lon = np.frombuffer(raw[6476656:6476656 + 4 * n].tobytes(), np.int32) / 1e7
people, fine, value = np.fromfile(sys.argv[2], np.int32), np.fromfile(sys.argv[3], np.uint8), np.fromfile(sys.argv[4], np.float32)
ranges = [((15, 30), 'a5e68c', '1f7a2c'), ((40, 50, 60), '9ccdf7', '0a2f6e'), ((90, 120), 'ffe58f', 'd47800'), ((180, 240, 300, 360), 'ffbdb3', '42000b'), ((480, 720, 1080, 1440), 'dcc6f7', '2c0a58')]; borders, inks = [], []
for ends, pale, strong in ranges:
    a, b = (np.array([int(c[i:i + 2], 16) for i in (0, 2, 4)]) for c in (pale, strong))
    for i, end in enumerate(ends): borders.append(end); inks.append(a + (b - a) * i / (len(ends) - 1))
inks = np.array(inks + [[138, 109, 91], [238, 238, 238]]).astype(np.uint8); step = np.digitize(value, borders)
y = np.degrees(np.log(np.tan(np.pi / 4 + np.radians(lat) / 2))); west, top = 5.8, y.max() + .05
def stamp(size):   # rows of (row, from, to) for a hexagon with this outer radius in pixels
    angle = np.radians(60 * np.arange(6) + 20); across, down = size * np.cos(angle), size * np.sin(angle); rows = []
    fine_down = np.linspace(0, 1, 201)[:, None]; ax = (across * (1 - fine_down) + np.roll(across, -1) * fine_down).ravel(); dn = (down * (1 - fine_down) + np.roll(down, -1) * fine_down).ravel()
    for row in range(int(np.ceil(down.min() - .75)), int(np.floor(down.max() + .75)) + 1):
        near = np.abs(dn - np.clip(row, down.min(), down.max())) <= .5; f, t = round(ax[near].min() - .75), round(ax[near].max() + .75); rows.append((row, f, max(f + 1, t)))
    return rows
orders = {'as now': np.arange(n), 'more residents later': np.lexsort((np.arange(n), people)), 'in 2 passes': np.argsort(people >= 100, kind='stable'), 'in 4 passes': np.argsort(np.digitize(people, (20, 100, 300)), kind='stable')}
for scale, name in ((67, 'computer, all of Germany, 1.1 km per pixel'), (120, 'phone with a fine screen, 0.6 km per pixel'), (22, 'Germany in a view of Europe, 3 km per pixel')):
    X, Y = np.round((lon - west) * scale).astype(int) + 4, np.round((top - y) * scale).astype(int) + 4; w, h = X.max() + 8, Y.max() + 8; print(name, w, 'x', h, 'pixels')
    here = Y * w + X; W = people / people.sum(); table = np.zeros((w * h, 16), np.float32); np.add.at(table, (here, step), W); print('   best possible, one colour per pixel: %.1f%%' % (100 * table.max(1).sum())); del table
    for order_name, order in orders.items():
        rank = np.empty(n, np.int32); rank[order] = np.arange(n, dtype=np.int32); seen = np.full(w * h, -1, np.int32)
        for kind, km in ((0, .531), (1, .531 / 7 ** .5)):
            who = np.flatnonzero(fine == kind)
            for row, f, t in stamp(km / 111.32 / np.cos(np.radians(51.2)) * scale):
                for dx in range(f, t): np.maximum.at(seen, here[who] + row * w + dx, rank[who])
        picture = np.where(seen >= 0, step[order[np.maximum(seen, 0)]], 16); shown = picture[here]; d = np.abs(shown - step); img = picture.reshape(h, w); inside = (img[1:-1, 1:-1] < 16); speck = inside & (img[1:-1, 1:-1] != img[1:-1, :-2]) & (img[1:-1, 1:-1] != img[1:-1, 2:]) & (img[1:-1, 1:-1] != img[:-2, 1:-1]) & (img[1:-1, 1:-1] != img[2:, 1:-1])
        print('   %-22s all tiles, inhabited or not, in their own colour %.1f%%; tiles with fewer than 20 residents %.1f%%; mean step shown %.3f, true by residents %.3f' % (order_name, 100 * (d == 0).mean(), 100 * (d == 0)[people < 20].mean(), (W * shown).sum(), (W * step).sum()))
        print('   %-22s residents who see their own colour %.1f%%, two or more steps off %.2f%%; single differing pixels %.2f%%' % (order_name, 100 * W[d == 0].sum(), 100 * W[d > 1].sum(), 100 * speck.sum() / inside.sum()), flush=True)
        Image.fromarray(inks[img]).save('%s-%d-%s.png' % (sys.argv[5], scale, order_name.replace(' ', '-')))
