# Pictures of one view, side by side: exact, today's file, the new file; for all Germany and one city enlarged, and the
# errors of a single hour, where a pattern would show first.
# Usage: python3 picture.py TILES.raw EXACT.x32 TODAY.x32 NEW.u16 OUTPUT.png LATITUDE LONGITUDE KILOMETRES
import struct, sys
import numpy as np
from PIL import Image, ImageDraw
tiles, exact, today, new, output = sys.argv[1:6]; latitude, longitude, kilometres = map(float, sys.argv[6:9])
raw = open(tiles, "rb").read(); streams = {}
for e in range(struct.unpack_from("<I", raw, 12)[0]):
    a = 64 + 40 * e; count, offset = struct.unpack_from("<II", raw, a + 28); streams[raw[a:a + 24].rstrip(b"\0").decode()] = (offset, count)
of = lambda name: np.frombuffer(raw, "<i4", streams[name][1], streams[name][0]) / 1e7
lat, lon = of("latitude_e7"), of("longitude_e7"); n = len(lat)
values = [np.fromfile(exact, "<u2", n * 24).reshape(n, 24) / 32, np.fromfile(today, "<u2", n * 24).reshape(n, 24) / 32, np.fromfile(new, "<u2", n * 24).reshape(n, 24) / 16]
shares = np.zeros(24)
for weight, hours in ((2, range(6, 10)), (1, range(10, 16)), (2, range(16, 20)), (1, (20, 21, 22, 23, 0, 1, 2, 3, 4, 5))): shares[list(hours)] = weight / 6 / len(hours)
borders = [15, 30, 40, 50, 60, 90, 120, 180, 240, 300, 360, 480, 720, 1080]; colours = []
for steps, pale, strong in ((2, "a5e68c", "1f7a2c"), (3, "9ccdf7", "0a2f6e"), (2, "ffe58f", "d47800"), (4, "ffbdb3", "42000b"), (4, "dcc6f7", "2c0a58")):
    p, s = (np.array([int(c[i:i + 2], 16) for i in (0, 2, 4)]) for c in (pale, strong)); colours += [p + (s - p) * k / (steps - 1) for k in range(steps)]
colours = np.array(colours + [[255, 255, 255]]).round().astype("u1")
scale = np.cos(np.radians(latitude)) * 111.2
def pixels(west, south, east, north, width):       # per pixel the nearest tile, up to 0.75 km away: the centres first, then their surroundings
    size = (east - west) * scale / width; height = round((north - south) * 111.2 / size); x, y = (lon - west) * scale / size, (north - lat) * 111.2 / size
    inside = np.flatnonzero((x > -9) & (y > -9) & (x < width + 9) & (y < height + 9)); reach = max(1, int(np.ceil(0.75 / size))); pad = 10
    seed = np.full((height + 2 * pad, width + 2 * pad), -1); seed[(y[inside] + pad).astype(int), (x[inside] + pad).astype(int)] = inside
    best = np.full((height, width), np.inf); where = np.full((height, width), -1); px, py = np.meshgrid(np.arange(width) + 0.5, np.arange(height) + 0.5); reach = min(reach, pad)
    for dy in range(-reach, reach + 1):
        for dx in range(-reach, reach + 1):
            other = seed[pad + dy:pad + dy + height, pad + dx:pad + dx + width]; d = np.where(other < 0, np.inf, (x[other] - px) ** 2 + (y[other] - py) ** 2); closer = d < best; best[closer] = d[closer]; where[closer] = other[closer]
    return where
def picture(where, value): numbers = np.digitize(value, borders)[where]; numbers[where < 0] = len(colours) - 1; return colours[numbers]
def errors(where, value, right):          # blue: too short, red: too long; full colour at 6 minutes or 4%
    d = np.clip((value - right) / np.maximum(6, 0.04 * right), -1, 1)[where]; image = np.stack([255 - 255 * np.maximum(-d, 0), 255 - 255 * np.abs(d), 255 - 255 * np.maximum(d, 0)], -1).astype("u1"); image[where < 0] = 235; return image
W = 620; h = kilometres / 2; germany = pixels(5.8, 47.2, 15.1, 55.1, 420); city = pixels(longitude - h / scale, latitude - h / 111.2, longitude + h / scale, latitude + h / 111.2, W)
shown = [v @ shares for v in values]; eight = [v[:, 8] for v in values]
rows = [("shown value", [picture(germany, v) for v in shown]), ("8 to 9 h", [picture(germany, v) for v in eight]), ("error, 8 to 9 h", [errors(germany, v, eight[0]) for v in eight]), ("city, shown value", [picture(city, v) for v in shown]), ("city, 8 to 9 h", [picture(city, v) for v in eight]), ("city, error, 8 to 9 h", [errors(city, v, eight[0]) for v in eight])]
for part, chosen in (("germany", rows[:3]), ("city", rows[3:])):
    W = chosen[0][1][0].shape[1]; height = sum(r[1][0].shape[0] + 24 for r in chosen); sheet = Image.new("RGB", (3 * W + 20, height), "white"); draw = ImageDraw.Draw(sheet); y = 0
    for name, images in chosen:
        for k, image in enumerate(images): draw.text((k * (W + 10) + 6, y + 6), f"{('exact', 'today', 'new')[k]}: {name}", fill="black"); sheet.paste(Image.fromarray(image), (k * (W + 10), y + 24))
        y += images[0].shape[0] + 24
    sheet.quantize(64, dither=0).save(output.replace(".png", f"-{part}.png"), optimize=True)
