"""Packs a country's walking tables for the website, as walking/link_walking.py does, but without a first country beside it.

  python3 -I countries/british-isles/pack_tiles.py <tiles folder> <folder of build_walking_tables> <stations.raw.bin> <output folder>

Written: coarse-*.bin, split-*.bin, footpaths.bin and tiles.json. Also prints how many tiles have neither residents nor a stop nearby.
"""
import glob
import json
import os
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [os.path.join(HERE, "..", "..", "prep"), os.path.join(HERE, "..", "..", "walking")]
from container import read_container, write_container
from read_tables import read_footpaths, read_tiles_part

TILES_PER_PART, NEAR_SECONDS = 400_000, 900          # near: 15 minutes, 1.2 km on foot
tiles_folder, tables, stations_path, output = sys.argv[1:5]
os.makedirs(output, exist_ok=True)
counts = json.load(open(f"{tiles_folder}/counts.json"))
population = np.fromfile(f"{tiles_folder}/population.bin", dtype="<u4")
parts = [read_tiles_part(path) for path in sorted(glob.glob(f"{tables}/tiles-*.bin"))]
before = np.cumsum([0] + [len(part["access_station"]) for part in parts])
offsets = np.concatenate([part["access_offsets"][:-1].astype(np.int64) + start for part, start in zip(parts, before)] + [before[-1:]])
own = {name: np.concatenate([part[name] for part in parts]) for name in ("h3", "latitude_e7", "longitude_e7", "access_station", "access_seconds")}
assert np.array_equal(own["h3"], np.fromfile(f"{tiles_folder}/tiles.bin", dtype=[("h3", "<u8"), ("place", "<f8", 2)])["h3"])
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
size = write_container(f"{output}/footpaths.bin", "footpaths", {"footpath_offsets": paths["footpath_offsets"], "footpath_targets": paths["footpath_station"].astype("<i4"),
                       "footpath_seconds": paths["footpath_seconds"]}, True, station_count=read_container(stations_path)[0]["station_count"])
json.dump(summary, open(f"{output}/tiles.json", "w"), indent=1)
coarse = counts["coarse"]
nearest = np.full(len(own["h3"]), np.iinfo(np.int64).max)
np.minimum.at(nearest, np.repeat(np.arange(len(nearest)), np.diff(offsets)), own["access_seconds"].astype(np.int64))
empty, far, none = population[:coarse] == 0, nearest[:coarse] > NEAR_SECONDS, np.diff(offsets)[:coarse] == 0
print(f"{coarse:,} coarse tiles: {int(empty.sum()):,} without residents, {int(far.sum()):,} without a stop within {NEAR_SECONDS // 60} minutes on foot, {int((empty & far).sum()):,} with neither; {int(none.sum()):,} reach no stop at all")
people = population[coarse:]
print(f"residents of the fine tiles with a stop within 15 minutes: {people[nearest[coarse:] <= NEAR_SECONDS].sum() / max(people.sum(), 1):.1%}; footpaths {len(paths['footpath_station']):,}, {size / 1e6:.1f} MB")
