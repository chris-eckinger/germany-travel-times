"""Collects what the site and a later joining need of a country into country-data/<country>/, without the large raw files.

Usage: python3 -I prep/export_country.py <country>

  built/      stations.bin, service-day-<kind>.bin, change-times.bin (container format, prep/README.md)
  tiles/      coarse-NNN.bin, split-NNN.bin, footpaths.bin, tiles.json (walking/README.md)
  facts/      trips.parquet, routes.parquet, agency.parquet: the feed's own tables, cut down to the trips of the four days
              (prep/link_countries.py reads line, operator and kind of transport from them); trip-ids-<kind>.txt.gz and station-ids.txt.gz;
              tiles_on_land.tgz with tiles.bin, population.bin and counts.json, for joining the walks; land.geojson.gz, rounded to about a metre
  manifest.json  every file with its size and SHA-256
The raw streams and the hops-<kind>.bin files follow from built/: python3 -I prep/unpack_country.py <country>.
"""
import glob
import gzip
import hashlib
import json
import os
import shutil
import sys
import tarfile

import duckdb
import shapely

country = sys.argv[1]
source, target = f"data/{country}", f"country-data/{country}"
shutil.rmtree(target, ignore_errors=True)
for folder in ("built", "tiles", "facts"):
    os.makedirs(f"{target}/{folder}")
KINDS = ("weekday", "friday", "saturday", "sunday")
for name in ["stations.bin", "change-times.bin"] + [f"service-day-{kind}.bin" for kind in KINDS]:
    shutil.copyfile(f"{source}/built/{name}", f"{target}/built/{name}")
for path in glob.glob(f"{source}/tiles/*"):
    shutil.copyfile(path, f"{target}/tiles/{os.path.basename(path)}")


def pack(path, content):
    with open(path, "wb") as handle, gzip.GzipFile(filename="", mode="wb", fileobj=handle, mtime=0, compresslevel=9) as packed:
        packed.write(content)


for name in ["station-ids.txt"] + [f"trip-ids-{kind}.txt" for kind in KINDS]:
    pack(f"{target}/facts/{name}.gz", open(f"{source}/built/{name}", "rb").read())
connection = duckdb.connect(f"{source}/work/feed.duckdb", read_only=True)
chosen = "SELECT DISTINCT trip_id FROM service_day_hops"
for name, query in (("trips", f"SELECT trip_id, route_id FROM trips WHERE trip_id IN ({chosen}) ORDER BY route_id, trip_id"),
                    ("routes", f"SELECT route_id, agency_id, route_short_name, route_long_name, route_type FROM routes WHERE route_id IN (SELECT route_id FROM trips WHERE trip_id IN ({chosen})) ORDER BY route_id"),
                    ("agency", "SELECT agency_id, agency_name FROM agency ORDER BY agency_id")):
    connection.execute(f"COPY ({query}) TO '{target}/facts/{name}.parquet' (FORMAT parquet, COMPRESSION zstd, COMPRESSION_LEVEL 19)")
with tarfile.open(f"{target}/facts/tiles_on_land.tgz", "w:gz", compresslevel=9) as archive:
    for name in ("tiles.bin", "population.bin", "counts.json"):
        archive.add(f"{source}/work/tiles_on_land/{name}", arcname=name, filter=lambda info: (setattr(info, "uname", ""), setattr(info, "gname", ""), info)[2])
land = shapely.from_geojson(json.dumps(json.load(open(f"{source}/work/land.geojson"))["geometry"]))
parts = shapely.set_precision(shapely.simplify(shapely.get_parts(land), 0.0001), 0.00001)
land = shapely.multipolygons([part for part in shapely.get_parts(parts) if part.geom_type == "Polygon" and part.area > 1e-7])
pack(f"{target}/facts/land.geojson.gz", json.dumps({"type": "Feature", "properties": {"source": "OpenStreetMap", "licence": "ODbL, © OpenStreetMap contributors"},
     "geometry": json.loads(shapely.to_geojson(land))}, separators=(",", ":")).encode())
files = {}
for path in sorted(glob.glob(f"{target}/*/*")):
    files[os.path.relpath(path, target)] = {"bytes": os.path.getsize(path), "sha256": hashlib.sha256(open(path, "rb").read()).hexdigest()}
settings = json.load(open("countries.json"))["neighbours"][country]
json.dump({"country": country, "days": settings["days"], "timetable": settings["timetable"], "bytes": sum(entry["bytes"] for entry in files.values()), "files": files}, open(f"{target}/manifest.json", "w"), indent=1, ensure_ascii=False)
print(f"{country}: {len(files)} files, {sum(entry['bytes'] for entry in files.values()) / 1e6:.1f} MB, largest {max(entry['bytes'] for entry in files.values()) / 1e6:.1f} MB")
