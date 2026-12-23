"""Puts a country that is on the page together again as a finished package, so that a further country can be joined to it without building it anew.

  python3 -I prep/published_package.py <country, or germany> <site folder, e.g. docs> <output folder> [<folder with what the page does not carry>]

From the site: stations, timetables, tiles with their walks, footpaths, its links to countries before it, the simplified outline. The page does not carry the
trip facts, the lists of which trips are the same train (link-<neighbour>/link-relations-<kind>.json) and the exact outline (land.geojson, for Germany
germany_land.geojson): they come from the last folder and win over the site's files, also in its subfolders built/ and walking/. Files of an older state would point to other trips:
the number of trips has to agree. A border strip (walking/border_strip.py) goes into the package if the folder has one; without it the country can only be
joined to countries that do not touch it. join_packages.sh reads the result.
"""
import glob
import gzip
import json
import os
import shutil
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from container import read_container, write_container

KINDS = ("weekday", "friday", "saturday", "sunday")
country, site, output = sys.argv[1:4]
extra = sys.argv[4] if len(sys.argv) > 4 else None
index, manifest = (json.load(open(f"{site}/{name}.json", encoding="utf-8")) for name in ("countries", "manifest"))
shutil.rmtree(output, ignore_errors=True)
for folder in ("built", "tiles"):
    os.makedirs(f"{output}/{folder}")
take = lambda described, name: shutil.copyfile(f"{site}/{described['file']}", f"{output}/{name}")
if country == "germany":
    entry, footpaths = manifest, manifest["footpaths"]["file"]
    groups = {"coarse": {"tiles": manifest["tiles"]["count"], "access_entries": manifest["tiles"]["access_entries"], "parts": manifest["tiles"]["parts"]}, "split": {"tiles": 0, "access_entries": 0, "parts": []}}
    least = 0
else:
    entry = index["countries"][country]
    footpaths, groups, least = entry["footpaths"]["file"], {name: entry["tiles"][name] for name in ("coarse", "split")}, entry["tiles"]["least_residents"]
take(entry["stations"]["file"], "built/stations.bin")
for kind in KINDS:
    take(entry["days"][kind]["file"], f"built/service-day-{kind}.bin")
take(footpaths, "tiles/footpaths.bin")
summary = {"counts": {"coarse": groups["coarse"]["tiles"], "fine": groups["split"]["tiles"], "least_residents": least, "residents": entry.get("residents", 0)}, "least_residents": least, "groups": {}}
for name, group in groups.items():
    parts = []
    for number, part in enumerate(group["parts"]):
        file = f"{name}-{number:03d}.bin"
        header, streams = read_container(f"{site}/{part['file']['file']}")
        if "population" in streams:
            take(part["file"], f"tiles/{file}")
        else:                               # Germany's residents stand in the manifest's own file; joining does not need them
            write_container(f"{output}/tiles/{file}", "tiles", {**streams, "population": np.zeros(len(streams["h3_low"]), dtype="<u4")}, True)
        parts.append({"file": file, "tiles": part["tiles"], "access_entries": part["access_entries"], "bytes": os.path.getsize(f"{output}/tiles/{file}")})
    summary["groups"][name] = {"tiles": group["tiles"], "access_entries": group["access_entries"], "parts": parts}
json.dump(summary, open(f"{output}/tiles/tiles.json", "w"), indent=1)
for link in index["links"]:
    if link["countries"][1] == country:
        folder = f"link-{link['countries'][0]}"
        os.makedirs(f"{output}/{folder}")
        for name in ("stations", "tiles", "footpaths"):
            take(link[name], f"{folder}/link-{name}.bin")
        for size, described in link.get("ticket", {}).items():
            take(described, f"{folder}/link-ticket-{size}.bin")
        for kind in KINDS:
            take(link["days"][kind], f"{folder}/link-{kind}.bin")
        json.dump(link["built_for"], open(f"{output}/{folder}/built-for.json", "w"), indent=1)
if country != "germany":
    rings = json.load(open(f"{site}/{entry['outline']['file']}"))
    json.dump({"type": "Feature", "properties": {"simplified": True}, "geometry": {"type": "MultiPolygon", "coordinates": [[ring + ring[:1]] for ring in rings]}}, open(f"{output}/land.geojson", "w"))
if extra:
    for path in sorted(glob.glob(f"{extra}/built/trip-facts-*") + glob.glob(f"{extra}/trip-facts-*") + glob.glob(f"{extra}/built/change-times.bin")):
        shutil.copyfile(path, f"{output}/built/{os.path.basename(path)}")
    for path in sorted(glob.glob(f"{extra}/link-*/*")):
        folder = os.path.basename(os.path.dirname(path))
        if os.path.isdir(f"{output}/{folder}"):
            if os.path.basename(path) == "built-for.json":
                assert json.load(open(path)) == json.load(open(f"{output}/{folder}/built-for.json")), f"{path} belongs to another state than the site"
            shutil.copyfile(path, f"{output}/{folder}/{os.path.basename(path)}")
    for path in (f"{extra}/walking/germany_land.geojson", f"{extra}/land.geojson", f"{extra}/border-strip.bin"):
        if os.path.exists(path):
            shutil.copyfile(path, f"{output}/{'border-strip.bin' if path.endswith('.bin') else 'land.geojson'}")
for kind in KINDS:
    path, trips = f"{output}/built/trip-facts-{kind}.tsv.gz", entry["days"][kind]["trips"]
    assert os.path.exists(path), f"no trip facts for {kind}: the page does not carry them, name a folder that has them"
    with gzip.open(path, "rt", encoding="utf-8") as lines:
        count = sum(1 for _ in lines) - 1
    assert count == trips, f"{kind}: {count:,} trip facts for {trips:,} trips, an older state"
print(f"{country}: {entry['stations']['count']:,} stations, {summary['counts']['coarse']:,} tiles and {summary['counts']['fine']:,} small ones, links to {', '.join(sorted(os.path.basename(path)[5:] for path in glob.glob(f'{output}/link-*'))) or 'nobody'}; "
      + ("with a border strip" if os.path.exists(f"{output}/border-strip.bin") else "no border strip"))
