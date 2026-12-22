"""Puts the finished files of a country that stands alone into country-data/<country>/, after build_alone.sh.

Usage, from the repository folder: python3 -I pack_country_data.py <country>

  built/            stations.bin, station-ids.txt.gz, service-day-<kind>.bin, change-times.bin (prep/README.md)
  built/trip-sources.bin   per kind of day one number per trip, in the trips' order: which file of "sources" below it comes from,
                    so that trips of a file can be left out without building anew
  tiles/            walking tables and residents per tile (walking/README.md, "Neighbouring countries")
  land.geojson.gz   the outline without the sea
  timetable.zip     the merged timetable (GTFS), from which prep/ makes everything in built/; needed for joining countries
  contents.json     sources with licence and dates, counts, sizes, SHA-256
"""
import glob
import gzip
import hashlib
import json
import os
import shutil
import sys
import zipfile

import numpy as np

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "prep"))
from container import read_container, write_container

KINDS = ["weekday", "friday", "saturday", "sunday"]
country = sys.argv[1]
data, target = f"data/{country}", f"country-data/{country}"
shutil.rmtree(target, ignore_errors=True)
os.makedirs(f"{target}/built")
shutil.copytree(f"{data}/tiles", f"{target}/tiles")
for name in ("stations", "change-times", *(f"service-day-{kind}" for kind in KINDS)):
    shutil.copy(f"{data}/built/{name}.bin", f"{target}/built/{name}.bin")
for source, name in ((f"{data}/built/station-ids.txt", "built/station-ids.txt.gz"), (f"{data}/work/land.geojson", "land.geojson.gz")):
    with open(source, "rb") as reader, open(f"{target}/{name}", "wb") as writer, gzip.GzipFile("", "wb", 9, writer, 0) as packed:
        shutil.copyfileobj(reader, packed)
with zipfile.ZipFile(f"{data}/raw/timetable.zip") as reader, zipfile.ZipFile(f"{target}/timetable.zip", "w", zipfile.ZIP_LZMA) as writer:
    for name in reader.namelist():
        with reader.open(name) as source, writer.open(zipfile.ZipInfo(name), "w", force_zip64=True) as packed:
            shutil.copyfileobj(source, packed, 1 << 20)

sources = json.load(open(f"countries/sources/{country}.json", encoding="utf-8"))["sources"]
report = {line["id"]: line for line in json.load(open(f"{data}/work/merge.json", encoding="utf-8"))}
number, streams, trips = {source["id"]: place for place, source in enumerate(sources)}, {}, {}
for kind in KINDS:
    lines = open(f"{data}/built/trip-ids-{kind}.txt", encoding="utf-8").read().splitlines()[1:]
    streams[kind] = np.array([number[line.split(":", 1)[0]] for line in lines], dtype="<u1")
    header, _ = read_container(f"{data}/built/service-day-{kind}.bin")
    assert header["trip_count"] == len(lines)
    trips[kind] = {"date": header["service_date"], "trips": header["trip_count"], "hops": header["hop_count"],
                   "trips_of_cleared_files": int(np.isin(streams[kind], [number[source["id"]] for source in sources if source["cleared"]]).sum())}
write_container(f"{target}/built/trip-sources.bin", "trip-sources", streams, True)
header, stations = read_container(f"{data}/built/stations.bin")
graph = json.load(open(f"{data}/work/walk_graph/graph.json"))
files = {}
for path in sorted(glob.glob(f"{target}/**", recursive=True)):
    if os.path.isfile(path):
        files[os.path.relpath(path, target)] = {"bytes": os.path.getsize(path), "sha256": hashlib.sha256(open(path, "rb").read()).hexdigest()}
        assert os.path.getsize(path) < 90e6, f"{path} is above 90 MB"
json.dump({"country": country, "stations": header["station_count"], "train_stations": int(stations["train_station"].sum()), "days": trips,
           "tiles": json.load(open(f"{data}/tiles/tiles.json"))["counts"],
           "walking_paths": {"source": "OpenStreetMap, cut out of the Europe extract of Geofabrik (GWDG mirror)", "licence": "ODbL, © OpenStreetMap contributors",
                             **{key: graph[key] for key in ("walkable_ways", "nodes", "undirected_edges", "total_kilometres")}},
           "residents": {"source": "Kontur Population, release of 1 November 2023", "licence": "CC BY 4.0"},
           "sources": [{**source, "in_this_build": {key: value for key, value in report[source["id"]].items() if key not in ("id", "cleared", "days")}} for source in sources],
           "files": files}, open(f"{target}/contents.json", "w", encoding="utf-8"), indent=1, ensure_ascii=False)
print(f"{country}: {sum(entry['bytes'] for entry in files.values()) / 1e6:.1f} MB in {len(files)} files, the largest {max(entry['bytes'] for entry in files.values()) / 1e6:.1f} MB")
