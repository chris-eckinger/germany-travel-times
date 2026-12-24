"""Puts walks of an earlier build of the same country back into its new tiles where the new lists no longer hold them.

  python3 -I walking/keep_earlier_walks.py <earlier tiles folder> <earlier stations.bin> <new tiles folder> <new stations.bin> --same-paths
  ...                                   the same four, then --network <walk graph> <stations input> [options of build_walking_tables, as for the new tiles]

A tile's list holds the three nearest stops beyond 800 metres. When a stop with two trips a day starts to be served, it takes the place of a farther
stop with many, and the tile becomes slower to reach though nothing on the way has changed. The time of a walk depends only on the tile, the stop
and the paths. Both builds must have the same tiles. With --same-paths they must have the same walk graph too, and the earlier times stand; with --network
every walk that comes back is timed anew on the graph of the new build, to the station's point there (<stations input>: the one the new tables were made with). Stations are matched by their exact position, in the order of the
file where several share one. A station whose place moved a little, because another file named it too, is matched by its name within MOVED_METRES;
the way it moved comes on top, so no walk gets too short. A stop that is gone from the new file is not put back. Run twice it changes nothing.
"""
import collections
import json
import os
import sys

import numpy as np

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "prep"))
from container import read_container, write_container
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from time_walks import STATION, choice, time_walks

MOVED_METRES, DETOUR, METRES_PER_SECOND = 250, 1.25, 4.8 / 3.6
(earlier, earlier_stations, new, new_stations), network = choice(sys.argv[1:], 2, "<walk graph> <stations input> [options]")


def positions(path):
    streams = read_container(path)[1]
    return list(zip(streams["latitude_e7"].tolist(), streams["longitude_e7"].tolist()))


waiting = collections.defaultdict(collections.deque)
after = positions(new_stations)
for number, place in enumerate(after):
    waiting[place].append(number)
number_now = np.array([waiting[place].popleft() if waiting[place] else -1 for place in positions(earlier_stations)])
longer = np.zeros(len(number_now), dtype=np.int64)


def names(path):
    streams = read_container(path)[1]
    text, offsets = streams["names_utf8"].tobytes(), streams["name_offsets"].tolist()
    return [text[start:end].decode().lower() for start, end in zip(offsets[:-1], offsets[1:])]


moved = np.flatnonzero(number_now < 0)
if len(moved):
    called, called_now, by_name = names(earlier_stations), names(new_stations), collections.defaultdict(list)
    for number, name in enumerate(called_now):
        by_name[name].append(number)
    places = positions(earlier_stations)
    for old in moved.tolist():
        latitude, longitude = places[old]
        metres = lambda number: np.hypot((after[number][0] - latitude) * 0.0111195, (after[number][1] - longitude) * 0.0111195 * np.cos(np.radians(latitude / 1e7)))
        nearest = min(by_name[called[old]], key=metres, default=None)
        if nearest is not None and metres(nearest) <= MOVED_METRES:
            number_now[old], longer[old] = nearest, int(np.ceil(metres(nearest) * DETOUR / METRES_PER_SECOND))
print(f"{len(moved):,} earlier stations stand at another place now or are gone, {int((number_now[moved] >= 0).sum()):,} of them found by name")
if network:
    points = np.fromfile(network[1], dtype=STATION)
    assert len(points) == len(after), "the stations input belongs to other stations"
second = os.environ.get("SECOND_PATHS") if network else None          # the same paths with main roads, see time_walks.py


def detours(earlier_seconds, seconds):
    """Walks that became much slower. Where a main road is missing from the paths, the way found goes a long way round: a stop 75 seconds away had 4,128 (51.285, -1.653)."""
    return (seconds > 1.4 * earlier_seconds) & (seconds > earlier_seconds + 300) & (seconds < 65535)


def along_main_roads(earlier_seconds, seconds, *walks, cells=None):
    """The shorter time of the two sets of paths for the walks that became much slower."""
    slow = np.flatnonzero(detours(earlier_seconds, seconds)) if second else []
    if len(slow):
        starts, start_of, station_of = walks
        times = time_walks(second, network[2:], starts, points, start_of[slow], station_of[slow], cells)
        print(f"  {len(slow):,} walks much slower than before, {int((times < seconds[slow]).sum()):,} of them shorter along main roads, {int(detours(earlier_seconds[slow], np.minimum(times, seconds[slow])).sum()):,} still much slower")
        seconds = seconds.copy()
        seconds[slow] = np.minimum(times, seconds[slow])
    return seconds


summary, before = (json.load(open(f"{folder}/tiles.json")) for folder in (new, earlier))
for name, group in summary["groups"].items():
    parts = before["groups"][name]["parts"]
    assert [part["tiles"] for part in parts] == [part["tiles"] for part in group["parts"]], "the two builds have other tiles"
    group["access_entries"] = 0
    for part, old_part in zip(group["parts"], parts):
        old, (header, now) = read_container(f"{earlier}/{old_part['file']}")[1], read_container(f"{new}/{part['file']}")
        now = dict(now)
        assert np.array_equal(old["h3_low"], now["h3_low"]) and np.array_equal(old["h3_high"], now["h3_high"]), "the two builds have other tiles"
        tile_of = lambda streams: np.repeat(np.arange(len(streams["h3_low"]), dtype=np.int64), np.diff(streams["access_offsets"].astype(np.int64)))
        old_tile, tile = tile_of(old), tile_of(now)
        station = number_now[old["access_stations"]]
        old_seconds = old["access_seconds"].astype(np.int64) + longer[old["access_stations"]]
        lost = (station >= 0) & (old_seconds < 65535) & ~np.isin(old_tile * len(after) + station, tile * len(after) + now["access_stations"])
        if network:
            middles, cells = (now["latitude_e7"] / 1e7, now["longitude_e7"] / 1e7), now["h3_low"].astype(np.uint64) | now["h3_high"].astype(np.uint64) << np.uint64(32)
            if second:          # the walks that are there already
                key_old, key_now = old_tile * len(after) + station, tile * len(after) + now["access_stations"]
                order = np.lexsort((old_seconds, key_old))
                order = order[(station[order] >= 0) & (old_seconds[order] < 65535)]
                place = np.minimum(np.searchsorted(key_old[order], key_now), len(order) - 1)
                there = key_old[order][place] == key_now
                was = np.where(there, old_seconds[order][place], 65535)
                now["access_seconds"] = along_main_roads(was, now["access_seconds"].astype(np.int64), middles, tile, now["access_stations"].astype(np.int64), cells=cells)
            times = along_main_roads(old_seconds[lost], time_walks(network[0], network[2:], middles, points, old_tile[lost], station[lost], cells), middles, old_tile[lost], station[lost], cells=cells)
            changed, no_way = np.abs(times - old_seconds[lost]) > 60, times >= 65535
            print(f"{part['file']}: timed anew, {int((changed & ~no_way).sum()):,} by more than a minute different; {int(no_way.sum()):,} left out, no way on the new paths")
            old_seconds[lost] = times
            lost &= old_seconds < 65535
        tile, stations, seconds = (np.concatenate(pair) for pair in ((tile, old_tile[lost]), (now["access_stations"], station[lost]), (now["access_seconds"], old_seconds[lost])))
        order = np.lexsort((stations, seconds, tile))
        order = order[np.sort(np.unique(tile[order] * len(after) + stations[order], return_index=True)[1])]                # two earlier stations can be one now: the nearer way
        tile_kept = tile[order]
        now["access_offsets"] = np.concatenate([[0], np.cumsum(np.bincount(tile_kept, minlength=len(now["h3_low"])))]).astype("<u4")
        now["access_stations"], now["access_seconds"] = stations[order].astype("<i4"), seconds[order].astype("<u2")
        if "access_kinds" in now:                               # Germany's large tiles say of every walk what it is
            now["access_kinds"] = np.concatenate([now["access_kinds"], old["access_kinds"][lost]])[order]
        part["bytes"] = write_container(f"{new}/{part['file']}", "tiles", now, True, station_count=header["station_count"])
        part["access_entries"] = len(order)
        group["access_entries"] += len(order)
        print(f"{part['file']}: {int(lost.sum()):,} earlier walks put back at {len(set(old_tile[lost].tolist())):,} tiles")
json.dump(summary, open(f"{new}/tiles.json", "w"), indent=1)

# changes on foot between two stops: they end after 1,000 metres (500 where no line needs more), and slopes or a moved station take many just over that limit.
# The change is as possible as before, only longer; without it whole connections would go (Germany: 20,980 of 895,280)
if os.path.exists(f"{earlier}/footpaths.bin"):
    old, (header, now) = read_container(f"{earlier}/footpaths.bin")[1], read_container(f"{new}/footpaths.bin")
    count = len(after)
    source = lambda streams: np.repeat(np.arange(len(streams["footpath_offsets"]) - 1, dtype=np.int64), np.diff(streams["footpath_offsets"].astype(np.int64)))
    here, there, start = source(old), old["footpath_targets"], source(now)
    one, two, seconds = number_now[here], number_now[there], old["footpath_seconds"].astype(np.int64) + longer[here] + longer[there]
    lost = (one >= 0) & (two >= 0) & (one != two) & ~np.isin(one * count + two, start * count + now["footpath_targets"])
    one, two, seconds = one[lost], two[lost], seconds[lost]
    if network and len(one):          # each pair is timed once, so that both directions stay equal
        pairs, place = np.unique(np.minimum(one, two) * count + np.maximum(one, two), return_inverse=True)
        was = np.full(len(pairs), 65535)
        np.minimum.at(was, place.ravel(), seconds)
        places = points["latitude"], points["longitude"]
        seconds = along_main_roads(was, time_walks(network[0], network[2:], places, points, pairs // count, pairs % count), places, pairs // count, pairs % count)[place.ravel()]
    if second:          # and the changes that are there already
        now = dict(now)
        there_now = now["footpath_targets"].astype(np.int64)
        pairs, place = np.unique(np.minimum(start, there_now) * count + np.maximum(start, there_now), return_inverse=True)
        first, last = number_now[here], number_now[there]
        known = np.minimum(first, last) * count + np.maximum(first, last)
        was = np.full(len(pairs), 65535)
        spot = np.minimum(np.searchsorted(pairs, known), len(pairs) - 1)
        fits = (first >= 0) & (last >= 0) & (pairs[spot] == known)
        np.minimum.at(was, spot[fits], (old["footpath_seconds"].astype(np.int64) + longer[here] + longer[there])[fits])
        times = np.zeros(len(pairs), dtype=np.int64)
        np.maximum.at(times, place.ravel(), now["footpath_seconds"].astype(np.int64))
        better = along_main_roads(was, times, (points["latitude"], points["longitude"]), pairs // count, pairs % count)
        now["footpath_seconds"] = np.minimum(now["footpath_seconds"].astype(np.int64), better[place.ravel()])
    stays = seconds < 65535
    every = np.concatenate([start * count + now["footpath_targets"], one[stays] * count + two[stays]])
    times = np.concatenate([now["footpath_seconds"].astype(np.int64), seconds[stays]])
    order = np.lexsort((times, every))
    order = order[np.r_[True, every[order][1:] != every[order][:-1]]] if len(order) else order
    order = order[np.lexsort((every[order], times[order], every[order] // count))]          # the nearest first, as build_walking_tables writes them
    now = dict(now)
    now["footpath_offsets"] = np.r_[0, np.cumsum(np.bincount(every[order] // count, minlength=count))].astype("<u4")
    now["footpath_targets"], now["footpath_seconds"] = (every[order] % count).astype("<i4"), times[order].astype("<u2")
    write_container(f"{new}/footpaths.bin", "footpaths", now, True, station_count=header["station_count"])
    middle = f", half of them up to {np.median(seconds[stays]):.0f} seconds now, the longest {seconds[stays].max():,}" if stays.any() else ""
    print(f"{int(stays.sum()):,} earlier changes on foot put back{middle}; {int((~stays).sum()):,} left out, no way on the new paths")
