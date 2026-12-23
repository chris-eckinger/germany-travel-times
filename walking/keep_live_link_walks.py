"""Puts walks of the published link back into a new link's link-tiles.bin, where neither the countries' own lists nor the new link have them.

  python3 -I walking/keep_live_link_walks.py <first> <second>

A tile's list holds only the nearest stops, so a new stop with two trips a day can push out a farther one with many. The walks are those
checks/link_walks_lost.py counts as lost, except the ones that are there and only slower: the new time stands. A walk to a station that is
gone or where nobody may get on or off, and one from a tile neither country has now, stays out. Changes country-data/<second>/link-<first>/;
run it once after link_pair.sh. The same for the walks between stations and for those to stations with the Deutschlandticket (link-ticket-*.bin);
the ticket walks need the same tiles as the published link, else they stay as they are.
"""
import os
import runpy
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "prep"))
from container import read_container, write_container

seen = runpy.run_path(os.path.join(HERE, "..", "checks", "link_walks_lost.py"))          # says what is lost before
old, (known, _) = seen["old_tiles"], seen["everywhere"]
station, there = seen["renumber"](old["access_stations"])
seconds = old["access_seconds"].astype(np.int64)
wanted = seen["walks"](seen["cell_of"](old), station)
in_a_country = np.isin(wanted["tile"], np.concatenate([seen[lists][2][group] for lists in ("own_first", "own_second") for group in ("coarse", "split")]))
missing = there & seen["used"](station) & (seconds < seen["LONGEST"]) & in_a_country & (known[np.minimum(np.searchsorted(known, wanted), len(known) - 1)] != wanted)
path = f"{seen['folder']}/link-tiles.bin"
now = read_container(path)[1]
tile = np.concatenate([seen["cell_of"](now), wanted["tile"][missing]])
stations = np.concatenate([now["access_stations"].astype(np.int64), station[missing]])
times = np.concatenate([now["access_seconds"].astype(np.int64), seconds[missing]])
everywhere = seen["shortest"](seen["everywhere"], (wanted[missing], seconds[missing]))
order = np.lexsort((times, stations, tile))
order = order[np.r_[True, (tile[order][1:] != tile[order][:-1]) | (stations[order][1:] != stations[order][:-1])]]
order = order[np.lexsort((stations[order], times[order], tile[order]))]
tiles, starts = np.unique(tile[order], return_index=True)
write_container(path, "link-tiles", {"h3_low": (tiles & np.uint64(0xFFFFFFFF)).astype("<u4"), "h3_high": (tiles >> np.uint64(32)).astype("<u4"), "access_offsets": np.r_[starts, len(order)].astype("<u4"),
                                     "access_stations": stations[order].astype(now["access_stations"].dtype), "access_seconds": times[order].astype(now["access_seconds"].dtype)}, True)
print(f"{int(missing.sum()):,} live walks put back; now {len(order):,} in {len(tiles):,} tiles")

# between stations: the last lines of the check have worked out both sides already
old, now = seen["live"](f"{seen['first']}-{seen['second']}-footpaths"), read_container(f"{seen['folder']}/link-footpaths.bin")[1]
(source, one), (target, two) = seen["renumber"](old["source"]), seen["renumber"](old["target"])
pairs, seconds = seen["between"](source, target), old["seconds"].astype(np.int64)
known = seen["shortest"](seen["station_walks"](seen["first"], None), seen["station_walks"](seen["second"], seen["canonical"]), (seen["between"](now["source"], now["target"]), now["seconds"]))[0]
missing = one & two & (source != target) & seen["used"](target) & seen["used"](source) & (known[np.minimum(np.searchsorted(known, pairs), len(known) - 1)] != pairs)
if missing.any():
    columns = {name: np.concatenate([now[name].astype(np.int64), more[missing]]) for name, more in (("source", source), ("target", target), ("seconds", seconds))}
    order = np.lexsort((columns["target"], columns["source"]))
    write_container(f"{seen['folder']}/link-footpaths.bin", "link-footpaths", {name: columns[name][order].astype(now[name].dtype) if name in columns else now[name] for name in now}, True)
print(f"{int(missing.sum()):,} live walks between stations put back")

coarse, fine = seen["own_second"][2]["coarse"], seen["own_second"][2]["split"]
split = np.isin(coarse, np.unique([int(seen["h3"].cell_to_parent(seen["h3"].int_to_str(cell), 8), 16) for cell in fine[::7].tolist()]).astype(np.uint64))
for name, cells in (("coarse", coarse), ("fine", np.r_[coarse[~split], fine])):
    path, old = f"{seen['folder']}/link-ticket-{name}.bin", seen["live"](f"{seen['first']}-{seen['second']}-ticket-{name}")
    if old is None:
        continue
    count = len(cells)
    now = read_container(path)[1] if os.path.exists(path) else {"entry_counts": np.zeros(count, dtype="<u2"), "access_stations": np.zeros(0, dtype="<i4"), "access_seconds": np.zeros(0, dtype="<u4")}
    if len(old["entry_counts"]) != count or len(now["entry_counts"]) != count:
        print(f"ticket walks, {name}: other tiles than the live link, left as they are")
        continue
    cells = cells[np.argsort(seen["position"](cells), kind="stable")]
    place_old, place = np.repeat(np.arange(count), old["entry_counts"]), np.repeat(np.arange(count), now["entry_counts"])
    station, there = seen["renumber"](old["access_stations"])
    wanted, seconds = seen["walks"](cells[place_old], station), old["access_seconds"].astype(np.int64)
    known = seen["shortest"](everywhere, (seen["walks"](cells[place], now["access_stations"]), now["access_seconds"]))[0]
    missing = there & seen["used"](station) & (known[np.minimum(np.searchsorted(known, wanted), len(known) - 1)] != wanted)
    place, stations, times = (np.concatenate(pair) for pair in ((place, place_old[missing]), (now["access_stations"].astype(np.int64), station[missing]), (now["access_seconds"].astype(np.int64), seconds[missing])))
    if not len(place):
        continue
    order = np.lexsort((times, place))
    write_container(path, "link-ticket", {"entry_counts": np.bincount(place, minlength=count).astype(now["entry_counts"].dtype), "access_stations": stations[order].astype(now["access_stations"].dtype),
                                          "access_seconds": times[order].astype(now["access_seconds"].dtype)}, True)
    print(f"ticket walks, {name}: {int(missing.sum()):,} live ones put back, now {len(order):,}")
