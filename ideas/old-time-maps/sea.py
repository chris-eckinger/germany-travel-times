# How long to the sea? After Hahn 1885: travel times to a coast, not to a town.
#   sea.py coast <inputs> <lines.shp of osmdata.openstreetmap.de, coastlines-split-4326> <ne_10m_land.geojson of Natural Earth> <folder>     to_the_sea <inputs> <folder>/coast.i32 <folder>/km.f32 <folder>/sea.f32
import sys, json, struct, numpy as np
from scipy.spatial import cKDTree
from matplotlib.path import Path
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
    inside = np.zeros(len(q), bool)
    for f in json.load(open(LAND))['features']:
        for l in ([f['geometry']['coordinates']] if f['geometry']['type'] == 'Polygon' else f['geometry']['coordinates']):
            l = np.array(l[0])[:, :2]
            if l[:, 0].max() < box[0] or l[:, 0].min() > box[2] or l[:, 1].max() < box[1] or l[:, 1].min() > box[3]: continue
            near = np.flatnonzero((q[:, 0] > l[:, 0].min()) & (q[:, 0] < l[:, 0].max()) & (q[:, 1] > l[:, 1].min()) & (q[:, 1] < l[:, 1].max()))
            inside[near] |= Path(l).contains_points(q[near])
            m = np.maximum(1, (np.hypot(*(np.diff(l, axis=0) * [68, 111]).T) / .5).astype(int)); rough += [l[i] + (l[i + 1] - l[i]) * k / m[i] for i in range(len(l) - 1) for k in range(m[i]) if box[0] < l[i, 0] < box[2] and box[1] < l[i, 1] < box[3]]
    rough = np.array(rough); q = q[~inside | (cKDTree(ball(rough[:, 1], rough[:, 0])).query(ball(q[:, 1], q[:, 0]), workers=4)[0] < 3)]; print(len(q), 'of them not more than 3 km inland')
    km = cKDTree(ball(q[:, 1], q[:, 0])).query(ball(la, lo), workers=4)[0].astype(np.float32); km.tofile(O + '/km.f32'); c = np.flatnonzero(km < .5).astype(np.int32); c.tofile(O + '/coast.i32'); print(len(c), 'tiles by the sea of', len(la))
