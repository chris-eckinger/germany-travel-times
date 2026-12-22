"""Packs the walking tables of a country that stands alone (no neighbour joined yet) for the website.

  python3 -I countries/sweden/pack_tiles.py <tiles folder> <walking plain folder> <output folder> <built folder>

<tiles folder> comes from walking/leave_out_water.py, <walking plain folder> from build_walking_tables. The files are the
ones that `walking/link_walking.py finish` writes for a country's own tables: coarse-NNN.bin, split-NNN.bin, footpaths.bin
and tiles.json, with the same streams. An access entry whose walk does not fit 16 bits (18.2 hours) is left out, because the
table would show it too short; the tile then keeps its nearer stations, and has none if there are none.
Footpaths also get the changes between two stations that the timetable itself names (transfers.txt, kept in change-times.bin in the
<built folder>) and that are longer than the 500 metres of our own, such as Nynäshamn station - ferry terminal. The published time is
for the whole change, so the two parts every change takes are taken off, but never less than the straight line with a quarter on top at 4.8 km/h.
"""
import glob
import json
import os
import sys

import numpy as np

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")
sys.path[:0] = [os.path.join(ROOT, "walking"), os.path.join(ROOT, "prep")]
from container import read_container, write_container
from read_tables import read_footpaths, read_tiles_part

TILES_PER_PART, LONGEST = 400_000, 65535
tiles_folder, plain, output, built = sys.argv[1:5]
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
stations, given = read_container(f"{built}/stations.bin")[1], read_container(f"{built}/change-times.bin")[1]
count = len(stations["latitude_e7"])
own = list(zip(np.repeat(np.arange(count), np.diff(paths["footpath_offsets"])).tolist(), paths["footpath_station"].tolist(), paths["footpath_seconds"].tolist()))
known = {(start, end) for start, end, _ in own}
part = stations["change_rows"].reshape(-1, 4)[stations["change_row"], 0]
latitude, longitude = stations["latitude_e7"] / 1e7, stations["longitude_e7"] / 1e7
published = {(start, end): seconds for start, end, seconds in zip(given["station_from"].tolist(), given["station_to"].tolist(), given["largest"].tolist()) if start != end and seconds < LONGEST}
added = []
for start, end in sorted(set(published) | {(end, start) for start, end in published}):
    if (start, end) not in known:
        change = max(published.get((start, end), 0), published.get((end, start), 0))          # the same both ways, as every footpath
        metres = np.hypot(latitude[start] - latitude[end], (longitude[start] - longitude[end]) * np.cos(np.radians((latitude[start] + latitude[end]) / 2))) * 111195
        added.append((start, end, int(np.ceil(max(change - int(part[start]) - int(part[end]), metres * 1.25 / (4.8 / 3.6))))))
every = sorted(own + added, key=lambda path: (path[0], path[2], path[1]))
assert all(path[2] < LONGEST for path in every)
print(f"footpaths: {len(own):,} of our own, {len(added):,} added from the timetable, the longest {max(path[2] for path in added) / 60:.0f} minutes")
write_container(f"{output}/footpaths.bin", "footpaths", {
    "footpath_offsets": np.r_[0, np.cumsum(np.bincount([path[0] for path in every], minlength=count))].astype("<u4"),
    "footpath_targets": np.array([path[1] for path in every], dtype="<i4"), "footpath_seconds": np.array([path[2] for path in every], dtype="<u2")}, True, station_count=count)
json.dump(summary, open(f"{output}/tiles.json", "w"), indent=1)
print(json.dumps(summary["groups"], indent=1))
