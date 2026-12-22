"""Packs the walking tables of a country that stands alone. link_walking.py does the same for a country that is joined to Germany at once.

  python3 -I walking/pack_country.py <tiles folder> <folder of build_walking_tables> <stations.bin> <output folder>

Written: coarse-000.bin, split-000.bin, ... (tiles with their residents and walks), footpaths.bin, tiles.json; the format of link_walking.py finish.
Prints how many tiles have neither residents nor a station within reach.
"""
import glob
import json
import os
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.join(HERE, "..", "prep"))
from container import read_container, write_container
from read_tables import read_footpaths, read_tiles_part

TILES_PER_PART = 400_000
NEARBY_SECONDS = 3600                # an hour's walk, about 4.8 km
tiles_folder, tables, stations_path, output = sys.argv[1:5]
os.makedirs(output, exist_ok=True)
for path in glob.glob(f"{output}/coarse-*.bin") + glob.glob(f"{output}/split-*.bin"):
    os.remove(path)
parts = [read_tiles_part(path) for path in sorted(glob.glob(f"{tables}/tiles-*.bin"))]
before = np.cumsum([0] + [len(part["access_station"]) for part in parts])
offsets = np.concatenate([part["access_offsets"][:-1].astype(np.int64) + start for part, start in zip(parts, before)] + [before[-1:]])
own = {name: np.concatenate([part[name] for part in parts]) for name in ("h3", "latitude_e7", "longitude_e7", "access_station", "access_seconds")}
counts = json.load(open(f"{tiles_folder}/counts.json"))
population = np.fromfile(f"{tiles_folder}/population.bin", dtype="<u4")
station_count = read_container(stations_path)[0]["station_count"]
assert len(own["h3"]) == counts["coarse"] + counts["fine"] == len(population) and own["access_station"].max() < station_count
summary = {"counts": counts, "least_residents": counts["least_residents"], "groups": {}}
for name, start, count in (("coarse", 0, counts["coarse"]), ("split", counts["coarse"], counts["fine"])):
    group = {"tiles": count, "access_entries": 0, "parts": []}
    for low in range(start, start + count, TILES_PER_PART):
        high = min(low + TILES_PER_PART, start + count)
        entries, cells, file = slice(offsets[low], offsets[high]), own["h3"][low:high], f"{name}-{len(group['parts']):03d}.bin"
        size = write_container(f"{output}/{file}", "tiles", {
            "h3_low": (cells & np.uint64(0xFFFFFFFF)).astype("<u4"), "h3_high": (cells >> np.uint64(32)).astype("<u4"),
            "latitude_e7": own["latitude_e7"][low:high], "longitude_e7": own["longitude_e7"][low:high],
            "access_offsets": (offsets[low:high + 1] - offsets[low]).astype("<u4"),
            "access_stations": own["access_station"][entries].astype("<i4"), "access_seconds": own["access_seconds"][entries],
            "population": population[low:high]}, True)
        group["parts"].append({"file": file, "tiles": high - low, "access_entries": int(entries.stop - entries.start), "bytes": size})
        group["access_entries"] += int(entries.stop - entries.start)
    summary["groups"][name] = group
paths = read_footpaths(f"{tables}/station_footpaths.bin")
assert len(paths["footpath_offsets"]) == station_count + 1
write_container(f"{output}/footpaths.bin", "footpaths", {"footpath_offsets": paths["footpath_offsets"], "footpath_targets": paths["footpath_station"].astype("<i4"),
                "footpath_seconds": paths["footpath_seconds"]}, True, station_count=station_count)
tile = np.repeat(np.arange(len(own["h3"])), np.diff(offsets))
near = np.zeros(len(own["h3"]), dtype=bool)
near[tile[own["access_seconds"] <= NEARBY_SECONDS]] = True
listed = np.diff(offsets) > 0
coarse = np.arange(len(near)) < counts["coarse"]
summary["neither_residents_nor_a_station_within_an_hour"] = int((coarse & (population == 0) & ~near).sum())
summary["residents_more_than_an_hour_from_a_station"] = int(population[coarse & ~near].sum())
summary["tiles_without_any_station"] = int((~listed).sum())
json.dump(summary, open(f"{output}/tiles.json", "w"), indent=1)
print(json.dumps(summary))
