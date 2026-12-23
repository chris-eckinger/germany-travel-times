# Cuts the files of the estimate (made by ideas/earth-weather/estimate) into what one visit needs. No number changes; the end of the script checks that.
#     python3 repack-estimate.py ESTIMATE REGIONS OUT [together]     (the folder of the estimate, regions/ of the page, a new folder)
# from-B.bin, to-B.bin: the tile side of neighbouring regions (bundle B, those in one size-2 hexagon; all in one with "together"), for the bundles in view.
# place-from-R-G.bin, place-to-R-G.bin: the place side for the places in one size-4 hexagon (G = 0 to 6) of region R.
# tiles-R.bin and about.json stay as they are; about.json also gets bundles: the bundle of every region.
import json, os, shutil, struct, sys, zlib
import numpy as np
source, folder, out = sys.argv[1:4]; os.makedirs(out); SHIFT = 15                  # position >> 15: the size-4 hexagon in the region
def read(path):
    data = open(path, "rb").read(); found = {}
    for entry in range(struct.unpack_from("<I", data, 12)[0]):
        at = 64 + 40 * entry; count, offset, stored = struct.unpack_from("<III", data, at + 28); found[data[at:at + 24].rstrip(b"\0").decode()] = zlib.decompress(data[offset:offset + stored]) if struct.unpack_from("<I", data, 16)[0] else data[offset:offset + stored]
    return found
def write(path, streams):
    head = 64 + 40 * len(streams); body = b""; names = b""
    for name, raw in streams.items():
        packed = zlib.compress(raw, 9); body += b"\0" * ((8 - (head + len(body)) % 8) % 8); names += name.encode().ljust(24, b"\0") + struct.pack("<BBHIII", 1, 0, 0, len(raw), head + len(body), len(packed)); body += packed
    open(path, "wb").write(b"GTTDATA1" + struct.pack("<III", head, len(streams), 1) + b"patterns".ljust(44, b"\0") + names + body)
def numbers(raw, count):                                   # rows of steps -> rows of numbers
    planes = np.frombuffer(raw, "u1").reshape(-1, 2, count).astype(np.int32); steps = planes[:, 0] | planes[:, 1] << 8; return np.cumsum(steps >> 1 ^ -(steps & 1), axis=1)
def steps(rows): change = np.diff(rows, axis=1, prepend=0); zigzag = (change << 1 ^ change >> 31).astype(np.uint32); return np.stack([zigzag & 255, zigzag >> 8], 1).astype("u1").tobytes()
about = json.load(open(source + "/about.json")); starts, regions = about["starts"], about["regions"]; ends = starts[1:] + [about["cells"]]; shapes = read(folder + "/shapes.bin")
cells_of = [int(region["cell"], 16) for region in json.load(open(folder + "/index.json"))["regions"]]; parents = [0 if "together" in sys.argv else cells_of[region] >> 39 for region in regions]; about["bundles"] = [sorted(set(parents)).index(one) for one in parents]; bundles = {}
sides = {way: read(f"{source}/{way}.bin") for way in ("from", "to")}; tile_side = {way: numbers(sides[way]["side"], about["cells"]) for way in sides}; mean = numbers(sides["from"]["mean"], about["cells"]); sizes = {}
def note(kind, path): sizes.setdefault(kind, []).append(os.path.getsize(path))
for region, start, end in zip(regions, starts, ends):
    raw = np.frombuffer(shapes[str(region)], "u1"); n = len(raw) // 4; position = np.cumsum(raw[n:2 * n].astype(np.int64) | raw[2 * n:3 * n].astype(np.int64) << 8 | raw[3 * n:].astype(np.int64) << 16)
    before = np.concatenate([[-64], position[:-1]]); kind = np.where(position >> 6 != before >> 6, 0, np.where(position >> 3 != before >> 3, 1, 2)); group = position >> SHIFT; cells = group[kind == 0]; assert len(cells) == end - start
    for way in ("from", "to"):
        streams = {"has": sides[way]["has"][start:end], "side": steps(tile_side[way][:, start:end])}
        if way == "from": streams["mean"] = steps(mean[:, start:end])
        bundles.setdefault((way, about["bundles"][regions.index(region)]), {}).update({name + str(region): raw for name, raw in streams.items()})
        old = read(f"{source}/place-{way}-{region}.bin"); side = numbers(old["side"], end - start)
        for g in np.unique(cells):
            mine = cells == g; streams = {"side": steps(side[:, mine])}
            if way == "to": streams["mean"] = steps(numbers(old["mean"], end - start)[:, mine])
            for number, name in enumerate("abc"): streams[name] = np.frombuffer(old[name], "u1")[group[kind == number] == g].tobytes()
            path = f"{out}/place-{way}-{region}-{g}.bin"; write(path, streams); note("place side " + way, path)
            again = read(path); assert (numbers(again["side"], mine.sum()) == side[:, mine]).all()
    shutil.copy(f"{source}/tiles-{region}.bin", out)
for (way, number), streams in bundles.items():
    path = f"{out}/{way}-{number}.bin"; write(path, streams); note("tile side " + way, path); again = read(path)
    for region, start, end in zip(regions, starts, ends):
        if "side" + str(region) in again: assert (numbers(again["side" + str(region)], end - start) == tile_side[way][:, start:end]).all()
json.dump(about, open(out + "/about.json", "w"))
for kind, own in sizes.items(): print(kind, len(own), "files,", sum(own), "bytes, largest", max(own))
