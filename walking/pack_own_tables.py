"""Packs a country's own walking tables for the website, without any neighbour. For countries built standing alone.

  python3 -I walking/pack_own_tables.py <country tiles folder> <plain folder of build_walking_tables> <output folder>

Writes the same files as `link_walking.py finish` does for a country's own part (coarse-NNN.bin, split-NNN.bin, footpaths.bin, tiles.json),
so a later joining can replace them or leave them. <country tiles folder> holds tiles.bin, population.bin and counts.json.
"""
import glob
import json
import os
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.join(HERE, "..", "prep"))
from container import write_container
from read_tables import read_footpaths, read_tiles_part

TILES_PER_PART = 400_000
tiles_folder, plain, output = sys.argv[1:4]
os.makedirs(output, exist_ok=True)
counts = json.load(open(f"{tiles_folder}/counts.json"))
population = np.fromfile(f"{tiles_folder}/population.bin", dtype="<u4")
parts = [read_tiles_part(path) for path in sorted(glob.glob(f"{plain}/tiles-*.bin"))]
before = np.cumsum([0] + [len(part["access_station"]) for part in parts])
offsets = np.concatenate([part["access_offsets"][:-1].astype(np.int64) + start for part, start in zip(parts, before)] + [before[-1:]])
own = {name: np.concatenate([part[name] for part in parts]) for name in ("h3", "latitude_e7", "longitude_e7", "access_station", "access_seconds")}
# Seconds are stored in 16 bits, so 65535 means "18.2 hours or more". The engine counts up to 24 hours and would take such a walk as exactly
# 18.2 hours (a quarter of Iceland's tiles), so these entries are left out; their tile may keep an empty list.
real = own["access_seconds"] < 65535
print(f"{int((~real).sum()):,} walks of 18.2 hours or more left out")
offsets = np.concatenate([[0], np.cumsum(real)])[offsets]
own["access_station"], own["access_seconds"] = own["access_station"][real], own["access_seconds"][real]
assert len(own["h3"]) == counts["coarse"] + counts["fine"] == len(population)
summary = {"counts": counts, "least_residents": counts["least_residents"], "groups": {}}
for name, start, count in (("coarse", 0, counts["coarse"]), ("split", counts["coarse"], counts["fine"])):
    group = {"tiles": count, "access_entries": 0, "parts": []}
    for low in range(start, start + count, TILES_PER_PART):
        high = min(low + TILES_PER_PART, start + count)
        entries = slice(offsets[low], offsets[high])
        cells = own["h3"][low:high]
        file = f"{name}-{len(group['parts']):03d}.bin"
        size = write_container(f"{output}/{file}", "tiles", {
            "h3_low": (cells & np.uint64(0xFFFFFFFF)).astype("<u4"), "h3_high": (cells >> np.uint64(32)).astype("<u4"),
            "latitude_e7": own["latitude_e7"][low:high], "longitude_e7": own["longitude_e7"][low:high],
            "access_offsets": (offsets[low:high + 1] - offsets[low]).astype("<u4"),
            "access_stations": own["access_station"][entries].astype("<i4"), "access_seconds": own["access_seconds"][entries],
            "population": population[low:high]}, True)
        group["parts"].append({"file": file, "tiles": high - low, "access_entries": int(entries.stop - entries.start), "bytes": size})
        group["access_entries"] += int(entries.stop - entries.start)
    summary["groups"][name] = group
paths = read_footpaths(f"{plain}/station_footpaths.bin")
write_container(f"{output}/footpaths.bin", "footpaths", {"footpath_offsets": paths["footpath_offsets"], "footpath_targets": paths["footpath_station"].astype("<i4"),
                "footpath_seconds": paths["footpath_seconds"]}, True, station_count=len(paths["footpath_offsets"]) - 1)
json.dump(summary, open(f"{output}/tiles.json", "w"), indent=1)
print(json.dumps(summary, indent=1))
