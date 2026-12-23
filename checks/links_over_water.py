"""Which straight ways of a link of two countries lead over a lake or a river? Only a warning, it changes nothing.

  python3 -I checks/links_over_water.py <link folder> <first built> <second built> <graph before> <graph after connect_stops.py> <openstreetmap.osm.pbf> [more map files]

The path strips of a link contain no water, so the link programs cannot look for it themselves. Give the map files of both countries; what lies in a country
without its map file is not looked at. Two kinds of straight ways:
  stops joined to the paths by a link of their own (connect_stops.py; only pairs with "sea_border"). Name the same folder twice where it did not run.
  footpaths of the link of at most 500 m that have exactly the time of a straight line, a quarter longer (stops_beyond.py).
Named are ways with more than 25 m of water. That need not be wrong: a bridge the map calls a road only is not seen here. Look at each on a map.
"""
import os
import sys

import numpy as np
import shapely

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [os.path.join(HERE, "..", "prep"), os.path.join(HERE, "..", "walking")]
from container import read_container
from water_near import boxes_around, water_in

WET_METRES, FARTHEST_METRES, BESIDE_METRES = 25, 2000, 500
folder, first, second, before, after, *map_files = sys.argv[1:]
places, names = [], []
for built in (first, second):
    stations = read_container(f"{built}/stations.raw.bin" if os.path.exists(f"{built}/stations.raw.bin") else f"{built}/stations.bin")[1]
    text, starts = stations["names_utf8"].tobytes(), stations["name_offsets"]
    places.append(np.c_[stations["latitude_e7"], stations["longitude_e7"]] / 1e7)
    names.append([text[a:b].decode() for a, b in zip(starts[:-1].tolist(), starts[1:].tolist())])
at_code = lambda code: (0, code) if code >= 0 else (1, -code - 1)
metres = lambda a, b: float(np.hypot(a[0] - b[0], (a[1] - b[1]) * np.cos(np.radians(a[0]))) * 111195)
ways = []                                                              # (from, to, what)
nodes = np.fromfile(f"{after}/node_latitude_longitude.bin", dtype="<i4").reshape(-1, 2)
offsets, targets = np.memmap(f"{after}/edge_offsets.bin", "<u4", "r"), np.memmap(f"{after}/edge_targets.bin", "<u4", "r")
everywhere, every_name = np.concatenate(places), names[0] + names[1]
for node in range(os.path.getsize(f"{before}/node_latitude_longitude.bin") // 8, len(nodes)):
    here = nodes[node] / 1e7
    ways.append((here, nodes[targets[offsets[node]]] / 1e7, f"{every_name[int(np.argmin(np.abs(everywhere - here).sum(axis=1)))]} to the paths"))
joined = len(ways)
walks = read_container(f"{folder}/link-footpaths.bin")[1]
for source, target, seconds in zip(*(walks[key].tolist() for key in ("source", "target", "seconds"))):
    (a, i), (b, j) = at_code(source), at_code(target)
    if source > target:                                                # every walk stands there both ways
        far = metres(places[a][i], places[b][j])
        if far <= BESIDE_METRES and abs(seconds - far * 1.25 / (4.8 / 3.6)) <= 1.5:
            ways.append((places[a][i], places[b][j], f"{names[a][i]} to {names[b][j]}"))
print(f"{joined} stops joined to the paths by a straight way, {len(ways) - joined} straight footpaths")
if ways:
    water = water_in(boxes_around(np.array([way[0] for way in ways]), FARTHEST_METRES), map_files)
    found = []
    for (start, end, what), wet in zip(ways, water):
        line, whole = shapely.LineString([start[::-1], end[::-1]]), metres(start, end)
        over = shapely.length(shapely.intersection(line, wet)) / line.length * whole if line.length else 0
        if over > WET_METRES:
            found.append((over, whole, what, start))
    for over, whole, what, start in sorted(found, key=lambda each: -each[0]):
        print(f"  OVER WATER, {over:,.0f} of {whole:,.0f} m: {what} ({start[0]:.4f}, {start[1]:.4f})")
    print(f"{len(found)} of {len(ways)} straight ways lead over more than {WET_METRES} m of water")
