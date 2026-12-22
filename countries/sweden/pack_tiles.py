"""Packs the walking tables of a country that stands alone (no neighbour joined yet) for the website.

  python3 -I countries/sweden/pack_tiles.py <tiles folder> <walking plain folder> <output folder>

<tiles folder> comes from walking/leave_out_water.py, <walking plain folder> from build_walking_tables. The files are the
ones that `walking/link_walking.py finish` writes for a country's own tables: coarse-NNN.bin, split-NNN.bin, footpaths.bin
and tiles.json, with the same streams. An access entry whose walk does not fit 16 bits (18.2 hours) is left out, because the
table would show it too short; the tile then keeps its nearer stations, and has none if there are none.
"""
import glob
import json
import os
import sys

import numpy as np

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")
sys.path[:0] = [os.path.join(ROOT, "walking"), os.path.join(ROOT, "prep")]
from container import write_container
from read_tables import read_footpaths, read_tiles_part

TILES_PER_PART, LONGEST = 400_000, 65535
tiles_folder, plain, output = sys.argv[1:4]
os.makedirs(output, exist_ok=True)
counts = json.load(open(f"{tiles_folder}/counts.json"))
population = np.fromfile(f"{tiles_folder}/population.bin", dtype="<u4")
parts = [read_tiles_part(path) for path in sorted(glob.glob(f"{plain}/tiles-*.bin"))]
table = {name: np.concatenate([part[name] for part in parts]) for name in ("h3", "latitude_e7", "longitude_e7", "access_station", "access_seconds")}
per_tile = np.concatenate([np.diff(part["access_offsets"].astype(np.int64)) for part in parts])
keep = table["access_seconds"] < LONGEST
owner = np.repeat(np.arange(len(per_tile)), per_tile)[keep]
offsets = np.r_[0, np.cumsum(np.bincount(owner, minlength=len(per_tile)))]
stations, seconds = table["access_station"][keep], table["access_seconds"][keep]
assert len(per_tile) == len(population) == counts["coarse"] + counts["fine"]
print(f"{int((~keep).sum()):,} access entries beyond 18.2 hours left out; {int((np.diff(offsets) == 0).sum()):,} tiles without any station")
summary = {"counts": counts, "least_residents": counts["least_residents"], "groups": {}}
for name, start, count in (("coarse", 0, counts["coarse"]), ("split", counts["coarse"], counts["fine"])):
    group = {"tiles": count, "access_entries": 0, "parts": []}
    for low in range(start, start + count, TILES_PER_PART):
        high = min(low + TILES_PER_PART, start + count)
        entries, cells, file = slice(offsets[low], offsets[high]), table["h3"][low:high], f"{name}-{len(group['parts']):03d}.bin"
        size = write_container(f"{output}/{file}", "tiles", {
            "h3_low": (cells & np.uint64(0xFFFFFFFF)).astype("<u4"), "h3_high": (cells >> np.uint64(32)).astype("<u4"),
            "latitude_e7": table["latitude_e7"][low:high], "longitude_e7": table["longitude_e7"][low:high],
            "access_offsets": (offsets[low:high + 1] - offsets[low]).astype("<u4"),
            "access_stations": stations[entries].astype("<i4"), "access_seconds": seconds[entries], "population": population[low:high]}, True)
        group["parts"].append({"file": file, "tiles": high - low, "access_entries": int(entries.stop - entries.start), "bytes": size})
        group["access_entries"] += int(entries.stop - entries.start)
    summary["groups"][name] = group
paths = read_footpaths(f"{plain}/station_footpaths.bin")
write_container(f"{output}/footpaths.bin", "footpaths", {"footpath_offsets": paths["footpath_offsets"], "footpath_targets": paths["footpath_station"].astype("<i4"),
                "footpath_seconds": paths["footpath_seconds"]}, True, station_count=len(paths["footpath_offsets"]) - 1)
json.dump(summary, open(f"{output}/tiles.json", "w"), indent=1)
print(json.dumps(summary["groups"], indent=1))
