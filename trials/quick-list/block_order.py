# In which order should the blocks of 128 tiles become exact when a quick picture is already there?
#   block_order.py <tiles.bin of export_inputs.mjs> <quick values> <exact values> [<name>,<latitude>,<longitude> ...]
# Both value files: one 32-bit float per tile, minutes. For each place the blocks within 60 km are used; without a place, all blocks.
# Printed: of the tiles in a wrong colour, how many per cent are left when a quarter, half and three quarters of the blocks are exact.
import struct, sys
import numpy as np
BORDERS = np.array([15, 30, 40, 50, 60, 90, 120, 180, 240, 300, 360, 480, 720, 1080]); BLOCK = 128
data = open(sys.argv[1], "rb").read()
def stream(name):
    for index in range(struct.unpack_from("<I", data, 12)[0]):
        at = 64 + 40 * index
        if name in data[at:at + 24].rstrip(b"\0").decode():
            count, start = struct.unpack_from("<II", data, at + 28)
            return np.frombuffer(data, {1: np.uint8, 2: np.uint16, 4: np.int32}[data[at + 24]], count, start)
latitude, longitude = stream("lat") / 1e7, stream("lon") / 1e7
quick, exact = (np.fromfile(path, np.float32) for path in sys.argv[2:4])
wrong = np.digitize(quick, BORDERS) != np.digitize(exact, BORDERS)
gap = np.abs(quick[:, None] - BORDERS).min(1); error = np.minimum(np.abs(quick - exact), 60)
block, chance = np.arange(len(quick)) // BLOCK, np.random.default_rng(1).random(len(quick))
for text in sys.argv[4:] or ["all,51,10"]:
    name, north, east = text.split(","); north, east = float(north), float(east)
    away = np.hypot((latitude - north) * 111.2, (longitude - east) * 111.2 * np.cos(np.radians(north)))
    middle = np.bincount(block, away) / np.bincount(block); used = np.flatnonzero(middle < (60 if sys.argv[4:] else np.inf)); here = np.isin(block, used)
    own, count = np.searchsorted(used, block[here]), len(used); bad = np.bincount(own, wrong[here], count)
    def left(score):
        done = np.cumsum(bad[np.argsort(-score, kind="stable")]); return "/".join(f"{100 * (1 - done[int(count * part) - 1] / bad.sum()):.0f}" for part in (.25, .5, .75))
    out = {"middle first": left(-middle[used]), "doubt, error taken as 2 min": left(np.bincount(own, np.exp(-gap[here] / 2), count))}
    order = np.lexsort((chance[here], own)); start = np.r_[0, np.flatnonzero(np.diff(own[order])) + 1]
    for sample in (1, 4):                       # the error seen in so many exact tiles of the block
        chosen = np.zeros(len(own)); chosen[order[np.minimum(start[:, None] + np.arange(sample), len(order) - 1)]] = 1
        seen = np.bincount(own, chosen * error[here], count) / np.maximum(np.bincount(own, chosen, count), 1)
        out[f"doubt, error from {sample} exact"] = left(np.bincount(own, np.exp(-gap[here] / np.maximum(seen, .3)[own]), count))
    out["best possible"] = left(bad)
    print(f"{name}: {count} blocks, {100 * wrong[here].mean():.1f}% wrong; " + "; ".join(f"{key} {value}" for key, value in out.items()))
