"""Packs the walking tables of a country that stands alone, in the files the website reads for a country.

  python3 -I walking/pack_country.py <tiles folder> <output of build_walking_tables> <output folder>

The same files as `link_walking.py finish` writes for the country itself (coarse-NNN.bin, split-NNN.bin, footpaths.bin, tiles.json),
without a neighbour. When the country is joined to a neighbour later, link_walking.py writes them again.
"""
import glob
import json
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "prep"))
from container import write_container
from read_tables import read_footpaths, read_tiles_part

TILES_PER_PART = 400_000                             # as in link_walking.py
tiles_folder, tables_folder, output = sys.argv[1:4]
os.makedirs(output, exist_ok=True)
counts = json.load(open(f"{tiles_folder}/counts.json"))
population = np.fromfile(f"{tiles_folder}/population.bin", dtype="<u4")
parts = [read_tiles_part(path) for path in sorted(glob.glob(f"{tables_folder}/tiles-*.bin"))]
before = np.cumsum([0] + [len(part["access_station"]) for part in parts])
offsets = np.concatenate([part["access_offsets"][:-1].astype(np.int64) + start for part, start in zip(parts, before)] + [before[-1:]])
table = {name: np.concatenate([part[name] for part in parts]) for name in ("h3", "latitude_e7", "longitude_e7", "access_station", "access_seconds")}
assert len(table["h3"]) == counts["coarse"] + counts["fine"] == len(population)
for old in glob.glob(f"{output}/*.bin"):
    os.remove(old)
summary = {"counts": counts, "least_residents": counts["least_residents"], "groups": {}}
for name, start, count in (("coarse", 0, counts["coarse"]), ("split", counts["coarse"], counts["fine"])):
    group = {"tiles": count, "access_entries": 0, "parts": []}
    for low in range(start, start + count, TILES_PER_PART):
        high = min(low + TILES_PER_PART, start + count)
        entries, cells = slice(offsets[low], offsets[high]), table["h3"][low:high]
        file = f"{name}-{len(group['parts']):03d}.bin"
        size = write_container(f"{output}/{file}", "tiles", {
            "h3_low": (cells & np.uint64(0xFFFFFFFF)).astype("<u4"), "h3_high": (cells >> np.uint64(32)).astype("<u4"),
            "latitude_e7": table["latitude_e7"][low:high], "longitude_e7": table["longitude_e7"][low:high],
            "access_offsets": (offsets[low:high + 1] - offsets[low]).astype("<u4"),
            "access_stations": table["access_station"][entries].astype("<i4"), "access_seconds": table["access_seconds"][entries],
            "population": population[low:high]}, True)
        group["parts"].append({"file": file, "tiles": high - low, "access_entries": int(entries.stop - entries.start), "bytes": size})
        group["access_entries"] += int(entries.stop - entries.start)
    summary["groups"][name] = group
paths = read_footpaths(f"{tables_folder}/station_footpaths.bin")
write_container(f"{output}/footpaths.bin", "footpaths", {"footpath_offsets": paths["footpath_offsets"], "footpath_targets": paths["footpath_station"].astype("<i4"),
                "footpath_seconds": paths["footpath_seconds"]}, True, station_count=len(paths["footpath_offsets"]) - 1)
json.dump(summary, open(f"{output}/tiles.json", "w"), indent=1)
print(json.dumps(summary, indent=1))
