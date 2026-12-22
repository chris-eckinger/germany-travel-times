"""Collects what countries/BRIEF.md asks for into country-data/<country>/.

Usage: python3 -I prep/export_country.py <country>

  built/          stations.bin, service-day-<kind>.bin, trip-facts-<kind>.tsv.gz, change-times.bin, station-ids.txt.gz (the feed's id per station number)
  tiles/          tiles.json, coarse-NNN.bin, split-NNN.bin, footpaths.bin
  border-strip.bin, land.geojson.gz (rounded to about 10 metres)
  tiles_on_land.tar.xz   tiles.bin, population.bin, counts.json: the tiles with their H3 numbers and residents
  timetable.zip   the published timetable without the trips that run on none of the chosen dates (prep/shorten_timetable.py)
  manifest.json   every file with its size and SHA-256
"""
import glob
import gzip
import hashlib
import json
import os
import shutil
import sys
import tarfile

import shapely

country = sys.argv[1]
source, target = f"data/{country}", f"country-data/{country}"
shutil.rmtree(target, ignore_errors=True)
for folder in ("built", "tiles"):
    os.makedirs(f"{target}/{folder}")
KINDS = ("weekday", "friday", "saturday", "sunday")
for name in ["stations.bin", "change-times.bin"] + [f"service-day-{kind}.bin" for kind in KINDS] + [f"trip-facts-{kind}.tsv.gz" for kind in KINDS]:
    shutil.copyfile(f"{source}/built/{name}", f"{target}/built/{name}")
for path in glob.glob(f"{source}/tiles/*"):
    shutil.copyfile(path, f"{target}/tiles/{os.path.basename(path)}")
for name in ("border-strip.bin", "timetable.zip"):
    shutil.copyfile(f"{source}/work/{name}", f"{target}/{name}")


def pack(path, content):
    with open(path, "wb") as handle, gzip.GzipFile(filename="", mode="wb", fileobj=handle, mtime=0, compresslevel=9) as packed:
        packed.write(content)


pack(f"{target}/built/station-ids.txt.gz", open(f"{source}/built/station-ids.txt", "rb").read())
with tarfile.open(f"{target}/tiles_on_land.tar.xz", "w:xz") as archive:
    for name in ("tiles.bin", "population.bin", "counts.json"):
        archive.add(f"{source}/work/tiles_on_land/{name}", arcname=name, filter=lambda info: (setattr(info, "uname", ""), setattr(info, "gname", ""), info)[2])
land = shapely.from_geojson(json.dumps(json.load(open(f"{source}/work/land.geojson"))["geometry"]))
parts = shapely.set_precision(shapely.simplify(shapely.get_parts(land), 0.0001), 0.00001)
land = shapely.multipolygons([part for part in shapely.get_parts(parts) if part.geom_type == "Polygon" and part.area > 1e-7])
pack(f"{target}/land.geojson.gz", json.dumps({"type": "Feature", "properties": {"source": "OpenStreetMap", "licence": "ODbL, © OpenStreetMap contributors"},
     "geometry": json.loads(shapely.to_geojson(land))}, separators=(",", ":")).encode())
files = {}
for path in sorted(glob.glob(f"{target}/**/*", recursive=True)):
    if os.path.isfile(path):
        files[os.path.relpath(path, target)] = {"bytes": os.path.getsize(path), "sha256": hashlib.sha256(open(path, "rb").read()).hexdigest()}
settings = json.load(open("countries.json"))["neighbours"][country]
total = sum(entry["bytes"] for entry in files.values())
json.dump({"country": country, "days": settings["days"], "timetable": settings["timetable"], "bytes": total, "files": files}, open(f"{target}/manifest.json", "w"), indent=1, ensure_ascii=False)
print(f"{country}: {len(files)} files, {total / 1e6:.1f} MB, largest {max(entry['bytes'] for entry in files.values()) / 1e6:.1f} MB")
