"""Moves train stations, for walking only, to the point that suits all their platforms.

  python3 -I walking/station_points.py <walk graph folder> <stations.raw.bin> <stations.walk.bin>

Run it after extract_walk_graph and add_slopes.py, with the country's own graph. The new file is the old one with other positions; every
program of the walking step reads it instead of stations.raw.bin. The page keeps the old one.

build_walking_tables ties a station to the one path node nearest to its point in the timetable. That point often lies on the tracks, and the
nearest path behind a fence: Berlin Südkreuz hung on a path from which the way round took 20 minutes instead of a few. Here all platforms within
NEAR metres of the point count (platforms.bin of the graph: those marked for trains or for nothing): for up to RING nodes
between INNER and OUTER metres away the walk to every platform is worked out, and the station moves to the node whose walks come nearest to
the average over the platforms. Stations without a platform that streets reach keep their point. Changes nothing but the positions, and only
where the new point is better by at least GAIN seconds on average. Other stops stay as they are. A graph without platforms.bin (only the
strip along a border): points that came with the country (built/stations.walk.bin of the delivery) stay, else the file is copied. Also takes the input of build_walking_tables (make_station_input.py) and copies its .lines.
"""
import multiprocessing
import os
import shutil
import sys

import numpy as np
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import connected_components, dijkstra

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "prep"))
from container import MAGIC, read_container, write_container

NEAR, REACH, INNER, OUTER, RING, CHOICE, CLOSE, GAIN, LARGE, SPEED = 150, 1300, 200, 800, 40, 150, 200, 5, 1000, 4.8 / 3.6
CELL = 200_000                      # 1e-7 degrees
METRES = 111195 / 1e7
graph, source, target = sys.argv[1:4]


def is_for(points, stations):
    """Whether a file of walking points that was there before belongs to as many stations."""
    return len(read_container(points)[1]["latitude_e7"]) == len(read_container(stations)[1]["latitude_e7"])


if not os.path.exists(f"{graph}/platforms.bin") or not os.path.getsize(f"{graph}/platforms.bin"):
    if os.path.exists(target) and is_for(target, source):
        os.utime(target)
        print("no platforms in this graph: the points that came with the country stay")
    else:
        shutil.copyfile(source, target)
        print("no platforms in this graph: every station keeps its point")
    sys.exit()
nodes = np.fromfile(f"{graph}/node_latitude_longitude.bin", "<i4").reshape(-1, 2)
offsets = np.fromfile(f"{graph}/edge_offsets.bin", "<u4").astype(np.int64)
targets, lengths = (np.memmap(f"{graph}/{name}.bin", "<u4", "r") for name in ("edge_targets", "edge_centimetres"))
header = None
with open(source, "rb") as file:
    is_container = file.read(8) == MAGIC
if is_container:
    header, streams = read_container(source)
    stations = np.zeros(len(streams["latitude_e7"]), dtype=[("latitude", "<f8"), ("longitude", "<f8"), ("flag", "<u8")])
    stations["latitude"], stations["longitude"], stations["flag"] = streams["latitude_e7"] / 1e7, streams["longitude_e7"] / 1e7, streams["train_station"]
else:
    stations = np.fromfile(source, dtype=[("latitude", "<f8"), ("longitude", "<f8"), ("flag", "<u8")])


def metres(points, point):
    return METRES * np.hypot(points[:, 0] - point[0], (points[:, 1] - point[1]) * np.cos(np.radians(point[0] / 1e7)))


def cells(latitude, longitude):
    return (np.asarray(latitude, np.int64) // CELL + 10_000) * 100_000 + np.asarray(longitude, np.int64) // CELL + 50_000


def around(keys, order, point):
    """Entries of the sorted cells within REACH metres of the point, and some beyond."""
    rows = int(np.ceil(REACH / METRES / CELL))
    columns = int(np.ceil(REACH / METRES / CELL / np.cos(np.radians(point[0] / 1e7))))
    middle = int(cells(point[0], point[1]))
    parts = [order[np.searchsorted(keys, middle + row * 100_000 - columns):np.searchsorted(keys, middle + row * 100_000 + columns, "right")] for row in range(-rows, rows + 1)]
    return np.concatenate(parts)


numbers = np.fromfile(f"{graph}/platforms.bin", "<i4")
ends = np.flatnonzero(numbers == -1)
starts = np.r_[0, ends[:-1] + 1]
platforms = [numbers[start:end] for start, end in zip(starts, ends)]
platform_of = np.repeat(np.arange(len(platforms)), [len(platform) for platform in platforms])
platform_node = np.concatenate(platforms)


def new_point(station):
    point = np.array([round(stations["latitude"][station] * 1e7), round(stations["longitude"][station] * 1e7)], np.float64)
    box = (np.abs(platform_latitude - point[0]) < NEAR / METRES) & (np.abs(platform_longitude - point[1]) < 2 * NEAR / METRES)
    hit = np.flatnonzero(box)
    near = np.unique(platform_of[hit[metres(np.c_[platform_latitude[hit], platform_longitude[hit]], point) < NEAR]]) if len(hit) else []
    if not len(near):
        return None
    here = around(keys, order, point)
    here = np.sort(here[metres(nodes[here].astype(np.float64), point) < REACH])
    count = offsets[here + 1] - offsets[here]
    edges = np.repeat(offsets[here], count) + np.arange(count.sum()) - np.repeat(np.cumsum(count) - count, count)
    start, end = np.repeat(np.arange(len(here)), count), np.minimum(np.searchsorted(here, targets[edges]), len(here) - 1)
    inside = here[end] == targets[edges]
    ways = csr_matrix((lengths[edges][inside] / 100, (start[inside], end[inside])), shape=(len(here),) * 2)
    away = metres(nodes[here].astype(np.float64), point)
    _, piece = connected_components(ways, directed=False)
    large = is_large[here]
    if not large.any():
        return None
    main = np.bincount(piece[large]).argmax()
    usable = piece == main
    local = [np.searchsorted(here, platforms[number]) for number in near]
    local = [place for number, place in zip(near, local) if (place < len(here)).all() and (here[place] == platforms[number]).all() and usable[place].all()]
    ring = np.flatnonzero(usable & (away > INNER) & (away < OUTER))
    if not local or len(ring) < 20:
        return None
    ring = np.sort(np.random.default_rng(station).choice(ring, min(RING, len(ring)), replace=False))
    close = np.flatnonzero(usable & (away < CLOSE))
    choice = np.unique(np.r_[np.concatenate(local), close[np.argsort(away[close])[:CHOICE]]])
    walks = dijkstra(ways, directed=False, indices=ring)
    wanted = np.mean([walks[:, place[len(place) // 2]] for place in local], axis=0)
    today = int(np.where(large, away, np.inf).argmin())
    before = np.abs(walks[:, today] + away[today] - wanted).mean()
    error = np.abs(walks[:, choice] - wanted[:, None]).mean(axis=0)
    best = int(choice[error.argmin()])
    if not before - error.min() >= GAIN * SPEED:
        return None
    return station, int(nodes[here[best], 0]), int(nodes[here[best], 1]), before / SPEED, error.min() / SPEED


def work(part):
    return [found for station in part if (found := new_point(station))]


_, piece = connected_components(csr_matrix((np.ones(len(targets), np.int8), np.asarray(targets).astype(np.int32), offsets), shape=(len(nodes),) * 2), directed=False)
is_large = np.bincount(piece)[piece] >= LARGE
keys = cells(nodes[:, 0], nodes[:, 1])
order = np.argsort(keys, kind="stable")
keys = keys[order]
platform_latitude, platform_longitude = nodes[platform_node, 0].astype(np.float64), nodes[platform_node, 1].astype(np.float64)
trains = np.flatnonzero(stations["flag"] & 1)
with multiprocessing.get_context("fork").Pool() as pool:
    found = [one for part in pool.imap_unordered(work, np.array_split(trains, 200)) for one in part]
if is_container:
    for name, place in (("latitude_e7", 1), ("longitude_e7", 2)):
        streams[name] = streams[name].copy()
        streams[name][[one[0] for one in found]] = [one[place] for one in found]
    write_container(target, header["content"], streams, bool(header["compression"]), **{name: header[name] for name in ("service_date", "fill_date", "train_date", "station_count", "trip_count", "hop_count")})
else:
    moved = stations.copy()
    for station, latitude, longitude, _, _ in found:
        moved["latitude"][station], moved["longitude"][station] = latitude / 1e7, longitude / 1e7
    moved.tofile(target)
if os.path.exists(f"{source}.lines") and os.path.abspath(source) != os.path.abspath(target):
    shutil.copyfile(f"{source}.lines", f"{target}.lines")
before, after = np.array([one[3] for one in found]), np.array([one[4] for one in found])
print(f"{len(found):,} of {len(trains):,} train stations moved; walks differed from the average over the platforms by {np.nanmean(np.minimum(before, 3600)) if len(found) else 0:.0f} s, now {after.mean() if len(found) else 0:.0f} s; "
      f"by more than 2 minutes at {(before > 120).sum():,} stations, now at {(after > 120).sum():,}")
