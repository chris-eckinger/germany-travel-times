# A line around each of the five main ranges (as strategy games outline territories), on the tiles of the page. Before/after picture.
#     python3 borders.py FOLDER HOURS PLACE CENTRE_LON CENTRE_LAT KM_PER_PIXEL SMALLEST_PATCH_PIXELS OUTPUT.png
import sys, struct
import numpy as np
from PIL import Image
from scipy import ndimage as nd
from scipy.spatial import cKDTree
folder, hours, place, clon, clat, km, least, out = sys.argv[1], sys.argv[2], int(sys.argv[3]), *map(float, sys.argv[4:7]), int(sys.argv[7]), sys.argv[8]
raw = np.memmap(folder + '/tiles.bin', np.uint8); head = raw[:464].tobytes()
def stream(i): c, o = struct.unpack_from('<II', head, 64 + 40 * i + 28); return np.frombuffer(raw[o:o + 4 * c].tobytes(), np.int32) / 1e7
lat, lon = stream(0), stream(1); N = len(lat); v = np.memmap(hours, np.uint16).reshape(-1, N, 24)[place][:, 6:22].mean(1)
P = np.fromfile(folder + '/residents.bin', np.int32); W, H = 760, 760; sx = 111.32 * np.cos(np.radians(clat)) / km; sy = 111.32 / km
x, y = (lon - clon) * sx + W / 2, (clat - lat) * sy + H / 2; near = (x > -9) & (x < W + 9) & (y > -9) & (y < H + 9); x, y, v, P = x[near], y[near], v[near], P[near]
gy, gx = np.mgrid[0:H, 0:W]; d, i = cKDTree(np.c_[x, y]).query(np.c_[gx.ravel(), gy.ravel()]); inside = (d < max(1.5, .6 / km)).reshape(H, W); shown = v[i].reshape(H, W)
o = np.lexsort((P,)); o = o[P[o] >= 20]; px, py = np.round(x[o]).astype(int), np.round(y[o]).astype(int); k = (px >= 0) & (px < W) & (py >= 0) & (py < H); shown[py[k], px[k]] = v[o][k]      # middle pixel
ranges = [(30, [15], 'a5e68c', '1f7a2c'), (60, [40, 50], '9ccdf7', '0a2f6e'), (120, [90], 'ffe58f', 'd47800'), (360, [180, 240, 300], 'ffbdb3', '42000b'), (1440, [480, 720, 1080], 'dcc6f7', '2c0a58')]
borders, colours, main = [], [], []
for r, (top, inner, pale, strong) in enumerate(ranges):
    a, b = (np.array([int(c[j:j + 2], 16) for j in (0, 2, 4)]) for c in (pale, strong)); n = len(inner)
    for j in range(n + 1): colours.append(a + (b - a) * j / n); main.append(r)
    borders += inner + [top]
colours.append(np.array([0x8a, 0x6d, 0x5b])); main.append(5); step = np.digitize(shown, borders); picture = np.array(colours)[step]; picture[~inside] = 245; area = np.array(main)[step]; area[~inside] = 9
def line(area, least):
    # patches below the smallest size take the range around them, for the line only
    a = area.copy(); small = np.zeros(a.shape, bool)
    for r in np.unique(a): lab, n = nd.label(a == r); size = np.bincount(lab.ravel()); size[0] = 1 << 30; small |= size[lab] < least
    if small.any(): j = nd.distance_transform_edt(small, return_distances=False, return_indices=True); a = a[tuple(j)]
    e = np.zeros(a.shape, bool); e[:, :-1] |= a[:, :-1] != a[:, 1:]; e[:-1] |= a[:-1] != a[1:]; return e & inside, small
plain, _ = line(area, 0); tidy, small = line(area, least)
print('pixels on a line: every border %.1f%%, patches under %d pixels left out %.1f%%; area without a line of its own %.1f%%' % (100 * plain.sum() / inside.sum(), least, 100 * tidy.sum() / inside.sum(), 100 * (small & inside).sum() / inside.sum()))
def draw(e): p = picture.copy(); p[e] = p[e] * .15; return p
gap = np.full((H, 12, 3), 255.); Image.fromarray(np.hstack([picture, gap, draw(plain), gap, draw(tidy)]).astype(np.uint8)).save(out)
