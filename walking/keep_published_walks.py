"""Keeps the walks across a border that a link had before and that a build from border strips cannot find again.

  python3 -I walking/keep_published_walks.py <first country> <second country> [<published site, default docs>]

A country delivered finished brings only the paths within 25 km of its borders, so build_country.sh calculates only tiles near them. The published link was
made from the whole path networks. Without this step the tiles further inland lose their nearest train station abroad and, under "D-Ticket only",
their nearest covered stations: 640,000 of 1.2 million walks for the fine tiles of the Netherlands. Run after the steps "walking" and "ticket";
reads and writes data/<second>/link-<first>/, and run twice it changes nothing. Taken over is what neither the countries' own lists nor the new
link have as short. Stations are found again by name and place (at most 100 metres moved; Germany's numbers change with every timetable); a walk
to a station that is gone is dropped. Points where nobody may get on or off stay, because a change on foot may lead on from there.
"""
import glob
import json
import os
import sys

import h3
import numpy as np

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
sys.path.insert(0, os.path.join(ROOT, "prep"))
from container import read_container, write_container

MOVED_METRES, LONGEST = 100, 65535
first, second = sys.argv[1:3]
site = sys.argv[3] if len(sys.argv) > 3 else os.path.join(ROOT, "docs")
folder = os.path.join(ROOT, f"data/{second}/link-{first}")


def published(name):
    found = glob.glob(f"{site}/data/countries/{name}.*.bin")
    assert len(found) == 1, (name, found)
    return read_container(found[0])[1]


def names_of(stations):
    text, offsets = stations["names_utf8"].tobytes(), stations["name_offsets"].tolist()
    return [text[low:high] for low, high in zip(offsets[:-1], offsets[1:])]


def new_numbers(country):
    """old number -> new number or -1"""
    manifest = json.load(open(f"{site}/manifest.json"))
    old = read_container(f"{site}/{manifest['stations']['file']['file']}")[1] if country == "germany" else published(f"{country}-stations")
    new = read_container(f"{ROOT}/data/{country}/built/stations.raw.bin")[1]
    by_name = {}
    for number, name in enumerate(names_of(new)):
        by_name.setdefault(name, []).append(number)
    result = np.full(len(old["latitude_e7"]), -1, dtype=np.int64)
    for number, name in enumerate(names_of(old)):
        candidates = np.array(by_name.get(name, []), dtype=np.int64)
        if len(candidates):
            north = (new["latitude_e7"][candidates].astype(np.int64) - int(old["latitude_e7"][number])) * 0.0111195
            east = (new["longitude_e7"][candidates].astype(np.int64) - int(old["longitude_e7"][number])) * 0.0111195 * np.cos(np.radians(old["latitude_e7"][number] / 1e7))
            best = int(np.argmin(np.hypot(north, east)))
            if np.hypot(north, east)[best] <= MOVED_METRES:
                result[number] = candidates[best]
    print(f"{country}: {len(result):,} stations before, {len(new['latitude_e7']):,} now; {int((result < 0).sum()):,} not found again")
    return result, len(new["latitude_e7"])


(numbers_first, _), (numbers_second, count_second) = new_numbers(first), new_numbers(second)
link = read_container(f"{folder}/link-stations.bin")[1]
canonical = -np.arange(count_second, dtype=np.int64) - 1                  # one number for a station of both: the first country's
canonical[link["same_second"]] = link["same_first"]


def renumber(codes):
    codes = codes.astype(np.int64)
    home, abroad = numbers_first[np.maximum(codes, 0)], numbers_second[np.maximum(-codes - 1, 0)]
    result = np.where(codes >= 0, home, np.where(abroad >= 0, canonical[np.maximum(abroad, 0)], 0))
    return result, np.where(codes >= 0, home >= 0, abroad >= 0)


WALK = np.dtype([("tile", "<u8"), ("station", "<i8")])


def walks(tiles, stations):
    result = np.zeros(len(tiles), dtype=WALK)
    result["tile"], result["station"] = tiles, stations
    return result


def as_short(wanted, wanted_seconds, lists, list_seconds):
    """Whether sorted lists hold the walk, as short or shorter."""
    place = np.minimum(np.searchsorted(lists, wanted), len(lists) - 1)
    return (lists[place] == wanted) & (list_seconds[place] <= wanted_seconds) if len(lists) else np.zeros(len(wanted), dtype=bool)


def sorted_walks(every, seconds):
    order = np.lexsort((seconds, every["station"], every["tile"]))
    every, seconds = every[order], seconds[order].astype(np.int64)
    only = np.r_[True, every[1:] != every[:-1]]
    return every[only], seconds[only]


def join(now, now_seconds, before, before_seconds, listed):
    """Both together; the shorter of two; without what the countries' own lists hold as short."""
    fresh = ~as_short(before, before_seconds, *listed)
    every, seconds = np.concatenate([now, before[fresh]]), np.concatenate([now_seconds, before_seconds[fresh]]).astype(np.int64)
    order = np.lexsort((seconds, every["station"], every["tile"]))
    every, seconds = every[order], seconds[order]
    only = np.r_[True, every[1:] != every[:-1]]
    every, seconds = every[only], seconds[only]
    place = np.searchsorted(np.sort(now), every)
    old_place = np.sort(now)[np.minimum(place, len(now) - 1)] == every if len(now) else np.zeros(len(every), dtype=bool)
    shorter = int(old_place.sum()) and int((seconds[old_place] < now_seconds[np.argsort(now)][np.searchsorted(np.sort(now), every[old_place])]).sum())
    return every, seconds, int((~old_place).sum()), int(shorter)


def own_lists(country, to_canonical):
    keys, times, cells_of = [], [], {}
    for group in ("coarse", "split"):
        cells = []
        for path in sorted(glob.glob(f"{ROOT}/data/{country}/tiles/{group}-*.bin")) or sorted(glob.glob(f"{ROOT}/country-data/{country}/tiles/{group}-*.bin")):
            part = read_container(path)[1]
            cell = part["h3_low"].astype(np.uint64) | part["h3_high"].astype(np.uint64) << np.uint64(32)
            cells.append(cell)
            stations = part["access_stations"].astype(np.int64)
            keys.append(walks(np.repeat(cell, np.diff(part["access_offsets"].astype(np.int64))), to_canonical[stations] if to_canonical is not None else stations))
            times.append(part["access_seconds"])
        cells_of[group] = np.concatenate(cells)
    return np.concatenate(keys), np.concatenate(times), cells_of


own, own_seconds, cells_of = own_lists(second, canonical)
own_first, own_first_seconds, _ = own_lists(first, None)
listed = sorted_walks(np.concatenate([own, own_first]), np.concatenate([own_seconds, own_first_seconds]))

# more stations for tiles
old, now = published(f"{first}-{second}-tiles"), read_container(f"{folder}/link-tiles.bin")[1]
cell_of = lambda part: np.repeat(part["h3_low"].astype(np.uint64) | part["h3_high"].astype(np.uint64) << np.uint64(32), np.diff(part["access_offsets"].astype(np.int64)))
stations, there = renumber(old["access_stations"])
there &= old["access_seconds"] < LONGEST
every, seconds, added, shorter = join(walks(cell_of(now), now["access_stations"]), now["access_seconds"], walks(cell_of(old)[there], stations[there]), old["access_seconds"][there], listed)
order = np.lexsort((seconds, every["tile"]))
every, seconds = every[order], seconds[order]
tiles, starts = np.unique(every["tile"], return_index=True)
write_container(f"{folder}/link-tiles.bin", "link-tiles", {
    "h3_low": (tiles & np.uint64(0xFFFFFFFF)).astype("<u4"), "h3_high": (tiles >> np.uint64(32)).astype("<u4"),
    "access_offsets": np.r_[starts, len(every)].astype("<u4"), "access_stations": every["station"].astype("<i4"), "access_seconds": seconds.astype("<u2")}, True)
print(f"walks of tiles: {len(old['access_seconds']):,} before, {len(now['access_seconds']):,} calculated, {added:,} kept from before, {shorter:,} shorter before; {len(every):,} now")
in_link = sorted_walks(np.concatenate([listed[0], every]), np.concatenate([listed[1], seconds]))

# walks between stations, both ways; here a "tile" is the station it starts from
def station_walks(country, to_canonical):
    paths = read_container(f"{ROOT}/data/{country}/tiles/footpaths.bin" if os.path.exists(f"{ROOT}/data/{country}/tiles/footpaths.bin") else f"{ROOT}/country-data/{country}/tiles/footpaths.bin")[1]
    source, target = np.repeat(np.arange(len(paths["footpath_offsets"]) - 1), np.diff(paths["footpath_offsets"].astype(np.int64))), paths["footpath_targets"].astype(np.int64)
    return (between(source, target) if to_canonical is None else between(to_canonical[source], to_canonical[target])), paths["footpath_seconds"]


SHIFT = 2**32                          # stations of the second country are below 0
between = lambda source, target: walks((source.astype(np.int64) + SHIFT).astype(np.uint64), target)
old, now = published(f"{first}-{second}-footpaths"), read_container(f"{folder}/link-footpaths.bin")[1]
(source, one), (target, two) = renumber(old["source"]), renumber(old["target"])
there = one & two & (source != target)
paths_first, paths_second = station_walks(first, None), station_walks(second, canonical)
known = sorted_walks(np.concatenate([paths_first[0], paths_second[0]]), np.concatenate([paths_first[1], paths_second[1]]))
every, seconds, added, shorter = join(between(now["source"], now["target"]), now["seconds"], between(source[there], target[there]), old["seconds"][there], known)
write_container(f"{folder}/link-footpaths.bin", "link-footpaths", {
    "source": (every["tile"].astype(np.int64) - SHIFT).astype("<i4"), "target": every["station"].astype("<i4"), "seconds": seconds.astype(now["seconds"].dtype)}, True)
print(f"walks between stations: {len(old['seconds']):,} before, {len(now['seconds']):,} calculated, {added:,} kept from before, {shorter:,} shorter before; {len(every):,} now")

# the walks to covered stations, tile by tile in the order of the page (link_walking.py, ticket-finish)
coarse, fine = cells_of["coarse"], cells_of["split"]
position = lambda cells: (cells & np.uint64((1 << 52) - 1)) >> np.uint64(18)
split = np.isin(coarse, np.unique([int(h3.cell_to_parent(h3.int_to_str(cell), 8), 16) for cell in fine[::7].tolist()]).astype(np.uint64))
for name, cells in (("coarse", coarse), ("fine", np.r_[coarse[~split], fine])):
    if not os.path.exists(f"{folder}/link-ticket-{name}.bin"):
        continue
    cells = cells[np.argsort(position(cells), kind="stable")]
    old, now = published(f"{first}-{second}-ticket-{name}"), read_container(f"{folder}/link-ticket-{name}.bin")[1]
    assert len(old["entry_counts"]) == len(now["entry_counts"]) == len(cells), "not the same tiles as before"
    row = lambda part: np.repeat(np.arange(len(cells), dtype=np.uint64), part["entry_counts"])
    stations, there = renumber(old["access_stations"])
    known = as_short(walks(cells[row(old)[there]], stations[there]), old["access_seconds"][there], *in_link)
    before, before_seconds = walks(row(old)[there], stations[there])[~known], old["access_seconds"][there][~known]
    every, seconds, added, shorter = join(walks(row(now), now["access_stations"]), now["access_seconds"], before, before_seconds, (np.zeros(0, dtype=WALK), np.zeros(0)))
    order = np.lexsort((seconds, every["tile"]))
    every, seconds = every[order], seconds[order]
    write_container(f"{folder}/link-ticket-{name}.bin", "link-ticket", {
        "entry_counts": np.bincount(every["tile"].astype(np.int64), minlength=len(cells)).astype("<u2"), "access_stations": every["station"].astype("<i4"), "access_seconds": seconds.astype("<u4")}, True)
    print(f"ticket lists, {name}: {len(old['access_seconds']):,} walks before, {len(now['access_seconds']):,} calculated, {added:,} kept from before, {shorter:,} shorter before; {len(every):,} now")
