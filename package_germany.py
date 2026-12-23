"""Germany's part of the website from the finished package in country-data/germany alone, without the build files package_site.py asks for
(they lie only on the machine that builds Germany's timetable). Run before package_countries.py, which adds the other countries.

Usage, from the repository folder:   python3 -I package_germany.py <published site> <new site folder> [--package=<folder>] [--feed-version=<name>]

From the published site come the libraries, the engines, the residents per tile (census; the tiles have to be the same) and what manifest.json says about the sources.
From the package come days, stations, footpaths and tiles, byte for byte, under names with their content hash: the same package always gets the same names.
The page's own sources are copied from web/. Ready-made lists are left out: they were made for other days.
The dates of the days have to be those of the published site; for another feed name it with --feed-version, and look through "feed" in manifest.json.
"""
import datetime
import hashlib
import json
import os
import shutil
import sys

REPOSITORY = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, REPOSITORY)
sys.path.insert(0, os.path.join(REPOSITORY, "prep"))

import numpy as np

from container import content_hash, read_container, write_container
from package_site import KINDS_OF_DAY, LARGEST_SITE_FILE_BYTES, copy_page

options = dict(argument[2:].split("=", 1) for argument in sys.argv[1:] if argument.startswith("--"))
published, site = [os.path.abspath(argument) for argument in sys.argv[1:] if not argument.startswith("--")]
package = os.path.abspath(options.get("package", os.path.join(REPOSITORY, "country-data", "germany")))
if os.path.exists(site):
    sys.exit(f"STOPPED: {site} is there already")
manifest = json.load(open(f"{published}/manifest.json"))
os.makedirs(f"{site}/data")


def publish(source, name):
    size, hashed_name = os.path.getsize(source), f"{name}.{content_hash(source)}.bin"
    assert size <= LARGEST_SITE_FILE_BYTES, f"{source} is above 25 MB"
    shutil.copyfile(source, f"{site}/data/{hashed_name}")
    return {"file": "data/" + hashed_name, "bytes": size}


def identifiers(streams):
    return streams["h3_high"].astype(np.uint64) << np.uint64(32) | streams["h3_low"]


header, stations = read_container(f"{package}/built/stations.bin")
count = header["station_count"]
# what the walks and links name the stations by: the unpacked file, exactly as prep/unpack_built.py writes it
raw = f"{site}/stations.tmp"
write_container(raw, header["content"], stations, False, **{key: value for key, value in header.items() if key not in ("content", "compression")})
identifier = hashlib.sha256(open(raw, "rb").read()).hexdigest()
os.remove(raw)

for kind in KINDS_OF_DAY:
    path, described = f"{package}/built/service-day-{kind}.bin", manifest["days"][kind]
    day, streams = read_container(path)
    if [day["service_date"], day["fill_date"], day["train_date"]] != [described["date"], described["fill_date"], described["train_date"]] and "feed-version" not in options:
        sys.exit(f"STOPPED: {kind} is made of other dates than the published one. Name the feed with --feed-version.")
    assert day["station_count"] == count, f"{kind} was built for other stations"
    paid = streams["trip_deutschlandticket"] == 0
    described.update(date=day["service_date"], fill_date=day["fill_date"], train_date=day["train_date"], trips=day["trip_count"], hops=day["hop_count"],
                     trips_not_covered_by_deutschlandticket=int(paid.sum()), hops_not_covered_by_deutschlandticket=int(streams["trip_hops"][paid].astype(np.int64).sum()), file=publish(path, f"service-day-{kind}"))
    described.pop("trips_from_fill_date", None)                 # the package does not say it, and nothing reads it
if "feed-version" in options:
    manifest["feed"]["version"] = options["feed-version"]
manifest["packaged"] = str(datetime.date.today())
manifest["stations"] = {"count": count, "identifier": identifier, "file": publish(f"{package}/built/stations.bin", "stations")}
walks_header, walks = read_container(f"{package}/tiles/footpaths.bin")
assert walks_header["station_count"] == count, "the footpaths were built for other stations"
manifest["footpaths"].update(stations_identifier=identifier, directed_pairs=len(walks["footpath_targets"]), file=publish(f"{package}/tiles/footpaths.bin", "footpaths"))

tiles, before = json.load(open(f"{package}/tiles/tiles.json")), manifest["tiles"]
first, parts = 0, []
for part, old in zip(tiles["groups"]["coarse"]["parts"], before["parts"], strict=True):
    path = f"{package}/tiles/{part['file']}"
    part_header, streams = read_container(path)
    assert part_header["station_count"] == count, f"{path} was built for other stations"
    # the residents are listed in the order of the tiles
    if not np.array_equal(identifiers(streams), identifiers(read_container(f"{published}/{old['file']['file']}")[1])):
        sys.exit("STOPPED: these are other tiles than the published ones; the residents have to be counted again (package_site.py)")
    parts.append({"first_tile": first, "tiles": len(streams["h3_low"]), "access_entries": len(streams["access_seconds"]), "file": publish(path, "tiles-" + part["file"].removeprefix("coarse-").removesuffix(".bin"))})
    first += parts[-1]["tiles"]
before.update(stations_identifier=identifier, access_entries=sum(part["access_entries"] for part in parts), parts=parts)
before.pop("on_straight_line_stand_in", None)                   # as above
small = []
for part in tiles["groups"]["split"]["parts"]:
    path = f"{package}/tiles/{part['file']}"
    part_header, streams = read_container(path)
    assert part_header["station_count"] in (0, count) and streams["access_stations"].max() < count, f"{path} was built for other stations"
    small.append({"tiles": part["tiles"], "access_entries": part["access_entries"], "file": publish(path, "trial-tiles-" + part["file"].removesuffix(".bin"))})
manifest["finer_tiles"].update(bytes=sum(part["file"]["bytes"] for part in small), groups={"split": {"tiles": sum(part["tiles"] for part in small), "access_entries": sum(part["access_entries"] for part in small), "parts": small}})
for name in ("prestored", "useless_walks_left_out"):
    manifest.pop(name, None)

copy_page(site)
open(f"{site}/.nojekyll", "w").close()
shutil.copytree(f"{published}/vendor", f"{site}/vendor", dirs_exist_ok=True)


def files_named(value):
    if isinstance(value, dict):
        if isinstance(value.get("file"), str):
            yield value
        value = list(value.values())
    for inner in value if isinstance(value, list) else []:
        yield from files_named(inner)


for described in files_named(manifest):
    path = f"{site}/{described['file']}"
    if not os.path.exists(path):                                # engines, residents
        shutil.copyfile(f"{published}/{described['file']}", path)
    assert os.path.getsize(path) == described["bytes"] and content_hash(path) == described["file"].split(".")[-2], path
json.dump(manifest, open(f"{site}/manifest.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(f"Germany: {count:,} stations, {manifest['days']['weekday']['trips']:,} trips on Monday to Thursday, stations {identifier[:10]}; ready-made lists left out")
