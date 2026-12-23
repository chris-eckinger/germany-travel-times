"""The walking tables of a country that is not joined to a neighbour (yet). The joining with a neighbour stays with link_walking.py.

  python3 -I walking/country_alone.py cut     <folder with tiles.bin, population.bin, counts.json> <degrees west>    leaves out tiles west of it (far islands)
  python3 -I walking/country_alone.py prepare <stations.raw.bin> <own_stations.bin>
      then: build_walking_tables <walk graph> <tiles folder>/tiles.bin <own_stations.bin> <plain folder> --tiles-per-part 400000
  python3 -I walking/country_alone.py finish  <stations.raw.bin> <tiles folder> <plain folder> <output folder>

"finish" writes the same files as link_walking.py does for the country itself: coarse-…bin, split-…bin, footpaths.bin, tiles.json.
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

TILE = np.dtype([("h3", "<u8"), ("latitude", "<f8"), ("longitude", "<f8")])
STATION = np.dtype([("latitude", "<f8"), ("longitude", "<f8"), ("flag", "<u8")])
TILES_PER_PART = 400_000
mode, *arguments = sys.argv[1:]

if mode == "cut":
    folder, west = arguments[0], float(arguments[1])
    tiles, population = np.fromfile(f"{folder}/tiles.bin", dtype=TILE), np.fromfile(f"{folder}/population.bin", dtype="<u4")
    counts = json.load(open(f"{folder}/counts.json"))
    keep = tiles["longitude"] >= west
    coarse = counts["coarse"]
    print(f"{int((~keep).sum()):,} tiles west of {west} left out, with {int(population[:coarse][~keep[:coarse]].sum()):,} residents")
    counts.update(coarse=int(keep[:coarse].sum()), fine=int(keep[coarse:].sum()), residents=int(population[:coarse][keep[:coarse]].sum()))
    assert counts["fine"] % 7 == 0
    tiles[keep].tofile(f"{folder}/tiles.bin")
    population[keep].tofile(f"{folder}/population.bin")
    json.dump(counts, open(f"{folder}/counts.json", "w"), indent=1)
elif mode == "prepare":
    header, streams = read_container(arguments[0])
    records = np.zeros(header["station_count"], dtype=STATION)
    records["latitude"], records["longitude"] = streams["latitude_e7"] / 1e7, streams["longitude_e7"] / 1e7
    records["flag"] = streams["train_station"].astype(np.uint64) | (streams["served_days"].astype(np.uint64) << np.uint64(1))
    records.tofile(arguments[1])
elif mode == "finish":
    stations, tiles_folder, plain, output = arguments
    os.makedirs(output, exist_ok=True)
    counts, population = json.load(open(f"{tiles_folder}/counts.json")), np.fromfile(f"{tiles_folder}/population.bin", dtype="<u4")
    parts = [read_tiles_part(path) for path in sorted(glob.glob(f"{plain}/tiles-*.bin"))]
    before = np.cumsum([0] + [len(part["access_station"]) for part in parts])
    offsets = np.concatenate([part["access_offsets"][:-1].astype(np.int64) + start for part, start in zip(parts, before)] + [before[-1:]])
    own = {name: np.concatenate([part[name] for part in parts]) for name in ("h3", "latitude_e7", "longitude_e7", "access_station", "access_seconds")}
    assert np.array_equal(own["h3"], np.fromfile(f"{tiles_folder}/tiles.bin", dtype=TILE)["h3"])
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
    write_container(f"{output}/footpaths.bin", "footpaths", {"footpath_offsets": paths["footpath_offsets"], "footpath_targets": paths["footpath_station"].astype("<i4"),
                    "footpath_seconds": paths["footpath_seconds"]}, True, station_count=read_container(stations)[0]["station_count"])
    json.dump(summary, open(f"{output}/tiles.json", "w"), indent=1)
    # tiles where neither anyone lives nor a stop is within a kilometre's walk
    lists = np.diff(offsets)
    nearest = np.full(len(lists), np.iinfo(np.int64).max)
    np.minimum.at(nearest, np.repeat(np.arange(len(lists)), lists), own["access_seconds"].astype(np.int64))
    speed = json.load(open(f"{plain}/summary.json"))["settings"]["walking_kilometres_per_hour"] / 3.6
    empty = population == 0
    print(json.dumps(summary["groups"], indent=1))
    print(f"tiles {len(lists):,}; without any stop in the list {int((lists == 0).sum()):,}; without residents {int(empty.sum()):,}; "
          f"without residents and no stop within 1 km on foot {int((empty & (nearest > 1000 / speed)).sum()):,}, within 5 km {int((empty & (nearest > 5000 / speed)).sum()):,}")
else:
    sys.exit(__doc__)
