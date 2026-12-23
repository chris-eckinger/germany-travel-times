"""Packs the walking tables of a country that stands alone (build_alone.sh), in the files link_walking.py "finish" writes.

  python3 -I walking/pack_country_tables.py <plain folder of build_walking_tables> <tiles folder> <station count> <output folder>

Written: coarse-NNN.bin and split-NNN.bin, footpaths.bin, tiles.json (walking/README.md, "Neighbouring countries").
Prints how many tiles have neither residents nor a stop within 800 m.
"""
import glob
import json
import os
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, "..", "prep")]
from container import write_container
from read_tables import read_footpaths, read_tiles_part

TILES_PER_PART = 400_000                                       # as in link_walking.py
plain, tiles_folder, station_count, output = sys.argv[1:5]
os.makedirs(output, exist_ok=True)
for old in glob.glob(f"{output}/*.bin"):
    os.remove(old)
counts = json.load(open(f"{tiles_folder}/counts.json"))
population = np.fromfile(f"{tiles_folder}/population.bin", dtype="<u4")
parts = [read_tiles_part(path) for path in sorted(glob.glob(f"{plain}/tiles-*.bin"))]
before = np.cumsum([0] + [len(part["access_station"]) for part in parts])
offsets = np.concatenate([part["access_offsets"][:-1].astype(np.int64) + start for part, start in zip(parts, before)] + [before[-1:]])
own = {name: np.concatenate([part[name] for part in parts]) for name in ("h3", "latitude_e7", "longitude_e7", "access_station", "access_seconds", "access_kind", "flags")}
assert len(own["h3"]) == len(population) == counts["coarse"] + counts["fine"]
near = np.zeros(len(own["h3"]), dtype=bool)
near[np.repeat(np.arange(len(near)), np.diff(offsets))[own["access_kind"] & 1 > 0]] = True
coarse = np.arange(len(near)) < counts["coarse"]
counts["coarse_without_residents_or_stop_within_800_m"] = int((~near & (population == 0) & coarse).sum())
counts["coarse_with_stop_within_800_m"] = int((near & coarse).sum())
counts["tiles_without_any_station"] = int((np.diff(offsets) == 0).sum())
fine_residents = int(population[~coarse].sum())
counts["residents_of_fine_tiles"] = fine_residents
counts["residents_of_fine_tiles_with_stop_within_800_m"] = int(population[near & ~coarse].sum())
summary = {"counts": counts, "least_residents": counts["least_residents"], "groups": {}}
for name, start, count in (("coarse", 0, counts["coarse"]), ("split", counts["coarse"], counts["fine"])):
    group = {"tiles": count, "access_entries": 0, "parts": []}
    for low in range(start, start + count, TILES_PER_PART):
        high = min(low + TILES_PER_PART, start + count)
        entries, cells = slice(offsets[low], offsets[high]), own["h3"][low:high]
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
assert len(paths["footpath_offsets"]) == int(station_count) + 1
write_container(f"{output}/footpaths.bin", "footpaths", {"footpath_offsets": paths["footpath_offsets"], "footpath_targets": paths["footpath_station"].astype("<i4"),
                "footpath_seconds": paths["footpath_seconds"]}, True, station_count=int(station_count))
json.dump(summary, open(f"{output}/tiles.json", "w"), indent=1)
print(json.dumps(summary["counts"], indent=1))
