"""Links between the countries and a set of trips that belongs to all of them (country-data/set-flixbus): the ordinary link files, the country first, the set second.

  python3 -I walking/set_links.py graph   <walk graph> <set folder> <country-data> <work folder>                 ties far stops to the paths; the walks among the set's stops
  python3 -I walking/set_links.py country <country> <set folder> <country-data> <work folder>                    writes <set folder>/link-<country>/

The walk graph (extract_walk_graph) needs the paths around the set's stops only, CIRCLE_METRES wide.
link-stations.bin: which stops of the set are a station of the country: at most SAME_PLACE metres apart, or at most SAME_COACH (trains: SAME_TRAIN) where the
country's own file has FlixBus or FlixTrain calling. Each one once, the nearest first. All others get real walks, by the rule of every country and link
(walking/README.md, "Chosen by line"): link-tiles.bin from the country's tiles, link-footpaths.bin to its stations. The country's own lists stay as they are.
link-<kind>.bin are empty: the set's trips are whole, nothing is replaced or joined. A walk that would lead over the sea, or has no path, is left out.
"""
import glob
import gzip
import json
import os
import re
import shutil
import subprocess
import sys

import numpy as np
from scipy.spatial import cKDTree

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, "..", "prep")]
from container import content_hash, read_container, write_container
from read_tables import read_footpaths, read_tiles_part

KINDS = ["weekday", "friday", "saturday", "sunday"]
TILE = np.dtype([("h3", "<u8"), ("latitude", "<f8"), ("longitude", "<f8")])
STATION = np.dtype([("latitude", "<f8"), ("longitude", "<f8"), ("flag", "<u8")])
CIRCLE_METRES, TILE_METRES, STATION_METRES = 8000, 7000, 15000       # paths there; tiles that are asked; stations that compete for a place in a tile's list
SAME_PLACE, SAME_COACH, SAME_TRAIN = 40, 150, 500
NO_WALK = 65535
program = os.path.join(HERE, "target", "release", "build_walking_tables")


def flat(latitude, longitude):
    """Points on the sphere in metres: straight distances hold in every country."""
    north, east = np.radians(latitude), np.radians(longitude)
    return 6371000 * np.c_[np.cos(north) * np.cos(east), np.cos(north) * np.sin(east), np.sin(north)]


def outline(folder, target):
    path = glob.glob(f"{folder}/land.geojson*")[0]
    shape = json.load(gzip.open(path, "rt") if path.endswith(".gz") else open(path))
    assert "geometry" in shape, path
    json.dump(shape, open(target, "w"))
    return target


def stations_of(built, target):
    subprocess.run([sys.executable, "-I", f"{HERE}/make_station_input.py", "stations", f"{built}/stations.bin", target], check=True, stdout=subprocess.DEVNULL)
    data = np.fromfile(f"{target}.lines", "<u1")
    count, entries = data[8:16].view("<u4").tolist()
    numbers = data[16:16 + 4 * (count + 1 + entries)].view("<u4").astype(np.int64)
    station = np.repeat(np.arange(count), np.diff(numbers[:count + 1]))
    return np.fromfile(target, STATION), station, numbers[count + 1:], data[16 + 4 * (count + 1 + entries):]


def write_stations(path, records, parts):
    """The records and the lines that call there; parts: (station or -1, line, days) per side, whose lines are different ones."""
    records.tofile(path)
    stations, lines, days, before = [], [], [], 0
    for station, line, day in parts:
        stations.append(station[station >= 0]), lines.append(line[station >= 0] + before), days.append(day[station >= 0])
        before += int(line.max(initial=-1)) + 1
    stations, lines, days = map(np.concatenate, (stations, lines, days))
    order = np.lexsort((lines, stations))
    with open(f"{path}.lines", "wb") as out:
        out.write(b"WLIN")
        np.array([1, len(records), len(order)], "<u4").tofile(out)
        np.r_[0, np.cumsum(np.bincount(stations, minlength=len(records)))].astype("<u4").tofile(out)
        lines[order].astype("<u4").tofile(out)
        days[order].tofile(out)


def walk(work, name, tiles):
    tiles.tofile(f"{work}/{name}_tiles.bin")
    shutil.rmtree(f"{work}/{name}", ignore_errors=True)
    done = subprocess.run([program, f"{work}/graph", f"{work}/{name}_tiles.bin", f"{work}/{name}_stations.bin", f"{work}/{name}"], capture_output=True, text=True)
    assert done.returncode == 0, done.stderr[-2000:]
    return done


def ends(paths):
    return np.repeat(np.arange(len(paths["footpath_offsets"]) - 1), np.diff(paths["footpath_offsets"].astype(np.int64))), paths["footpath_station"].astype(np.int64), paths["footpath_seconds"]


mode, subject, set_folder, countries_folder, work = sys.argv[1:6]
os.makedirs(work, exist_ok=True)
settings = json.load(open(f"{set_folder}/set.json"))

if mode == "graph":
    stops, station, line, days = stations_of(set_folder, f"{work}/set_stations.bin")
    lands = [outline(f"{countries_folder}/{name}", f"{work}/land-{name}.geojson") for name in settings["countries"]]
    shutil.rmtree(f"{work}/graph", ignore_errors=True)
    subprocess.run([sys.executable, "-I", f"{HERE}/connect_stops.py", subject, f"{work}/set_stations.bin", ",".join(lands), f"{work}/graph"], check=True)
    one = np.zeros(1, TILE)                                   # build_walking_tables wants a tile
    one["latitude"], one["longitude"] = stops["latitude"][0], stops["longitude"][0]
    one["h3"] = 0x881f000001ffffff & 0xFFFFFFFFFFFFFFFF
    walk(work, "set", one)
    paths = read_footpaths(f"{work}/set/station_footpaths.bin")
    size = write_container(f"{set_folder}/footpaths.bin", "footpaths", {"footpath_offsets": paths["footpath_offsets"], "footpath_targets": paths["footpath_station"].astype("<i4"),
                           "footpath_seconds": paths["footpath_seconds"]}, True, station_count=len(stops))
    print(f"walks among the {len(stops):,} stops of the set: {len(paths['footpath_station']):,} (each way), {size:,} bytes")
    sys.exit()

country, folder = subject, f"{countries_folder}/{subject}"
stops, stop_station, stop_line, stop_days = stations_of(set_folder, f"{work}/set_stations.bin")
theirs, their_station, their_line, their_days = stations_of(f"{folder}/built", f"{work}/{country}_own.bin")
stop_places, their_places = flat(stops["latitude"], stops["longitude"]), flat(theirs["latitude"], theirs["longitude"])

# which stops are the same
coach, train = np.zeros(len(theirs), bool), np.zeros(len(theirs), bool)
for kind in KINDS:
    heading, *facts = gzip.open(f"{folder}/built/trip-facts-{kind}.tsv.gz", "rt", encoding="utf-8").read().rstrip("\n").split("\n")
    line, operator = (heading.split("\t").index(name) for name in ("line", "operator"))
    ours = np.array([re.search("flix", " ".join((fact.split("\t")[line], fact.split("\t")[operator])), re.I) is not None for fact in facts])
    day = read_container(f"{folder}/built/service-day-{kind}.bin")[1]
    on_rails = ours & (day["trip_mode"] == 2)
    trip = np.repeat(np.arange(len(ours)), day["trip_hops"])
    for mark, trips in ((coach, ours & ~on_rails), (train, on_rails)):
        mark[day["trip_first_station"][trips]] = True
        mark[day["hop_arrival_station"][trips[trip]]] = True
served = theirs["flag"] >> np.uint64(1) & np.uint64(15) > 0
stop_train = stops["flag"] & np.uint64(1) > 0
candidates = []
tree = cKDTree(their_places)
for stop, near in enumerate(tree.query_ball_point(stop_places, SAME_TRAIN)):
    for station in near:
        metres = float(np.linalg.norm(stop_places[stop] - their_places[station]))
        if metres <= SAME_PLACE and served[station] or (train if stop_train[stop] else coach)[station] and metres <= (SAME_TRAIN if stop_train[stop] else SAME_COACH):
            candidates.append((not (train if stop_train[stop] else coach)[station], metres, stop, station))
same, taken = np.full(len(stops), -1, np.int64), set()
for _, _, stop, station in sorted(candidates):
    if same[stop] < 0 and station not in taken:
        same[stop] = station; taken.add(station)

# who takes part
cells, latitudes, longitudes = [], [], []
for path in sorted(glob.glob(f"{folder}/tiles/coarse-*.bin")) + sorted(glob.glob(f"{folder}/tiles/split-*.bin")):
    part = read_container(path)[1]
    cells.append(part["h3_low"].astype(np.uint64) | part["h3_high"].astype(np.uint64) << np.uint64(32)); latitudes.append(part["latitude_e7"] / 1e7); longitudes.append(part["longitude_e7"] / 1e7)
tiles = np.zeros(sum(map(len, cells)), TILE)
tiles["h3"], tiles["latitude"], tiles["longitude"] = map(np.concatenate, (cells, latitudes, longitudes))
tile_places = flat(tiles["latitude"], tiles["longitude"])
used = stops["flag"] >> np.uint64(1) & np.uint64(15) > 0
apart = np.flatnonzero((same < 0) & used)
in_reach = np.minimum(cKDTree(tile_places).query(stop_places[apart])[0], tree.query(stop_places[apart])[0]) <= TILE_METRES if len(apart) else np.zeros(0, bool)
apart = apart[in_reach]
target = f"{set_folder}/link-{country}"
shutil.rmtree(target, ignore_errors=True)
if not len(apart) and not (same >= 0).any():
    sys.exit(f"{country}: no stop of the set in reach, no link")
os.makedirs(target)
paired = np.flatnonzero(same >= 0)
write_container(f"{target}/link-stations.bin", "link-stations", {"same_second": paired.astype("<i4"), "same_first": same[paired].astype("<i4")}, True)
nothing = lambda kind: np.zeros(0, kind)
for kind in KINDS:
    write_container(f"{target}/link-{kind}.bin", "link", {
        "replaced_first": nothing("<i4"), "replaced_second": nothing("<i4"), "uncovered_first_trip": nothing("<i4"), "uncovered_first_hop": nothing("<u2"), "trip_first_station": nothing("<i4"),
        "trip_start_time": nothing("<i4"), "trip_hops": nothing("<u2"), "trip_mode": nothing("u1"), "hop_arrival_station": nothing("<i4"), "hop_ride": nothing("<u2"), "hop_dwell": nothing("<u2"),
        "hop_flags": nothing("u1"), "hop_deutschlandticket": nothing("u1"), "mismatch_hop": nothing("<i4"), "mismatch_station": nothing("<i4")}, True)
chosen_tile = chosen_code = chosen_seconds = source = goal = walk_seconds = np.zeros(0, np.int64)
if len(apart):
    around = cKDTree(stop_places[apart])
    near = np.flatnonzero(around.query(their_places)[0] <= STATION_METRES)
    asked = tiles[around.query(tile_places)[0] <= TILE_METRES]
    records = np.concatenate([theirs[near], stops[apart]])
    place_theirs, place_stops = np.full(len(theirs), -1, np.int64), np.full(len(stops), -1, np.int64)
    place_theirs[near] = np.arange(len(near)); place_stops[apart] = len(near) + np.arange(len(apart))
    beside = paired[place_theirs[same[paired]] >= 0]                      # the set's lines call at the stations that are its stops
    place_stops[beside] = place_theirs[same[beside]]
    np.bitwise_or.at(records["flag"], place_stops[beside], stops["flag"][beside])
    write_stations(f"{work}/{country}_stations.bin", records, ((place_theirs[their_station], their_line, their_days), (place_stops[stop_station], stop_line, stop_days)))
    walk(work, country, asked if len(asked) else tiles[:1])
    code = np.r_[near, -apart - 1]
    paths = read_footpaths(f"{work}/{country}/station_footpaths.bin")
    one, other, walk_seconds = ends(paths)
    across = (one < len(near)) != (other < len(near))
    source, goal, walk_seconds = code[one[across]], code[other[across]], walk_seconds[across]
    if len(asked):
        parts = [read_tiles_part(path) for path in sorted(glob.glob(f"{work}/{country}/tiles-*.bin"))]
        tile = np.concatenate([np.repeat(np.arange(len(part["h3"])), np.diff(part["access_offsets"].astype(np.int64))) + before for part, before in zip(parts, np.cumsum([0] + [len(part["h3"]) for part in parts]))])
        station, seconds, how, snapped = (np.concatenate([part[name] for part in parts]) for name in ("access_station", "access_seconds", "access_kind", "snap_metres"))
        from sea_walks import OWN_TILE_METRES, STRAIGHT_LINE, over_the_sea, small_pieces
        import shapely

        sea = shapely.STRtree([piece for name in settings["countries"] for piece in small_pieces(shapely.from_geojson(json.dumps(json.load(open(f"{work}/land-{name}.geojson"))["geometry"])))])
        node, nodes = np.fromfile(f"{work}/{country}/tile_nodes.bin", "<u4"), np.memmap(f"{work}/graph/node_latitude_longitude.bin", "<i4", mode="r").reshape(-1, 2)
        far = np.flatnonzero((node != 0xFFFFFFFF) & (snapped > OWN_TILE_METRES))
        at, over = np.array(nodes[node[far]]) / 1e7, np.zeros(len(asked), bool)
        over[far] = over_the_sea(sea, None, asked["latitude"][far], asked["longitude"][far], at[:, 0], at[:, 1])
        mine = station >= len(near)
        fit = mine & (seconds < NO_WALK) & ((how & STRAIGHT_LINE) == 0) & ~over[tile]
        print(f"  tiles: {int((mine & ~fit).sum()):,} walks without a path, over the sea or too long left out")
        chosen_tile, chosen_code, chosen_seconds = asked["h3"][tile[fit]], code[station[fit]], seconds[fit]
        lonely = [int(stop) for stop in apart if -stop - 1 not in set(chosen_code.tolist())]
        if lonely: print(f"  {len(lonely)} stops with no walk from a tile of {country}:", lonely[:12])
order = np.lexsort((np.arange(len(chosen_tile)), chosen_tile))
listed, starts = np.unique(np.asarray(chosen_tile)[order].astype(np.uint64), return_index=True)
write_container(f"{target}/link-tiles.bin", "link-tiles", {"h3_low": (listed & np.uint64(0xFFFFFFFF)).astype("<u4"), "h3_high": (listed >> np.uint64(32)).astype("<u4"),
                "access_offsets": np.r_[starts, len(order)].astype("<u4"), "access_stations": np.asarray(chosen_code)[order].astype("<i4"), "access_seconds": np.asarray(chosen_seconds)[order].astype("<u2")}, True)
write_container(f"{target}/link-footpaths.bin", "link-footpaths", {"source": np.asarray(source).astype("<i4"), "target": np.asarray(goal).astype("<i4"), "seconds": np.asarray(walk_seconds).astype("<u2")}, True)
fingerprint = lambda name: content_hash(f"{name}/stations.bin")
json.dump({"first": country, "first_stations": fingerprint(f"{folder}/built"), "set_stations": fingerprint(set_folder), "tiles": {os.path.basename(path): content_hash(path) for path in sorted(glob.glob(f"{folder}/tiles/[cs]*-*.bin"))}},
          open(f"{target}/built-for.json", "w"), indent=1)
print(f"{country}: {len(paired)} stops of the set are stations there, {len(apart)} more in reach; {len(order):,} walks from {len(listed):,} tiles, {len(source):,} to stations (each way); "
      f"{sum(os.path.getsize(path) for path in glob.glob(target + '/*')):,} bytes")
