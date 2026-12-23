# Cuts the files of the estimate (made by ideas/earth-weather/estimate) into what one visit needs, and carries it over to the regions the map has now.
#     python3 repack-estimate.py ESTIMATE REGIONS NEW OUT [together]     (the folder of the estimate, the regions folder it was made for, the one of the page, a new folder)
# from-B.bin, to-B.bin: the tile side of neighbouring regions (bundle B, those in one size-2 hexagon; all in one with "together"), for the bundles in view.
# place-from-R-G.bin, place-to-R-G.bin: the place side for the places in one size-4 hexagon (G = 0 to 6) of region R.
# tiles-R.bin: one correction per tile. about.json also gets bundles (the bundle of every region), cellNames and tileCounts (by which the page finds the regions).
# No number changes; the end checks that. A size-7 hexagon ("cell") the map did not have then, or had with other tiles, gets no estimate (stream has = 0).
import json, os, struct, sys, zlib
import numpy as np
source, folder, new_folder, out = sys.argv[1:5]; os.makedirs(out); SHIFT = 15                  # position >> 15: the size-4 hexagon in the region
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
class Shape:                                               # the tiles of a region: position, class (0, 1, 2 for a, b, c), number of their cell
    def __init__(self, stream):
        raw = np.frombuffer(stream, "u1"); n = len(raw) // 4; self.count = n; self.position = np.cumsum(raw[n:2 * n].astype(np.int64) | raw[2 * n:3 * n].astype(np.int64) << 8 | raw[3 * n:].astype(np.int64) << 16)
        before = np.concatenate([[-64], self.position[:-1]]); self.kind = np.where(self.position >> 6 != before >> 6, 0, np.where(self.position >> 3 != before >> 3, 1, 2)); self.cells = self.position[self.kind == 0] >> 6; self.tiles = list(zip(self.position.tolist(), (raw[:n] & 1).tolist()))
    def by_cell(self):
        found = {}
        for tile in self.tiles: found.setdefault(tile[0] >> 6, []).append(tile)
        return found
about = json.load(open(source + "/about.json")); starts, regions = about["starts"], about["regions"]; ends = starts[1:] + [about["cells"]]
old_index, new_index = (json.load(open(one + "/index.json"))["regions"] for one in (folder, new_folder)); old_shapes, new_shapes = read(folder + "/shapes.bin"), read(new_folder + "/shapes.bin"); number_of = {region["cell"]: number for number, region in enumerate(new_index)}
now = [number_of[old_index[region]["cell"]] for region in regions]; parents = [0 if "together" in sys.argv else int(new_index[region]["cell"], 16) >> 39 for region in now]
sides = {way: read(f"{source}/{way}.bin") for way in ("from", "to")}; tile_side = {way: numbers(sides[way]["side"], about["cells"]) for way in sides}; mean = numbers(sides["from"]["mean"], about["cells"]); sizes, bundles, wanted, lost, cell_count = {}, {}, {}, 0, 0
about.update(regions=now, bundles=[sorted(set(parents)).index(one) for one in parents], cellNames=[new_index[region]["cell"] for region in now], tileCounts=[new_index[region]["tiles"] for region in now])
def note(kind, path): sizes.setdefault(kind, []).append(os.path.getsize(path))
def rows(side, at): return np.where(at >= 0, side[:, np.maximum(at, 0)], 0)     # nothing where a cell is new
for region, start, end, today, bundle in zip(regions, starts, ends, now, about["bundles"]):
    old, new = Shape(old_shapes[str(region)]), Shape(new_shapes[str(today)]); assert len(old.cells) == end - start and new.count == new_index[today]["tiles"]
    old_cells, new_cells, row = old.by_cell(), new.by_cell(), {cell: at for at, cell in enumerate(old.cells.tolist())}
    at = np.array([row[cell] if old_cells.get(cell) == new_cells[cell] else -1 for cell in new.cells.tolist()]); known = at >= 0; lost += int((~known).sum()); cell_count += len(at); cell_group = new.cells >> SHIFT - 6
    same = np.isin(new.position >> 6, new.cells[known]); tile_at = np.searchsorted(old.position, new.position); group = new.position >> SHIFT
    corrections = read(f"{source}/tiles-{region}.bin")
    def by_tile(streams):                                  # one correction per tile, in the order of today's tiles
        of_old = np.zeros(old.count, "u1")
        for number, name in enumerate("abc"): of_old[old.kind == number] = np.frombuffer(streams[name], "u1")
        found = np.zeros(new.count, "u1"); found[same] = of_old[tile_at[same]]; return found
    own = by_tile(corrections); write(f"{out}/tiles-{today}.bin", {name: own[new.kind == number].tobytes() for number, name in enumerate("abc")})
    for way in ("from", "to"):
        has = np.where(known, np.frombuffer(sides[way]["has"], "u1")[start:end][at], 0).astype("u1")
        streams = {"has": has.tobytes(), "side": steps(rows(tile_side[way][:, start:end], at))}
        if way == "from": streams["mean"] = steps(rows(mean[:, start:end], at))
        bundles.setdefault((way, bundle), {}).update({name + str(today): raw for name, raw in streams.items()}); wanted[way, today] = rows(tile_side[way][:, start:end], at)
        before = read(f"{source}/place-{way}-{region}.bin"); side = rows(numbers(before["side"], end - start), at); own = by_tile(before)
        for g in np.unique(cell_group):
            mine = cell_group == g; streams = {"has": known[mine].astype("u1").tobytes(), "side": steps(side[:, mine])}
            if way == "to": streams["mean"] = steps(rows(numbers(before["mean"], end - start), at)[:, mine])
            for number, name in enumerate("abc"): streams[name] = own[(new.kind == number) & (group == g)].tobytes()
            path = f"{out}/place-{way}-{today}-{g}.bin"; write(path, streams); note("place side " + way, path)
            assert (numbers(read(path)["side"], mine.sum()) == side[:, mine]).all()
for (way, number), streams in bundles.items():
    path = f"{out}/{way}-{number}.bin"; write(path, streams); note("tile side " + way, path); again = read(path)
    for region in now:
        if "side" + str(region) in again: assert (numbers(again["side" + str(region)], wanted[way, region].shape[1]) == wanted[way, region]).all()
json.dump(about, open(out + "/about.json", "w"))
print("cells", cell_count, "without an estimate because they are new or changed", lost)
for kind, own in sizes.items(): print(kind, len(own), "files,", sum(own), "bytes, largest", max(own))
