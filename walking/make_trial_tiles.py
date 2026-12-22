"""ON TRIAL: the tile files for the trial with finer tiles (resolution 9), in two groups, for the website.

  python3 -I walking/make_trial_tiles.py <plain folder of the fine tables> <plain folder of today's tables>
      <today's tile-population.bin> <census zip> <stations file from prep> <output folder> [<least residents>]

The fine tables hold the seven resolution-9 children of every tile of today (walking/README.md says how they are built).
Group "split": the children of today's tiles with at least <least residents> residents (20 where none is given).
Group "rest": the children of all other tiles. The page puts its tile sets together from these and today's files:
  mixed    = today's tiles without those that are split + group "split"
  all fine = group "split" + group "rest"
so nothing is stored twice. Each part holds the streams the page reads (h3_low, h3_high, latitude_e7, longitude_e7,
access_offsets, access_stations, access_seconds) and the residents per tile (population), sorted by H3 id.
Written: <output folder>/split-NNN.bin, rest-NNN.bin (deflated containers, prep/README.md) and summary.json.
"""
import glob
import hashlib
import io
import json
import os
import sys
import zipfile

import h3
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.join(HERE, "..", "prep"))
sys.path.insert(0, os.path.join(HERE, ".."))
from container import read_container, write_container
from read_tables import read_tiles_part
from package_site import CENSUS_TABLE, census_to_latitude_longitude

sys.stdout.reconfigure(line_buffering=True)
fine_folder, today_folder, population_file, census_zip, stations_file, output_folder = sys.argv[1:7]
least_residents = int(sys.argv[7]) if len(sys.argv) > 7 else 20
TILES_PER_PART = 400000


def read_all(folder):
    parts = [read_tiles_part(path) for path in sorted(glob.glob(f"{folder}/tiles-*.bin"))]
    entries_before = np.cumsum([0] + [len(part["access_station"]) for part in parts])
    offsets = np.concatenate([part["access_offsets"][:-1].astype(np.int64) + before for part, before in zip(parts, entries_before)] + [entries_before[-1:]])
    return {"h3": np.concatenate([part["h3"] for part in parts]), "latitude_e7": np.concatenate([part["latitude_e7"] for part in parts]),
            "longitude_e7": np.concatenate([part["longitude_e7"] for part in parts]), "offsets": offsets,
            "stations": np.concatenate([part["access_station"] for part in parts]), "seconds": np.concatenate([part["access_seconds"] for part in parts])}


fine, today = read_all(fine_folder), read_all(today_folder)
today_population = read_container(population_file)[1]["population"]
assert len(today_population) == len(today["h3"]) and len(fine["h3"]) == 7 * len(today["h3"])
assert np.all(np.diff(fine["h3"].astype(np.int64)) > 0), "the fine tiles are not sorted by H3 id"
# The resolution-8 parent of a resolution-9 cell: resolution 8 in bits 52-55, the digit of resolution 9 (bits 18-20) set to 7.
parents = (fine["h3"] & ~np.uint64(0xF << 52)) | np.uint64(8 << 52) | np.uint64(7 << 18)
parent_index = np.searchsorted(today["h3"], parents)
assert np.all(today["h3"][parent_index] == parents), "a fine tile has no tile of today as its parent"
is_split = today_population[parent_index] >= least_residents

# Residents per fine tile, from the census grid of 100 m.
with zipfile.ZipFile(census_zip) as archive, archive.open(CENSUS_TABLE) as handle:
    handle.readline()
    rows = np.loadtxt(io.TextIOWrapper(handle, encoding="utf-8"), delimiter=";", usecols=(1, 2, 3), dtype=np.float64)
latitude, longitude = census_to_latitude_longitude(rows[:, 0], rows[:, 1])
index_of = {int(identifier): index for index, identifier in enumerate(fine["h3"].tolist())}
population = np.zeros(len(fine["h3"]))
outside = 0.0
for cell_latitude, cell_longitude, people in zip(latitude.tolist(), longitude.tolist(), rows[:, 2].tolist()):
    index = index_of.get(h3.str_to_int(h3.latlng_to_cell(cell_latitude, cell_longitude, 9)))
    if index is None:
        outside += people
    else:
        population[index] += people
population = population.astype(np.uint32)

os.makedirs(output_folder, exist_ok=True)
for old in glob.glob(f"{output_folder}/*.bin"):
    os.remove(old)
summary = {"resolution": 9, "split_rule": f"tiles of today with at least {least_residents} residents", "least_residents": least_residents,
           "stations_identifier": hashlib.sha256(open(stations_file, "rb").read()).hexdigest(),
           "residents_in_fine_tiles": int(population.sum()), "residents_outside_all_fine_tiles": int(outside), "groups": {}}
for name, chosen in (("split", is_split), ("rest", ~is_split)):
    numbers = np.flatnonzero(chosen)
    group = {"tiles": int(len(numbers)), "access_entries": 0, "parts": []}
    for first in range(0, len(numbers), TILES_PER_PART):
        part = numbers[first:first + TILES_PER_PART]
        lengths = fine["offsets"][part + 1] - fine["offsets"][part]
        entries = np.concatenate([np.arange(start, start + length) for start, length in zip(fine["offsets"][part].tolist(), lengths.tolist())]) if len(part) else np.zeros(0, dtype=np.int64)
        file = f"{name}-{len(group['parts']):03d}.bin"
        size = write_container(f"{output_folder}/{file}", "tiles", {
            "h3_low": (fine["h3"][part] & np.uint64(0xFFFFFFFF)).astype("<u4"), "h3_high": (fine["h3"][part] >> np.uint64(32)).astype("<u4"),
            "latitude_e7": fine["latitude_e7"][part], "longitude_e7": fine["longitude_e7"][part],
            "access_offsets": np.concatenate([[0], np.cumsum(lengths)]).astype("<u4"),
            "access_stations": fine["stations"][entries].astype("<i4"), "access_seconds": fine["seconds"][entries],
            "population": population[part]}, True)
        group["parts"].append({"file": file, "tiles": int(len(part)), "access_entries": int(lengths.sum()), "bytes": size})
        group["access_entries"] += int(lengths.sum())
    group["bytes"] = sum(part["bytes"] for part in group["parts"])
    summary["groups"][name] = group
    print(f"{name}: {group['tiles']:,} tiles, {group['access_entries']:,} access entries, {len(group['parts'])} files, {group['bytes'] / 1e6:.1f} MB")
json.dump(summary, open(f"{output_folder}/summary.json", "w"), indent=1)
