# Kept detail on a list of 49 places, all of Germany: list = coarse tiles of every place + the mean detail of a few places worked out in full.
#     python3 kept-detail-lists.py FULL COARSE GROUPS SUBSET TILES [LIST]     FULL, COARSE, SUBSET, GROUPS as many.c and groups.cjs write them; TILES: tiles.bin
#     LIST: numbers of the places used, joined by commas; all without it
# Tiles from 10 hours on and the coarse tiles themselves are not counted, as in the note on genetics and web search.
import struct, sys
import numpy as np
BORDERS = np.array([15, 30, 40, 50, 60, 90, 120, 180, 240, 300, 360, 480, 720, 1080]); colour = lambda v: np.digitize(v, BORDERS)
group, subset = (np.fromfile(name, np.int32) for name in sys.argv[3:5]); tiles = len(group)
full, coarse = np.memmap(sys.argv[1], np.float32).reshape(-1, tiles), np.memmap(sys.argv[2], np.float32).reshape(-1, len(subset))
at = np.empty(group.max() + 1, np.int32); at[group[subset]] = np.arange(len(subset)); at = at[group]
assert np.array_equal(full[0][subset], coarse[0])
used = [int(n) for n in sys.argv[6].split(",")] if len(sys.argv) > 6 else list(range(len(full)))
exact = np.mean([full[p] for p in used], 0); rough = np.mean([coarse[p] for p in used], 0)[at]
fine = np.ones(tiles, bool); fine[subset] = False; counted = fine & (exact < 600)
def show(title, guess):
    off = np.abs(guess - exact)[counted]; apart = np.abs(colour(guess) - colour(exact))[counted]
    print("%-34s right colour %5.1f%%, more than one step off %.3f%%, middle error %.2f, 9 of 10 below %.1f, 99 of 100 below %.1f min" % (title, 100 * (apart == 0).mean(), 100 * (apart > 1).mean(), np.median(off), *np.percentile(off, (90, 99))))
def detail(p): return np.asarray(full[p]) - np.asarray(coarse[p])[at]
show("coarse alone", rough); rng = np.random.default_rng(1); order = list(rng.permutation(used)); outcomes = []
for count in (1, 2, 3, 5, 8):
    if count < len(used): show("detail of %d places" % count, rough + np.mean([detail(p) for p in order[:count]], 0))
for turn in range(5): one = rng.permutation(used)[:3]; guess = rough + np.mean([detail(p) for p in one], 0); outcomes.append(100 * (colour(guess) == colour(exact))[counted].mean())
print("five other choices of three places:", " ".join("%.1f" % o for o in outcomes))
if len(used) > 3: d = [detail(p) for p in order[:3]]; show("middle one of 3 instead of mean", rough + np.median(d, 0))
