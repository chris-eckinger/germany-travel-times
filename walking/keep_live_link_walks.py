"""Puts walks of the published link back into a new link's link-tiles.bin, where neither the countries' own lists nor the new link have them.

  python3 -I walking/keep_live_link_walks.py <first> <second>

A tile's list holds only the nearest stops, so a new stop with two trips a day can push out a farther one with many. The walks are those
checks/link_walks_lost.py counts as lost, except the ones that are there and only slower: the new time stands. A walk to a station that is
gone or where nobody may get on or off, and one from a tile neither country has now, stays out. Changes country-data/<second>/link-<first>/;
run it once after link_pair.sh. Lost changes on foot between two stations come back too, into link-footpaths.bin; there also slower ones, where
the stations lie at most BESIDE_METRES apart: two files often place one stop on different sides of the tracks, and the new way then goes over the next
bridge (Copenhagen's coach terminal in Norway's file, 90 m from the one in Denmark's: 111 seconds became 530). The walks to stations with the Deutschlandticket are not touched.
"""
import json
import os
import runpy
import sys

import numpy as np

BESIDE_METRES = 250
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
# live walks known to be wrong: the tile was joined to a path on the other bank of a border river. Per pair the tiles, each with its stations as in the link
wrong = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "countries", "link-walks-left-out.json"))).get(f"{seen['first']}-{seen['second']}", {})
if wrong:
    left_out = np.isin(wanted, np.array([(int(cell, 16), number) for cell, numbers in wrong.items() for number in numbers], dtype=wanted.dtype)) & missing
    missing &= ~left_out
    print(f"{int(left_out.sum()):,} wrong live walks left out (countries/link-walks-left-out.json)")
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
path = f"{seen['folder']}/link-footpaths.bin"
now = read_container(path)[1]
between, station_walks = seen["between"], seen["station_walks"]
known, known_seconds = seen["shortest"](station_walks(seen["first"], None), station_walks(seen["second"], seen["canonical"]), (between(now["source"], now["target"]), now["seconds"]))
wanted = between(source, target)
place = np.minimum(np.searchsorted(known, wanted), len(known) - 1)
new = known[place] != wanted
places = [read_container(f"{seen['ROOT']}/country-data/{country}/built/stations.bin")[1] for country in (seen["first"], seen["second"])]


def degrees(codes, axis):
    own, other = places[0][axis] / 1e7, places[1][axis] / 1e7
    return np.where(codes >= 0, own[np.clip(codes, 0, len(own) - 1)], other[np.clip(-codes - 1, 0, len(other) - 1)])


metres = np.hypot(degrees(source, "latitude_e7") - degrees(target, "latitude_e7"),
                  (degrees(source, "longitude_e7") - degrees(target, "longitude_e7")) * np.cos(np.radians(degrees(source, "latitude_e7")))) * 111195
slower = ~new & (metres <= BESIDE_METRES) & (known_seconds[place] > old["seconds"].astype(np.int64) + seen["SLOWER_SECONDS"])
missing = one & two & (source != target) & seen["used"](source) & seen["used"](target) & (new | slower)
if missing.any():
    pairs, seconds = seen["shortest"]((between(now["source"], now["target"]), now["seconds"]), (wanted[missing], old["seconds"][missing]))
    write_container(path, "link-footpaths", {"source": (pairs["tile"].astype(np.int64) - seen["SHIFT"]).astype(now["source"].dtype), "target": pairs["station"].astype(now["target"].dtype),
                                             "seconds": seconds.astype(now["seconds"].dtype)}, True)
print(f"{int(missing.sum()):,} live changes on foot put back, {int((missing & slower).sum()):,} of them there but slower")
