"""Every walk of the live link, one by one: does the new link still have it? Run by link_pair.sh after link_against_live.py. Reads only.

  python3 -I checks/link_walks_lost.py <first> <second>

A walk is the same when tile (or station) and station are: stations are found again by name and place, at most MOVED_METRES away, because numbers
change with every timetable. Lost is a walk that neither the countries' own lists nor the new link have; those that are there but more than
SLOWER_SECONDS longer are counted apart (many after new paths or slopes); walks to a
station that is gone, or where nobody may get on or off (border points such as "Bad Bentheim(Gr)"), are counted apart. The live files are those of docs/ in the last commit of this checkout. Exit code 0 always: a loss can
have a reason (another end, a station without trips, the shorter walk to its twin), but it needs one.
"""
import collections
import json
import os
import subprocess
import sys
import tempfile

import h3
import numpy as np

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
sys.path.insert(0, os.path.join(ROOT, "prep"))
from container import read_container

MOVED_METRES, SLOWER_SECONDS, LONGEST, SHIFT = 100, 60, 65535, 2**32
first, second = sys.argv[1:3]
folder = f"{ROOT}/country-data/{second}/link-{first}"
git = lambda *words: subprocess.run(["git", "-C", ROOT, *words], check=True, capture_output=True).stdout
live_files = {os.path.basename(path): path for path in git("ls-tree", "-r", "--name-only", "HEAD", "docs/data").decode().split()}


def live(name):
    found = [path for file, path in live_files.items() if file.startswith(name + ".") and file.endswith(".bin")]
    if len(found) != 1:
        return None
    with tempfile.NamedTemporaryFile() as handle:
        handle.write(git("cat-file", "blob", f"HEAD:{found[0]}")), handle.flush()
        return read_container(handle.name)[1]


def names_of(stations):
    text, offsets = stations["names_utf8"].tobytes(), stations["name_offsets"].tolist()
    return [text[low:high].decode() for low, high in zip(offsets[:-1], offsets[1:])]


def new_numbers(country):
    """old number -> new number or -1, and the names now"""
    old, new = live("stations" if country == "germany" else f"{country}-stations"), read_container(f"{ROOT}/country-data/{country}/built/stations.bin")[1]
    by_name, names = collections.defaultdict(list), names_of(new)
    for number, name in enumerate(names):
        by_name[name].append(number)
    result = np.full(len(old["latitude_e7"]), -1, dtype=np.int64)
    for number, name in enumerate(names_of(old)):
        candidates = np.array(by_name.get(name, []), dtype=np.int64)
        if len(candidates):
            north = (new["latitude_e7"][candidates].astype(np.int64) - int(old["latitude_e7"][number])) * 0.0111195
            east = (new["longitude_e7"][candidates].astype(np.int64) - int(old["longitude_e7"][number])) * 0.0111195 * np.cos(np.radians(old["latitude_e7"][number] / 1e7))
            best = int(np.argmin(np.hypot(north, east)))
            result[number] = candidates[best] if np.hypot(north, east)[best] <= MOVED_METRES else -1
    return result, names


old_tiles = live(f"{first}-{second}-tiles")
if old_tiles is None:
    sys.exit(0)
(numbers_first, names_first), (numbers_second, names_second) = new_numbers(first), new_numbers(second)
link = read_container(f"{folder}/link-stations.bin")[1]
canonical = -np.arange(len(names_second), dtype=np.int64) - 1             # one number for a station of both: the first country's
canonical[link["same_second"]] = link["same_first"]
name_of = lambda code: names_first[code] if code >= 0 else names_second[-code - 1]


def renumber(codes):
    """The numbers of today, and whether the station is still there."""
    codes = codes.astype(np.int64)
    home, abroad = numbers_first[np.maximum(codes, 0) if len(numbers_first) else 0], numbers_second[np.maximum(-codes - 1, 0)]
    return np.where(codes >= 0, home, np.where(abroad >= 0, canonical[np.maximum(abroad, 0)], 0)), np.where(codes >= 0, home >= 0, abroad >= 0)


def boarded(name):
    """Per station whether somebody may get on or off there on any kind of day (the walking programs' own input, bits 1 to 4)."""
    path = f"{ROOT}/data/{second}/work/walk/{name}_stations.bin"
    return np.fromfile(path, dtype=[("latitude", "<f8"), ("longitude", "<f8"), ("flag", "<u8")])["flag"] >> np.uint64(1) & np.uint64(15) > 0 if os.path.exists(path) else np.ones(2**20, dtype=bool)


boarded_first, boarded_second = boarded("first"), boarded("own")
twin = np.full(len(names_first), -1, dtype=np.int64)
twin[link["same_first"]] = link["same_second"]


def used(codes):
    own_twin = twin[np.maximum(codes, 0)]
    return np.where(codes >= 0, boarded_first[np.maximum(codes, 0)] | (own_twin >= 0) & boarded_second[np.maximum(own_twin, 0)], boarded_second[np.maximum(-codes - 1, 0)])


WALK = np.dtype([("tile", "<u8"), ("station", "<i8")])


def walks(tiles, stations):
    result = np.zeros(len(tiles), dtype=WALK)
    result["tile"], result["station"] = tiles, stations
    return result


def shortest(*lists):
    """Several (walks, seconds) as one sorted list with the shortest time of each."""
    every, seconds = np.concatenate([one[0] for one in lists]), np.concatenate([one[1].astype(np.int64) for one in lists])
    order = np.lexsort((seconds, every["station"], every["tile"]))
    every, seconds = every[order], seconds[order]
    only = np.r_[True, every[1:] != every[:-1]] if len(every) else np.zeros(0, dtype=bool)
    return every[only], seconds[only]


def report(what, wanted, seconds, there, known, start_name):
    place = np.minimum(np.searchsorted(known[0], wanted), len(known[0]) - 1)
    unused = there & ~used(wanted["station"])
    wanted_here, found = there & ~unused & (seconds < LONGEST), known[0][place] == wanted
    lost, more = wanted_here & ~found, known[1][place] - seconds.astype(np.int64)
    slower, much = wanted_here & found & (more > SLOWER_SECONDS), wanted_here & found & (more > 300) & (known[1][place] > 1.4 * seconds)
    count = int(lost.sum())
    print(f"{what}: {len(wanted):,} live, {int((~there).sum()):,} to a station that is gone, {int(unused.sum()):,} to one where nobody may get on or off, {count:,} LOST" + (f" at {len(np.unique(wanted['tile'][lost])):,} {start_name}" if count else ""))
    if (wanted_here & found).any():
        print(f"  there but over {SLOWER_SECONDS} s slower: {int(slower.sum()):,}; more than 1.4 times and 5 minutes slower: {int(much.sum()):,}; half of all take up to {np.median((known[1][place] / np.maximum(seconds, 1))[wanted_here & found]):.3f} times as long")
    if count:
        times = np.sort(seconds[lost])
        print(f"  their length: from {times[0] / 60:.0f} min, half of them up to {times[count // 2] / 60:.0f} min, the longest {times[-1] / 60:.0f} min; most often to: "
              + ", ".join(f"{name_of(code)} ({number:,})" for code, number in collections.Counter(wanted["station"][lost].tolist()).most_common(6)))


def own_lists(country, to_canonical):
    keys, times, cells_of = [], [], {}
    described = json.load(open(f"{ROOT}/country-data/{country}/tiles/tiles.json"))["groups"]
    for group in ("coarse", "split"):
        cells = []
        for piece in described[group]["parts"]:
            part = read_container(f"{ROOT}/country-data/{country}/tiles/{piece['file']}")[1]
            cells.append(part["h3_low"].astype(np.uint64) | part["h3_high"].astype(np.uint64) << np.uint64(32))
            stations = part["access_stations"].astype(np.int64)
            keys.append(walks(np.repeat(cells[-1], np.diff(part["access_offsets"].astype(np.int64))), stations if to_canonical is None else to_canonical[stations]))
            times.append(part["access_seconds"])
        cells_of[group] = np.concatenate(cells)
    return np.concatenate(keys), np.concatenate(times), cells_of


cell_of = lambda part: np.repeat(part["h3_low"].astype(np.uint64) | part["h3_high"].astype(np.uint64) << np.uint64(32), np.diff(part["access_offsets"].astype(np.int64)))
own_first, own_second, now = own_lists(first, None), own_lists(second, canonical), read_container(f"{folder}/link-tiles.bin")[1]
everywhere = shortest(own_first[:2], own_second[:2], (walks(cell_of(now), now["access_stations"]), now["access_seconds"]))
stations, there = renumber(old_tiles["access_stations"])
report("walks from tiles", walks(cell_of(old_tiles), stations), old_tiles["access_seconds"], there, everywhere, "tiles")


def station_walks(country, to_canonical):
    paths = read_container(f"{ROOT}/country-data/{country}/tiles/footpaths.bin")[1]
    source, target = np.repeat(np.arange(len(paths["footpath_offsets"]) - 1), np.diff(paths["footpath_offsets"].astype(np.int64))), paths["footpath_targets"].astype(np.int64)
    return (between(source, target) if to_canonical is None else between(to_canonical[source], to_canonical[target])), paths["footpath_seconds"]


between = lambda source, target: walks((source.astype(np.int64) + SHIFT).astype(np.uint64), target)       # stations of the second country are below 0
old, now = live(f"{first}-{second}-footpaths"), read_container(f"{folder}/link-footpaths.bin")[1]
(source, one), (target, two) = renumber(old["source"]), renumber(old["target"])
report("walks between stations", between(source, target), old["seconds"], one & two & (source != target), shortest(station_walks(first, None), station_walks(second, canonical), (between(now["source"], now["target"]), now["seconds"])), "stations")

# the walks to covered stations, tile by tile in the order of the page (link_walking.py, ticket-finish)
coarse, fine = own_second[2]["coarse"], own_second[2]["split"]
position = lambda cells: (cells & np.uint64((1 << 52) - 1)) >> np.uint64(18)
split = np.isin(coarse, np.unique([int(h3.cell_to_parent(h3.int_to_str(cell), 8), 16) for cell in fine[::7].tolist()]).astype(np.uint64))
for name, cells in (("coarse", coarse), ("fine", np.r_[coarse[~split], fine])):
    old = live(f"{first}-{second}-ticket-{name}")
    if old is None:
        continue
    if not os.path.exists(f"{folder}/link-ticket-{name}.bin"):
        print(f"ticket walks, {name}: NO FILE any more, {len(old['access_seconds']):,} live")
        continue
    now, cells = read_container(f"{folder}/link-ticket-{name}.bin")[1], cells[np.argsort(position(cells), kind="stable")]
    if len(old["entry_counts"]) != len(cells) or len(now["entry_counts"]) != len(cells):
        print(f"ticket walks, {name}: other tiles than the live link, not compared one by one")
        continue
    stations, there = renumber(old["access_stations"])
    report(f"ticket walks, {name}", walks(np.repeat(cells, old["entry_counts"]), stations), old["access_seconds"], there,
           shortest(everywhere, (walks(np.repeat(cells, now["entry_counts"]), now["access_stations"]), now["access_seconds"])), "tiles")
