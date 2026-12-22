"""Walking tables of a country by itself, without the links to its neighbours (link_walking.py does both at once).

  python3 -I walking/pack_country.py prepare <stations.raw.bin> <own_stations.bin>     writes the stations for build_walking_tables
  python3 -I walking/pack_country.py finish <tiles folder> <result of build_walking_tables> <output folder>     packs its result

The packed files are the ones link_walking.py writes: coarse-*.bin, split-*.bin, footpaths.bin, tiles.json.
"""
import glob
import json
import os
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, "..", "prep")]
from container import read_container, write_container
from read_tables import read_footpaths, read_tiles_part

TILE = np.dtype([("h3", "<u8"), ("latitude", "<f8"), ("longitude", "<f8")])
STATION = np.dtype([("latitude", "<f8"), ("longitude", "<f8"), ("flag", "<u8")])
TILES_PER_PART = 400_000

if sys.argv[1] == "prepare":
    header, streams = read_container(sys.argv[2])
    records = np.zeros(header["station_count"], dtype=STATION)
    records["latitude"], records["longitude"] = streams["latitude_e7"] / 1e7, streams["longitude_e7"] / 1e7
    records["flag"] = streams["train_station"].astype(np.uint64) | (streams["served_days"].astype(np.uint64) << np.uint64(1))
    records.tofile(sys.argv[3])
    print(f"{len(records):,} stations")
    sys.exit()

tiles_folder, result, output = sys.argv[2:5]
os.makedirs(output, exist_ok=True)
for old in glob.glob(f"{output}/*.bin"):
    os.remove(old)
counts = json.load(open(f"{tiles_folder}/counts.json"))
population = np.fromfile(f"{tiles_folder}/population.bin", dtype="<u4")
parts = [read_tiles_part(path) for path in sorted(glob.glob(f"{result}/tiles-*.bin"))]
before = np.cumsum([0] + [len(part["access_station"]) for part in parts])
offsets = np.concatenate([part["access_offsets"][:-1].astype(np.int64) + start for part, start in zip(parts, before)] + [before[-1:]])
own = {name: np.concatenate([part[name] for part in parts]) for name in ("h3", "latitude_e7", "longitude_e7", "access_station", "access_seconds")}
assert np.array_equal(own["h3"], np.fromfile(f"{tiles_folder}/tiles.bin", dtype=TILE)["h3"]) and len(own["h3"]) == len(population) == counts["coarse"] + counts["fine"]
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
            "access_stations": own["access_station"][entries].astype("<i4"), "access_seconds": own["access_seconds"][entries], "population": population[low:high]}, True)
        assert size <= 25_000_000, f"{file} is too large for the site: lower TILES_PER_PART"
        group["parts"].append({"file": file, "tiles": high - low, "access_entries": int(entries.stop - entries.start), "bytes": size})
        group["access_entries"] += int(entries.stop - entries.start)
    summary["groups"][name] = group
paths = read_footpaths(f"{result}/station_footpaths.bin")
write_container(f"{output}/footpaths.bin", "footpaths", {"footpath_offsets": paths["footpath_offsets"], "footpath_targets": paths["footpath_station"].astype("<i4"),
                "footpath_seconds": paths["footpath_seconds"]}, True, station_count=len(paths["footpath_offsets"]) - 1)
json.dump(summary, open(f"{output}/tiles.json", "w"), indent=1)
none = np.diff(offsets) == 0
print(f"{len(none):,} tiles, {before[-1]:,} walks; tiles without any station: {int(none.sum()):,}, with {int(population[none].sum()):,} residents; {len(paths['footpath_station']):,} footpaths")
