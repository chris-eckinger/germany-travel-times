"""The paths around the stops of a set, cut out of the Europe extract while it is downloaded: the file itself (36 GB) is never stored.

  python3 -I walking/set_paths.py <set folder> <country-data> <work folder>        then: extract_walk_graph <work folder>/circles.osm.pbf <graph folder>

Needs osmium-tool, about 5 GB of disk and 20 minutes. Circles of 8 km (set_links.py) around every stop in or near a country of the site.
Two pieces are fetched at a time; each is handed on only when it is whole.
"""
import glob
import gzip
import json
import os
import subprocess
import sys
import time
from concurrent.futures import ThreadPoolExecutor

import numpy as np
import shapely

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "prep"))
from container import read_container

URL = "https://ftp5.gwdg.de/pub/misc/openstreetmap/download.geofabrik.de/europe-latest.osm.pbf"
KILOMETRES, NEAR_DEGREES, PIECE = 8, 0.06, 1 << 28
set_folder, countries_folder, work = sys.argv[1:4]
os.makedirs(work, exist_ok=True)
stations = read_container(f"{set_folder}/stations.bin")[1]
latitude, longitude = stations["latitude_e7"] / 1e7, stations["longitude_e7"] / 1e7
points, near = shapely.points(longitude, latitude), np.zeros(len(latitude), bool)
for country in json.load(open(f"{set_folder}/set.json"))["countries"]:
    path = glob.glob(f"{countries_folder}/{country}/land.geojson*")[0]
    land = shapely.from_geojson(json.dumps(json.load(gzip.open(path, "rt") if path.endswith(".gz") else open(path))["geometry"]))
    shapely.prepare(land)
    near |= shapely.dwithin(land, points, NEAR_DEGREES)
angle, radius = np.linspace(0, 2 * np.pi, 33)[:-1], KILOMETRES / 111.195
circles = shapely.union_all([shapely.Polygon(np.c_[east + radius * np.cos(angle) / np.cos(np.radians(north)), north + radius * np.sin(angle)]) for north, east in zip(latitude[near], longitude[near])])
json.dump({"type": "Feature", "properties": {}, "geometry": json.loads(shapely.to_geojson(circles))}, open(f"{work}/circles.geojson", "w"))
head = subprocess.run(["curl", "-sfIL", URL], capture_output=True, text=True, check=True).stdout.lower()
size = int(head.split("content-length:")[-1].split()[0])


def fetch(start):
    end, path = min(start + PIECE, size) - 1, f"{work}/piece-{start}"
    for attempt in range(7):
        subprocess.run(["curl", "-sf", "-r", f"{start}-{end}", "-o", path, "--max-time", "240", URL])
        if os.path.exists(path) and os.path.getsize(path) == end - start + 1:
            return path
        time.sleep(2 ** attempt)
    raise SystemExit(f"the download stopped at byte {start:,}")


print(f"{int(near.sum()):,} stops, {size:,} bytes to read", flush=True)
osmium = subprocess.Popen(["osmium", "extract", "-s", "simple", "-p", f"{work}/circles.geojson", "-F", "pbf", "-", "-o", f"{work}/circles.osm.pbf", "--overwrite"], stdin=subprocess.PIPE)
starts, waiting = list(range(0, size, PIECE)), []
with ThreadPoolExecutor(2) as pool:
    while starts or waiting:
        while starts and len(waiting) < 4:
            waiting.append(pool.submit(fetch, starts.pop(0)))
        path = waiting.pop(0).result()
        with open(path, "rb") as piece:
            osmium.stdin.write(piece.read())
        os.remove(path)
osmium.stdin.close()
sys.exit(osmium.wait())
