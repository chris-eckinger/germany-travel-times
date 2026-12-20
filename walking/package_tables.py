"""Packs the plain walking tables into the project's container format (prep/README.md) and writes a manifest.

  python3 -I walking/package_tables.py <plain folder> <stations file from prep> <graph folder> <outline note> <output folder>

Writes into <output folder>:
  containers/tiles-NNN.bin, footpaths.bin          deflated streams, for the website
  containers/tiles-NNN.raw.bin, footpaths.raw.bin  the same streams, not compressed
  manifest.json                                    sources, settings, counts, files with sizes and SHA-256
The stream layout is documented in walking/README.md.
"""
import glob
import hashlib
import json
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "prep"))
from container import write_container
from read_tables import read_footpaths, read_tiles_part

plain_folder, stations_path, graph_folder, outline_note, output_folder = sys.argv[1:6]
container_folder = f"{output_folder}/containers"
os.makedirs(container_folder, exist_ok=True)


def sha256_of(path):
    digest = hashlib.sha256()
    with open(path, "rb") as handle:
        for block in iter(lambda: handle.read(1 << 20), b""):
            digest.update(block)
    return digest.hexdigest()


def write_both(name, content, streams, station_count):
    files = {}
    for suffix, compressed in ((".bin", True), (".raw.bin", False)):
        path = f"{container_folder}/{name}{suffix}"
        write_container(path, content, streams, compressed, station_count=station_count)
        files["site" if compressed else "native"] = {"file": f"containers/{name}{suffix}", "bytes": os.path.getsize(path), "sha256": sha256_of(path)}
    return files


summary = json.load(open(f"{plain_folder}/summary.json"))
station_count = summary["stations"]
footpaths = read_footpaths(f"{plain_folder}/station_footpaths.bin")
footpath_files = write_both("footpaths", "footpaths", {
    "footpath_offsets": footpaths["footpath_offsets"],
    "footpath_targets": footpaths["footpath_station"].astype("<i4"),
    "footpath_seconds": footpaths["footpath_seconds"],
    "station_snap_metres": footpaths["snap_metres"],
}, station_count)

parts = []
for part_summary in summary["tile_parts"]:
    part = read_tiles_part(f"{plain_folder}/{part_summary['file']}")
    name = part_summary["file"].removesuffix(".bin")
    files = write_both(name, "tiles", {
        "h3_low": (part["h3"] & np.uint64(0xFFFFFFFF)).astype("<u4"),
        "h3_high": (part["h3"] >> np.uint64(32)).astype("<u4"),
        "latitude_e7": part["latitude_e7"],
        "longitude_e7": part["longitude_e7"],
        "access_offsets": part["access_offsets"],
        "access_stations": part["access_station"].astype("<i4"),
        "access_seconds": part["access_seconds"],
        "access_kinds": part["access_kind"],
        "snap_metres": part["snap_metres"],
        "flags": part["flags"],
    }, station_count)
    parts.append({
        "first_tile": part_summary["first_tile"], "tiles": part_summary["tiles"], "access_entries": part_summary["entries"],
        "method": "real paths" if part_summary["straight_line_tiles"] < part_summary["tiles"] else "straight line times detour factor",
        "tiles_on_straight_line_stand_in": part_summary["straight_line_tiles"], **files,
    })

graph = json.load(open(f"{graph_folder}/graph.json"))
extract_hash_path = graph["extract"] + ".sha256"
manifest = {
    "format": "containers GTTDATA1 (prep/README.md) with the streams of walking/README.md",
    "walking_paths": {
        "source": "OpenStreetMap, Germany extract of Geofabrik, downloaded from the GWDG mirror",
        "url": "https://ftp5.gwdg.de/pub/misc/openstreetmap/download.geofabrik.de/germany-latest.osm.pbf",
        "licence": "ODbL, © OpenStreetMap contributors",
        "extract_bytes": graph["extract_bytes"],
        "extract_sha256": open(extract_hash_path).read().split()[0] if os.path.exists(extract_hash_path) else None,
        "walkable_ways": graph["walkable_ways"], "graph_nodes": graph["nodes"], "graph_edges": graph["undirected_edges"],
        "graph_kilometres": graph["total_kilometres"],
    },
    "tiles_outline": outline_note,
    "stations_file": {"file": stations_path, "sha256": sha256_of(stations_path), "stations": station_count},
    "settings": summary["settings"],
    "counts": {key: summary[key] for key in (
        "stations_snapped", "train_stations", "footpath_directed_pairs", "stations_with_footpath", "tiles", "tiles_snapped",
        "access_entries", "tiles_with_station_within_access_distance", "tiles_with_train_station", "tiles_straight_line")},
    "regions_on_straight_line_stand_in": [],
    "footpaths": {"method": "real paths", "real_paths": True, **footpath_files},
    "tile_parts": parts,
}
json.dump(manifest, open(f"{output_folder}/manifest.json", "w"), indent=1, ensure_ascii=False)
for path in sorted(glob.glob(f"{container_folder}/*.bin")):
    print(f"{os.path.getsize(path):>12,}  {path}")
