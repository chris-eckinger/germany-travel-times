"""Packs the walking tables of one country that stands alone. link_walking.py does the same and adds the walks across a border.

  python3 -I walking/pack_country.py prepare <stations.raw.bin> <own_stations.bin>
  python3 -I walking/pack_country.py finish  <country tiles folder> <folder of build_walking_tables> <output folder>

"prepare" writes the station list that build_walking_tables reads. "finish" writes coarse-NNN.bin, split-NNN.bin, footpaths.bin
and tiles.json, in the layout of link_walking.py, and prints how many tiles have neither residents nor a stop nearby.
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
WALK_SECONDS = 600                  # "nearby": the walk of 800 m that every list covers

if sys.argv[1] == "prepare":
    header, streams = read_container(sys.argv[2])
    records = np.zeros(header["station_count"], dtype=[("latitude", "<f8"), ("longitude", "<f8"), ("flag", "<u8")])
    records["latitude"], records["longitude"] = streams["latitude_e7"] / 1e7, streams["longitude_e7"] / 1e7
    records["flag"] = streams["train_station"].astype(np.uint64) | (streams["served_days"].astype(np.uint64) << np.uint64(1))
    records.tofile(sys.argv[3])
    print(f"{len(records):,} stations")
    sys.exit()

tiles_folder, tables, output = sys.argv[2:5]
os.makedirs(output, exist_ok=True)
parts = [read_tiles_part(path) for path in sorted(glob.glob(f"{tables}/tiles-*.bin"))]
before = np.cumsum([0] + [len(part["access_station"]) for part in parts])
offsets = np.concatenate([part["access_offsets"][:-1].astype(np.int64) + start for part, start in zip(parts, before)] + [before[-1:]])
own = {name: np.concatenate([part[name] for part in parts]) for name in ("h3", "latitude_e7", "longitude_e7", "access_station", "access_seconds")}
counts = json.load(open(f"{tiles_folder}/counts.json"))
population = np.fromfile(f"{tiles_folder}/population.bin", dtype="<u4")
assert np.array_equal(own["h3"], np.fromfile(f"{tiles_folder}/tiles.bin", dtype=[("h3", "<u8"), ("latitude", "<f8"), ("longitude", "<f8")])["h3"])
near = np.zeros(len(population), dtype=bool)
near[np.repeat(np.arange(len(population)), np.diff(offsets))[own["access_seconds"] <= WALK_SECONDS]] = True
summary = {"counts": counts, **({"least_residents": counts["least_residents"]} if "least_residents" in counts else {}), "groups": {}}
for name, start, count in (("coarse", 0, counts["coarse"]), ("split", counts["coarse"], counts["fine"])):
    group = {"tiles": count, "access_entries": 0, "parts": [],
             "without_residents_and_stops_nearby": int(((population == 0) & ~near)[start:start + count].sum()), "without_stops_nearby": int((~near)[start:start + count].sum())}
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
paths = read_footpaths(f"{tables}/station_footpaths.bin")
size = write_container(f"{output}/footpaths.bin", "footpaths", {"footpath_offsets": paths["footpath_offsets"], "footpath_targets": paths["footpath_station"].astype("<i4"),
                       "footpath_seconds": paths["footpath_seconds"]}, True, station_count=len(paths["footpath_offsets"]) - 1)
json.dump(summary, open(f"{output}/tiles.json", "w"), indent=1)
print(json.dumps(summary, indent=1), f"footpaths {size:,} bytes")
