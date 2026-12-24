# How long to the sea? After Hahn 1885: travel times to a coast, not to a town.
#   sea.py coast <inputs> <lines.shp of osmdata.openstreetmap.de, coastlines-split-4326> <ne_10m_land.geojson of Natural Earth> <folder>     to_the_sea <inputs> <folder>/coast.i32 <folder>/km.f32 <folder>/sea.f32
import sys, json, struct, numpy as np
from scipy.spatial import cKDTree
from matplotlib.path import Path
# River mouths: the sea ends at the line between the two places named, the water inside the polygon (longitude, latitude) is river, estuary or lagoon.
RIVERS = {
    'Elbe, Cuxhaven - Friedrichskoog': [(8.72, 53.875), (8.95, 53.98), (10.5, 53.8), (10.5, 53.3), (8.9, 53.3)], 'Weser, Bremerhaven': [(8.4, 53.58), (8.62, 53.62), (9, 53.5), (9, 53), (8.4, 53)],
    'Ems and Dollart, Delfzijl - Emden': [(6.9, 53.35), (7.1, 53.36), (7.6, 53.4), (7.6, 53.1), (6.9, 53.1)], 'Schelde, Vlissingen - Breskens': [(3.6, 51.455), (3.6, 51.3), (4.5, 51.2), (4.5, 51.455)],
    'Maas, Hoek van Holland': [(4.13, 51.99), (4.13, 51.8), (5, 51.7), (5, 52)], 'Thames, Southend - Sheerness': [(.69, 51.56), (.74, 51.45), (.74, 51.3), (-.5, 51.3), (-.5, 51.6)],
    'Humber, Grimsby - Spurn': [(-.06, 53.59), (.05, 53.68), (-1, 53.8), (-1, 53.5), (-.06, 53.57)], 'Severn, Cardiff - Clevedon': [(-3.1, 51.65), (-3.1, 51.49), (-2.87, 51.452), (-2.5, 51.4), (-2, 51.9), (-2.6, 51.9)],
    'Mersey, New Brighton': [(-3.03, 53.445), (-2.99, 53.46), (-2.5, 53.45), (-2.5, 53.25), (-2.98, 53.25), (-3.02, 53.38)], 'Dee, Point of Ayr - West Kirby': [(-3.32, 53.37), (-3.19, 53.366), (-3.08, 53.31), (-2.9, 53.25), (-2.9, 53.15), (-3.32, 53.25)],
    'Clyde, Greenock': [(-4.7, 55.99), (-4.7, 55.9), (-4.1, 55.8), (-4.1, 56)], 'Forth, Queensferry': [(-3.42, 56.06), (-3.42, 55.96), (-4.1, 55.95), (-4.1, 56.2)], 'Tay, Dundee': [(-3, 56.48), (-3, 56.32), (-3.6, 56.25), (-3.6, 56.5)],
    'Shannon, Tarbert': [(-9.35, 52.64), (-9.35, 52.5), (-8.4, 52.5), (-8.4, 52.85)], 'Suir and Barrow, Duncannon': [(-7.3, 52.23), (-6.85, 52.22), (-6.85, 52.6), (-7.3, 52.6)], 'Foyle, Culmore': [(-7.5, 55.045), (-7.2, 55.045), (-7.2, 54.8), (-7.5, 54.8)],
    'Gironde, Royan - Le Verdon': [(-1.03, 45.62), (-1.07, 45.56), (-1, 45.3), (-.7, 44.7), (0, 44.7), (-.6, 45.5)], 'Loire, Saint-Nazaire': [(-2.17, 47.3), (-2.16, 47.24), (-1.4, 47.1), (-1.4, 47.35)], 'Seine, Honfleur': [(.2, 49.46), (.24, 49.42), (1.2, 49.2), (1.2, 49.55)],
    'Guadalquivir, Sanlucar': [(-6.34, 36.8), (-6.3, 36.75), (-5.7, 37.3), (-6, 37.6), (-6.35, 37)], 'Oder lagoon': [(13.72, 54.1), (13.8, 54.1), (13.95, 54), (14.24, 53.905), (14.6, 53.9), (14.6, 53.5), (13.7, 53.6)],
    'Curonian lagoon': [(21.12, 55.7), (21.07, 55.45), (20.99, 55.28), (21.5, 55.2), (21.5, 55.72)], 'Daugava, Riga': [(24, 57.04), (24.15, 57.04), (24.2, 56.8), (24, 56.8)]}
def tiles(I):
    b, d = np.memmap(I + '/tiles.bin', np.uint8, 'r'), {}
    for k in range(int(b[12:16].view(np.uint32)[0])):
        e = np.array(b[64 + 40 * k:104 + 40 * k]); at, size = (int(e[i:i + 4].view(np.uint32)[0]) for i in (32, 36)); name = bytes(e[:24]).rstrip(b'\0').decode()
        if name in ('latitude_e7', 'longitude_e7', 'population'): d[name] = np.frombuffer(b[at:at + size].tobytes(), np.int32)
    return d['latitude_e7'] / 1e7, d['longitude_e7'] / 1e7, d['population']
ball = lambda la, lo: 6371 * np.c_[np.cos(np.radians(la)) * np.cos(np.radians(lo)), np.cos(np.radians(la)) * np.sin(np.radians(lo)), np.sin(np.radians(la))]
if __name__ == '__main__':
    I, SHP, LAND, O = sys.argv[2:6]; la, lo, _ = tiles(I); box = (lo.min() - .3, la.min() - .3, lo.max() + .3, la.max() + .3); raw = np.memmap(SHP, np.uint8, 'r'); at, out = 100, []
    while at < len(raw):
        words = struct.unpack('>i', raw[at + 4:at + 8].tobytes())[0]; r = at + 8; at = r + 2 * words
        kind, x0, y0, x1, y1, parts, n = struct.unpack('<i4d2i', raw[r:r + 44].tobytes())
        if kind != 3 or x1 < box[0] or x0 > box[2] or y1 < box[1] or y0 > box[3]: continue
        q = np.frombuffer(raw[r + 44 + 4 * parts:r + 44 + 4 * parts + 16 * n].tobytes(), np.float64).reshape(-1, 2); out.append(q)
        s = np.hypot((q[1:, 0] - q[:-1, 0]) * 68, (q[1:, 1] - q[:-1, 1]) * 111)
        for i in np.flatnonzero(s > .2): m = int(s[i] / .1); f = (np.arange(1, m) / m)[:, None]; out.append(q[i] * (1 - f) + q[i + 1] * f)
    q = np.concatenate(out); q = q[np.unique(np.round(q * [700, 1100]).astype(np.int64), axis=0, return_index=True)[1]]; print(len(q), 'points of the coast')
    rough = []      # the fine coast runs far up the rivers (Bremen, Hamburg); Natural Earth's stops near the mouths
    outlines = []
    for f in json.load(open(LAND))['features']:
        for l in ([f['geometry']['coordinates']] if f['geometry']['type'] == 'Polygon' else f['geometry']['coordinates']):
            l = np.array(l[0])[:, :2]
            if l[:, 0].max() < box[0] or l[:, 0].min() > box[2] or l[:, 1].max() < box[1] or l[:, 1].min() > box[3]: continue
            outlines.append(l); a, b = l[:-1], l[1:]; use = (a[:, 0] > box[0] - 1) & (a[:, 0] < box[2] + 1) & (a[:, 1] > box[1] - 1) & (a[:, 1] < box[3] + 1); a, b = a[use], b[use]
            m = np.maximum(1, np.hypot((b - a)[:, 0] * 68, (b - a)[:, 1] * 111) / .5).astype(int); at = np.repeat(np.arange(len(a)), m); part = (np.arange(len(at)) - np.repeat(np.cumsum(m) - m, m)) / m[at]; rough.append(a[at] + (b - a)[at] * part[:, None])
    rough = np.concatenate(rough); far = np.flatnonzero(cKDTree(ball(rough[:, 1], rough[:, 0])).query(ball(q[:, 1], q[:, 0]), workers=4)[0] > 3); drop = np.zeros(len(q), bool)
    for l in outlines:
        near = far[(q[far, 0] > l[:, 0].min()) & (q[far, 0] < l[:, 0].max()) & (q[far, 1] > l[:, 1].min()) & (q[far, 1] < l[:, 1].max())]
        for part in np.array_split(near, len(near) // 2000 + 1):
            if len(part): drop[part] |= Path(l).contains_points(q[part])
    q = q[~drop]; print(len(q), 'of them not more than 3 km inland')
    for shape in RIVERS.values(): q = q[~Path(shape).contains_points(q)]
    print(len(q), 'of them outside the estuaries')
    km = cKDTree(ball(q[:, 1], q[:, 0])).query(ball(la, lo), workers=4)[0].astype(np.float32); km.tofile(O + '/km.f32'); c = np.flatnonzero(km < .5).astype(np.int32); c.tofile(O + '/coast.i32'); print(len(c), 'tiles by the sea of', len(la))
