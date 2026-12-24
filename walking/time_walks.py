"""Times given walks on a path network: for walks of an earlier build that come back into a new one. Imported by keep_earlier_walks.py and keep_live_link_walks.py.

An earlier time holds only as long as the paths and the points of the stations are the same. Once platforms count as paths, train stations move to
them (station_points.py) or slopes make ways longer, it is wrong: Berlin Südkreuz, 300 m away, had 20 minutes. So those programs have to be told:
  --network ...   the walks that come back get their time on the new network;     --same-paths   nothing of that has changed, the earlier times stand.
"""
import os
import subprocess
import sys
import tempfile

import numpy as np

TILE = np.dtype([("h3", "<u8"), ("latitude", "<f8"), ("longitude", "<f8")])
STATION = np.dtype([("latitude", "<f8"), ("longitude", "<f8"), ("flag", "<u8")])
NOT_ON_THE_NETWORK, METRES_PER_SECOND, TOO_LONG = 0xFFFFFFFF, 4.8 / 3.6, 65535          # as in missing_stops.py
PROGRAM = os.path.join(os.path.dirname(os.path.abspath(__file__)), "target", "release", "build_walking_tables")


def choice(arguments, count, usage):
    """The arguments without the choice, and None for --same-paths or what follows --network: `count` paths, then options of build_walking_tables."""
    if "--same-paths" in arguments:
        return [one for one in arguments if one != "--same-paths"], None
    if "--network" not in arguments or len(arguments) < arguments.index("--network") + 1 + count:
        sys.exit(f"STOPPED: say on which paths these walks were made, --network {usage} or --same-paths. An earlier time is wrong on other paths.")
    place = arguments.index("--network")
    return arguments[:place], arguments[place + 1:]


def time_walks(graph, options, starts, stations, start_of, station_of, cells=None):
    """Seconds per walk from starts[start_of] (degrees: latitude, longitude) to stations[station_of] (records STATION); TOO_LONG where there is no way or none under 18.2 hours.
    SECOND_PATHS in the environment: a second graph, for the walks that have no way on the first (the same paths with main roads, step "main-roads" of rebuild_walks.sh).
    cells: the tiles' numbers (h3), where the starts are middles of tiles; without them a start is just a place."""
    if not len(start_of):
        return np.zeros(0, dtype=np.int64)
    asked, place = np.unique(start_of, return_inverse=True)
    with tempfile.TemporaryDirectory() as folder:
        tiles = np.zeros(len(asked), dtype=TILE)
        tiles["h3"], tiles["latitude"], tiles["longitude"] = np.arange(len(asked)) if cells is None else np.asarray(cells)[asked], starts[0][asked], starts[1][asked]
        tiles.tofile(f"{folder}/tiles.bin")
        stations.tofile(f"{folder}/stations.bin")
        np.c_[place.ravel(), station_of].astype("<u4").tofile(f"{folder}/wanted.bin")
        subprocess.run([PROGRAM, graph, f"{folder}/tiles.bin", f"{folder}/stations.bin", folder, "--wanted-walks", *options], check=True, capture_output=True)
        centimetres = np.fromfile(f"{folder}/walks_wanted.bin", dtype="<u4")
    assert len(centimetres) == len(start_of)
    seconds = np.ceil(centimetres / 100 / METRES_PER_SECOND).astype(np.int64)
    seconds = np.where(centimetres == NOT_ON_THE_NETWORK, TOO_LONG, np.minimum(seconds, TOO_LONG))
    second, left = os.environ.get("SECOND_PATHS"), np.flatnonzero(seconds >= TOO_LONG)
    if second and second != graph and len(left):
        seconds[left] = time_walks(second, options, starts, stations, np.asarray(start_of)[left], np.asarray(station_of)[left], cells)
        print(f"  {len(left):,} walks without a way, {int((seconds[left] < TOO_LONG).sum()):,} of them found along main roads")
    return seconds
