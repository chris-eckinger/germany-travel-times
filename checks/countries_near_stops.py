"""Looks for stops of two countries' files that stand beside each other without a way to change between them: neither taken for one station nor
joined by a walk. Such a gap cut Narvik in two: the trains from Sweden ended at one station, the Norwegian buses left from another, 40 m away.
No other check sees it, because no trip is lost and no tile gets slower.

  python3 -I checks/countries_near_stops.py <site folder> [<country>,<country>,...] [all]

Reads only the packaged site, as the page does: all countries (or those named, with Germany) are on, stations taken for one by any link are one, and
walks count from every country's file and every link. Walks through a third stop do not count, the page does not chain them either.

Left out are pairs of which a file has already judged the walk: where the country they lie in knows both stops, its own path network says whether one can
walk from one to the other (a river or a railway makes the way longer than the page counts). What remains nobody has looked at.

Left out too are stops with a walk to a nearer stop of the other file: walks leave out a stop when nearer ones serve all its lines.

  FAILED   at most SAME_PLACE metres apart: one place, and one cannot change there
  look     further apart, within the reach of the page's estimated walks (web/settings.js: 500 m of walking, about 380 m straight): only the number is given,
           with "all" as the last argument the stops too
Two countries without a link are marked "no link": there nothing is joined yet, and nothing counts as a failure. Exit code 1 if anything failed.
"""
import json
import os
import sys

REPOSITORY = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
sys.path.insert(0, os.path.join(REPOSITORY, "prep"))
import numpy as np
from scipy.spatial import cKDTree

from apart_walks import DETOUR, EXTRA_SECONDS, LONGEST_METRES, METRES_PER_SECOND
from container import read_container

REACH = (LONGEST_METRES - EXTRA_SECONDS * METRES_PER_SECOND) / DETOUR
SAME_PLACE = 150
arguments = sys.argv[1:]
show_all = arguments[-1] == "all" and bool(arguments.pop())
site, wanted = arguments[0], arguments[1].split(",") if len(arguments) > 1 else None
listed, home = json.load(open(f"{site}/countries.json")), json.load(open(f"{site}/manifest.json"))


def read(entry):
    while isinstance(entry, dict):
        entry = entry["file"]
    return read_container(f"{site}/{entry}")[1]


entries = {"germany": home, **{name: entry for name, entry in listed["countries"].items() if wanted is None or name in wanted}}
belongs_to = {name: name for name in entries}
for entry in listed.get("sets", []):
    if entry["country"] in entries:              # an additional set of stops, such as Paris and Lyon
        entries[entry["key"]], belongs_to[entry["key"]] = entry, entry["country"]
stations, offset, total = {}, {}, 0
for name, entry in entries.items():
    stations[name], offset[name] = read(entry["stations"]), total
    total += len(stations[name]["latitude_e7"])
one = list(range(total))                         # the lowest number of every station that several files know


def lowest(station):
    while one[station] != station:
        one[station] = one[one[station]]
        station = one[station]
    return station


links = [link for link in listed["links"] if all(name in entries for name in link["countries"])]
linked = {frozenset(link["countries"]) for link in links}
for link in links:
    first, second = (offset[name] for name in link["countries"])
    same = read(link["stations"])
    for a, b in zip(same["same_first"].tolist(), same["same_second"].tolist()):
        a, b = lowest(first + a), lowest(second + b)
        one[max(a, b)] = min(a, b)
one = np.array([lowest(station) for station in range(total)])
walks = []                                       # both numbers of a walk in one, smaller first: every walk goes both ways
for name, entry in entries.items():
    if entry.get("footpaths"):
        paths = read(entry["footpaths"])
        if "footpath_offsets" in paths:
            walks.append((offset[name] + np.repeat(np.arange(len(paths["footpath_offsets"]) - 1), np.diff(paths["footpath_offsets"].astype(np.int64))), offset[name] + paths["footpath_targets"].astype(np.int64)))
    if entry.get("between"):                     # the walks between an additional set and its country
        paths = read(entry["between"])
        walks.append((offset[name] + np.repeat(np.arange(len(paths["footpath_offsets"]) - 1), np.diff(paths["footpath_offsets"].astype(np.int64))), offset[belongs_to[name]] + paths["footpath_targets"].astype(np.int64)))
for link in links:
    first, second = (offset[name] for name in link["countries"])
    paths = read(link["footpaths"])
    walks.append(tuple(np.where(codes >= 0, first + codes, second - codes - 1) for codes in (paths["source"].astype(np.int64), paths["target"].astype(np.int64))))
pair_number = lambda a, b: np.minimum(a, b) * total + np.maximum(a, b)
walked = np.unique(np.concatenate([pair_number(one[a], one[b]) for a, b in walks]))
has_walk = lambda a, b: walked[np.minimum(np.searchsorted(walked, pair_number(a, b)), len(walked) - 1)] == pair_number(a, b)

latitude, longitude = (np.concatenate([stations[name][stream] for name in entries]) / 1e7 for stream in ("latitude_e7", "longitude_e7"))
served = np.concatenate([stations[name]["served_days"] != 0 for name in entries])
trains = np.concatenate([stations[name]["train_station"] != 0 for name in entries])
radians = np.radians(np.stack([latitude, longitude]))
points = 6371008.8 * np.stack([np.cos(radians[0]) * np.cos(radians[1]), np.cos(radians[0]) * np.sin(radians[1]), np.sin(radians[0])], axis=1)


def label(station):
    name = [name for name in entries if offset[name] <= station][-1]
    offsets, number = stations[name]["name_offsets"], station - offset[name]
    return ("train " if trains[station] else "") + stations[name]["names_utf8"][offsets[number]:offsets[number + 1]].tobytes().decode()


# The files that know a station, as bits: a file counts for stations of its own country only, the walks elsewhere are not its own.
known = np.zeros(total, dtype=np.int64)
for bit, (name, held) in enumerate(stations.items()):
    at_home = held["at_home"] != 0 if "at_home" in held else np.ones(len(held["latitude_e7"]), dtype=bool)
    np.bitwise_or.at(known, one[offset[name]:offset[name] + len(at_home)][at_home], 1 << bit)
sets = {name: 1 << bit for bit, name in enumerate(entries) if belongs_to[name] != name}
for name, bit in sets.items():                   # a set and its country have real walks between them: both count as one file
    own = 1 << list(entries).index(belongs_to[name])
    known |= np.where(known & bit, own, 0)

names, failures = list(entries), 0
trees = {name: cKDTree(points[offset[name]:offset[name] + len(stations[name]["latitude_e7"])]) for name in names}
for at, name in enumerate(names):
    for other in names[at + 1:]:
        if belongs_to[name] == belongs_to[other]:
            continue
        near = trees[name].sparse_distance_matrix(trees[other], REACH, output_type="coo_matrix")
        a, b, metres = near.row + offset[name], near.col + offset[other], near.data
        keep = served[a] & served[b] & (one[a] != one[b]) & ((known[one[a]] & known[one[b]]) == 0) & ~has_walk(one[a], one[b])
        # A stop that has its walks to nearer stops of the other file took part in the calculation: the walks leave out a stop when nearer ones serve all its lines.
        nearest_walk = {}
        for far, one_stop, two_stop in zip(metres[there := has_walk(one[a], one[b])].tolist(), a[there].tolist(), b[there].tolist()):
            for stop, file in ((one_stop, other), (two_stop, name)):
                nearest_walk[stop, file] = min(far, nearest_walk.get((stop, file), far))
        keep &= np.array([min(nearest_walk.get((i, other), np.inf), nearest_walk.get((j, name), np.inf)) > far if passed else False for i, j, far, passed in zip(a.tolist(), b.tolist(), metres.tolist(), keep.tolist())], dtype=bool)
        rows = sorted(zip(metres[keep].tolist(), a[keep].tolist(), b[keep].tolist()))
        if not rows:
            continue
        has_link = frozenset((belongs_to[name], belongs_to[other])) in linked
        close = sum(far <= SAME_PLACE for far, _, _ in rows)
        failures += close if has_link else 0
        print(f"\n{name} - {other}{'' if has_link else ', no link'}: {close} pairs of stops at most {SAME_PLACE} m apart without a walk, {len(rows) - close} more to look at")
        for far, one_stop, two_stop in rows:
            if far <= SAME_PLACE or show_all:
                print(f"  {far:4.0f} m  {latitude[one_stop]:.4f}, {longitude[one_stop]:.4f}  {label(one_stop)}  |  {label(two_stop)}")
print(f"\n{'FAILED' if failures else 'ok'}: {failures} pairs in countries that are joined")
sys.exit(1 if failures else 0)
