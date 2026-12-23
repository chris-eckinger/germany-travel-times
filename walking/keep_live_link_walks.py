"""Puts walks of the published link back into a new link's link-tiles.bin, where neither the countries' own lists nor the new link have them.

  python3 -I walking/keep_live_link_walks.py <first> <second>

A tile's list holds only the nearest stops, so a new stop with two trips a day can push out a farther one with many. The walks are those
checks/link_walks_lost.py counts as lost, except the ones that are there and only slower: the new time stands. A walk to a station that is
gone or where nobody may get on or off, and one from a tile neither country has now, stays out. Changes country-data/<second>/link-<first>/;
run it once after link_pair.sh. Lost changes on foot between two stations come back too, into link-footpaths.bin. The walks to stations with the Deutschlandticket are not touched.
"""
import json
import os
import runpy
import sys

import h3
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, "..", "prep")]
import border_waters
from container import read_container, write_container

seen = runpy.run_path(os.path.join(HERE, "..", "checks", "link_walks_lost.py"))          # says what is lost before
old, (known, _) = seen["old_tiles"], seen["everywhere"]
station, there = seen["renumber"](old["access_stations"])
seconds = old["access_seconds"].astype(np.int64)
wanted = seen["walks"](seen["cell_of"](old), station)
in_a_country = np.isin(wanted["tile"], np.concatenate([seen[lists][2][group] for lists in ("own_first", "own_second") for group in ("coarse", "split")]))
missing = there & seen["used"](station) & (seconds < seen["LONGEST"]) & in_a_country & (known[np.minimum(np.searchsorted(known, wanted), len(known) - 1)] != wanted)
# live walks known to be wrong: the tile was joined to a path on the other bank of a border river. Per pair the tiles, each with its stations as in the link
wrong = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "countries", "link-walks-left-out.json"))).get(f"{seen['first']}-{seen['second']}", {})
if wrong:
    left_out = np.isin(wanted, np.array([(int(cell, 16), number) for cell, numbers in wrong.items() for number in numbers], dtype=wanted.dtype)) & missing
    missing &= ~left_out
    print(f"{int(left_out.sum()):,} wrong live walks left out (countries/link-walks-left-out.json)")
# nor straight lines over a border river that stand in for a walk (border_waters.py)
rows = np.flatnonzero(missing)
at = np.array([h3.cell_to_latlng(h3.int_to_str(int(cell))) for cell in wanted["tile"][rows]]).reshape(-1, 2)
places = [read_container(os.path.join(HERE, "..", "country-data", seen[name], "built", "stations.bin"))[1] for name in ("first", "second")]
number = station[rows]
to = np.array([[places[code < 0][name][code if code >= 0 else -code - 1] / 1e7 for name in ("latitude_e7", "longitude_e7")] for code in number.tolist()]).reshape(-1, 2)
over = border_waters.crosses(seen["first"], seen["second"], at[:, 0], at[:, 1], to[:, 0], to[:, 1]) & border_waters.is_stand_in(seconds[rows], at[:, 0], at[:, 1], to[:, 0], to[:, 1])
missing[rows[over]] = False
if over.any():
    print(f"{int(over.sum()):,} straight lines over a border river left out")
path = f"{seen['folder']}/link-tiles.bin"
now = read_container(path)[1]
tile = np.concatenate([seen["cell_of"](now), wanted["tile"][missing]])
stations = np.concatenate([now["access_stations"].astype(np.int64), station[missing]])
times = np.concatenate([now["access_seconds"].astype(np.int64), seconds[missing]])
order = np.lexsort((times, stations, tile))
order = order[np.r_[True, (tile[order][1:] != tile[order][:-1]) | (stations[order][1:] != stations[order][:-1])][:len(order)]]          # a link may have no walk at all
order = order[np.lexsort((stations[order], times[order], tile[order]))]
tiles, starts = np.unique(tile[order], return_index=True)
write_container(path, "link-tiles", {"h3_low": (tiles & np.uint64(0xFFFFFFFF)).astype("<u4"), "h3_high": (tiles >> np.uint64(32)).astype("<u4"), "access_offsets": np.r_[starts, len(order)].astype("<u4"),
                                     "access_stations": stations[order].astype(now["access_stations"].dtype), "access_seconds": times[order].astype(now["access_seconds"].dtype)}, True)
print(f"{int(missing.sum()):,} live walks put back; now {len(order):,} in {len(tiles):,} tiles")

# changes on foot, for example between two stops in Italy that no path file near South Tyrol reaches
old = seen["live"](f"{seen['first']}-{seen['second']}-footpaths")
(source, one), (target, two) = seen["renumber"](old["source"]), seen["renumber"](old["target"])
of = lambda country, to_canonical: seen["station_walks"](country, to_canonical)[0]
path = f"{seen['folder']}/link-footpaths.bin"
now = read_container(path)[1]
known = np.concatenate([of(seen["first"], None), of(seen["second"], seen["canonical"]), seen["between"](now["source"], now["target"])])
missing = one & two & (source != target) & seen["used"](source) & seen["used"](target) & ~np.isin(seen["between"](source, target), known)
if missing.any():
    write_container(path, "link-footpaths", {name: np.r_[now[name], added[missing].astype(now[name].dtype)] for name, added in (("source", source), ("target", target), ("seconds", old["seconds"]))}, True)
print(f"{int(missing.sum()):,} live changes on foot put back")
