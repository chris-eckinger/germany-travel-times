"""Looks for implausible values in what page_values.mjs kept.

    python3 -I independent-tests/consistency.py <folder with .bin files> slower <before> <after>   tiles that became slower by switching a country on
    python3 -I independent-tests/consistency.py <folder> speed <name> <latitude> <longitude>       fastest tiles by distance
    python3 -I independent-tests/consistency.py <folder> ways <from> <to>                           outward against return
    python3 -I independent-tests/consistency.py <folder> jumps <name>                               neighbouring tiles far apart in time
    python3 -I independent-tests/consistency.py <folder> sea <name> <land.json>                     tiles whose centre is not on land (list of polygons)
"""
import json, sys
import numpy as np
folder, what, *rest = sys.argv[1:]
def load(name):
    rows = np.fromfile(folder + "/" + name + ".bin", dtype="<f8").reshape(-1, 5)
    return rows[:, 0], rows[:, 1], rows[:, 2], rows[:, 3].astype(np.uint64) << np.uint64(32) | rows[:, 4].astype(np.uint64)
def far(a, b, c, d):
    a, b, c, d = map(np.radians, (a, b, c, d)); return 12742 * np.arcsin(np.sqrt(np.sin((c - a) / 2) ** 2 + np.cos(a) * np.cos(c) * np.sin((d - b) / 2) ** 2))
def places(lat, lon, order, line, many=12):
    """The first ones of the order, none closer than 15 km to one already shown."""
    shown = []
    for i in order:
        if all(far(lat[i], lon[i], lat[k], lon[k]) > 15 for k in shown):
            shown.append(i); print("   %.4f,%.4f  %s" % (lat[i], lon[i], line(i)))
            if len(shown) >= many: break
if what == "slower":
    lat, lon, before, one = load(rest[0]); _, _, after, two = load(rest[1])
    common, a, b = np.intersect1d(one, two, return_indices=True); lat, lon = lat[a], lon[a]
    x, y = np.nan_to_num(before[a], nan=1440), np.nan_to_num(after[b], nan=1440); change = y - x
    print("%s -> %s: %d common tiles; slower by more than 0.5 min %d, 2 min %d, 10 min %d, at most %.1f; faster by more than 0.5 min %d, at most %.1f" % (*rest[:2], len(common), *[(change > m).sum() for m in (0.5, 2, 10)], change.max(), (change < -0.5).sum(), -change.min()))
    order = np.argsort(-change); places(lat, lon, order[: (change > 0.5).sum()], lambda i: "%.1f -> %.1f min" % (x[i], y[i]))
    order = np.argsort(change); print("  gained most:"); places(lat, lon, order[: min(5000, (change < -0.5).sum())], lambda i: "%.1f -> %.1f min" % (x[i], y[i]), 5)
if what == "speed":
    lat, lon, value, _ = load(rest[0]); distance = far(lat, lon, float(rest[1]), float(rest[2])); speed = distance / value * 60
    print("%s: %d tiles, %d without a connection" % (rest[0], len(lat), np.isnan(value).sum()))
    for low, high in ((3, 10), (10, 50), (50, 150), (150, 400), (400, 3000)):
        inside = (distance >= low) & (distance < high) & ~np.isnan(value)
        if inside.any(): i = np.flatnonzero(inside)[np.argmax(speed[inside])]; print("   %4d-%4d km: fastest %.0f km/h as the crow flies (%.4f,%.4f, %.0f km in %.0f min), slowest %.0f min, median %.0f min" % (low, high, speed[i], lat[i], lon[i], distance[i], value[i], value[inside].max(), np.median(value[inside])))
if what == "ways":
    lat, lon, out, one = load(rest[0]); _, _, back, two = load(rest[1]); assert (one == two).all()
    known = ~np.isnan(out) & ~np.isnan(back); ratio = back - out
    print("%s / %s: median difference %.1f min, 90%% within %.1f, 99%% within %.1f; only one way known: %d" % (*rest[:2], np.median(ratio[known]), *np.quantile(abs(ratio[known]), (0.9, 0.99)), (np.isnan(out) != np.isnan(back)).sum()))
    order = np.argsort(-np.where(known, abs(ratio), 0)); places(lat, lon, order[:20000], lambda i: "%.0f min out, %.0f back" % (out[i], back[i]), 8)
    single = np.flatnonzero(np.isnan(out) != np.isnan(back)); print("  only one way:"); places(lat, lon, single, lambda i: "%.0f out, %.0f back" % (out[i], back[i]), 6)
if what == "jumps":
    lat, lon, value, _ = load(rest[0]); value = np.nan_to_num(value, nan=1440); size = 0.012
    row, column = np.floor(lat / size).astype(np.int64), np.floor(lon / size / 1.7).astype(np.int64); key = row * 1000003 + column; order = np.argsort(key); keys = key[order]; worst = np.zeros(len(lat)); partner = np.zeros(len(lat), np.int64)
    for down in (0, 1):
        for right in (-1, 0, 1):
            at = np.searchsorted(keys, key + down * 1000003 + right); 
            for step in range(4):
                spot = np.minimum(at + step, len(keys) - 1); other = order[spot]; near = (keys[spot] == key + down * 1000003 + right) & (far(lat, lon, lat[other], lon[other]) < 1.3)
                gap = np.where(near, abs(value - value[other]), 0); better = gap > worst; worst[better] = gap[better]; partner[better] = other[better]
    print("%s: neighbours within 1.3 km that differ by more than 60 min: %d, 120: %d, 300: %d of %d" % (rest[0], *[(worst > m).sum() for m in (60, 120, 300)], len(lat)))
    places(lat, lon, np.argsort(-worst)[:20000], lambda i: "%.0f min, neighbour %.4f,%.4f %.0f min" % (value[i], lat[partner[i]], lon[partner[i]], value[partner[i]]), 10)
if what == "sea":
    lat, lon, _, _ = load(rest[0]); south, west, high, wide = 33.0, -26.0, 0.01, 0.015; tall, broad = 3900, 4200
    marks = np.zeros((tall, broad + 1), np.int32)                      # land as a raster: where a coast is crossed on each line
    for polygon in json.load(open(rest[1])):
        for ring in polygon:
            ring = np.array(ring); ring[:, 0] += 360 * (ring[:, 0] < -168); x1, y1, x2, y2 = *ring[:-1].T, *ring[1:].T   # Chukotka stays in the east
            low, top = np.ceil((np.minimum(y1, y2) - south) / high - 0.5).astype(int).clip(0, tall), np.ceil((np.maximum(y1, y2) - south) / high - 0.5).astype(int).clip(0, tall)
            count = top - low; edge = np.repeat(np.arange(len(low)), count); row = np.arange(count.sum()) - np.repeat(np.cumsum(count) - count, count) + low[edge]
            if not len(row): continue
            y = south + (row + 0.5) * high; x = x1[edge] + (y - y1[edge]) * (x2[edge] - x1[edge]) / (y2[edge] - y1[edge])
            np.add.at(marks, (row, np.ceil((x - west) / wide - 0.5).astype(int).clip(0, broad)), 1)
    land = np.cumsum(marks, axis=1)[:, :broad] % 2 == 1; row, column = ((lat - south) / high).astype(int), ((lon - west) / wide).astype(int); away = np.zeros(len(lat), int)
    for step in range(1, 21):                                          # grown by one cell (about a kilometre) at a time
        away[(away == step - 1) & ~land[row, column]] = step
        grown = land.copy(); grown[1:] |= land[:-1]; grown[:-1] |= land[1:]; grown[:, 1:] |= land[:, :-1]; grown[:, :-1] |= land[:, 1:]; land = grown
    print("%s: tiles more than 2 km from the coast of a coarse world map (islands under about 1 km are not on it): %d, 5 km: %d, 10 km: %d, 20 km: %d" % (rest[0], *[(away > m).sum() for m in (2, 5, 10, 19)]))
    places(lat, lon, np.argsort(-away)[: (away > 4).sum()], lambda i: "about %d km" % away[i], 25)
