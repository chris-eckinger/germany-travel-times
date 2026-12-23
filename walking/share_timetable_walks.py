"""A stop of one country's file that stands beside a stop of the other's takes over the changes on foot that the other's timetable names.

  python3 -I walking/share_timetable_walks.py <link folder> <first built> <first footpaths.bin> <second built> <second footpaths.bin>

add_timetable_walks.py puts the changes of a timetable's transfers.txt into that country's own footpaths; the link measures its walks on the path map
alone. So the coach stop "Aalborg (Busterminal)" of Germany's file had 12 minutes to the station, the Danish stops 5 metres away three.
Run it after link_walking.py finish (and after anything else that adds walks to the link), once the footpaths of both countries are final.

Of a pair (A, B) that a timetable names, a stop X that only the other file has, at most BESIDE_METRES from A, gets the walk to B: the country's own
time from A to B plus the way from X to A (straight line, a quarter longer). Only where the link has no such walk or a longer one: nothing gets longer,
nothing goes. The same both ways. A country without change-times.bin (Germany's folder may lack it) gives nothing and still receives. Run twice it changes nothing.
"""
import os
import sys

import numpy as np
from scipy.spatial import cKDTree

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "prep"))
from container import read_container, write_container

BESIDE_METRES, DETOUR, METRES_PER_SECOND, LONGEST = 30, 1.25, 4.8 / 3.6, 65535
folder, *sides = sys.argv[1:6]
link = read_container(f"{folder}/link-stations.bin")[1]
path = f"{folder}/link-footpaths.bin"
walks = read_container(path)[1]


def load(built, footpaths):
    """Positions, the walks between two stations (from, to, seconds), and which of them the timetable names."""
    stations = read_container(f"{built}/stations.raw.bin" if os.path.exists(f"{built}/stations.raw.bin") else f"{built}/stations.bin")[1]
    place = np.c_[stations["latitude_e7"], stations["longitude_e7"]] / 1e7
    paths, count = read_container(footpaths)[1], len(place)
    assert len(paths["footpath_offsets"]) == count + 1, f"{footpaths} and {built} do not belong together"
    start, end = np.repeat(np.arange(count), np.diff(paths["footpath_offsets"].astype(np.int64))), paths["footpath_targets"].astype(np.int64)
    named = np.zeros(len(start), dtype=bool)
    if os.path.exists(f"{built}/change-times.bin"):
        given = read_container(f"{built}/change-times.bin")[1]
        usable = (given["station_from"] != given["station_to"]) & (given["largest"] < LONGEST)
        one, other = given["station_from"][usable].astype(np.int64), given["station_to"][usable].astype(np.int64)
        named = np.isin(start * count + end, np.r_[one * count + other, other * count + one])
    return place, start[named], end[named], paths["footpath_seconds"][named].astype(np.int64)


loaded = [load(*sides[:2]), load(*sides[2:])]
same = np.full(len(loaded[1][0]), -1, dtype=np.int64)
same[link["same_second"]] = link["same_first"]
code = [np.arange(len(loaded[0][0])), np.where(same >= 0, same, -np.arange(len(same)) - 1)]
alone = [np.setdiff1d(np.arange(len(loaded[0][0])), link["same_first"]), np.flatnonzero(same < 0)]
known = {(source, target): seconds for source, target, seconds in zip(*(walks[name].tolist() for name in ("source", "target", "seconds")))}
added = shortened = 0
for own, foreign in ((1, 0), (0, 1)):
    place, start, end, seconds = loaded[own]
    if not len(start):
        continue
    beside, by_start = loaded[foreign][0][alone[foreign]], {}
    names, first, counts = np.unique(start, return_index=True, return_counts=True)            # the walks stand in the order of their start
    last, near = first + counts, cKDTree(place[names])                                          # it looks in degrees, a little too far; the exact distance decides
    reach = BESIDE_METRES / 111195 / np.cos(np.radians(np.minimum(np.abs(beside[:, 0]), 85)))
    for stop, (latitude, longitude), found in zip(alone[foreign].tolist(), beside.tolist(), near.query_ball_point(beside, reach) if len(beside) else []):
        for spot in found:
            a = int(names[spot])
            metres = 111195 * float(np.hypot(place[a, 0] - latitude, (place[a, 1] - longitude) * np.cos(np.radians(latitude))))
            if metres > BESIDE_METRES:
                continue
            extra, x = metres * DETOUR / METRES_PER_SECOND, int(code[foreign][stop])
            for entry in range(first[spot], last[spot]):
                b, whole = int(code[own][end[entry]]), int(np.ceil(seconds[entry] + extra))
                if b == x or whole >= LONGEST:
                    continue
                for pair in ((x, b), (b, x)):
                    before = known.get(pair)
                    if before is None or whole < before:
                        by_start[pair] = min(whole, by_start.get(pair, LONGEST))
    for pair, whole in by_start.items():
        added, shortened = added + (pair not in known), shortened + (pair in known)
        known[pair] = whole
if added or shortened:
    write_container(path, "link-footpaths", {"source": np.array([pair[0] for pair in known], dtype=walks["source"].dtype), "target": np.array([pair[1] for pair in known], dtype=walks["target"].dtype),
                    "seconds": np.array(list(known.values()), dtype=walks["seconds"].dtype)}, True)
print(f"changes on foot taken over from a stop beside: {added:,} added, {shortened:,} shortened; {len(known):,} in the link")
