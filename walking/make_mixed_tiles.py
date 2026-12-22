"""The mixed tile set for the native tools: today's tiles, of which those with at least <least residents> residents are
replaced by their seven finer children (resolution 9), in the order of the hexagon tree (a tile's children stand where
the tile would), which is the order the page gives its tiles (web/tiles.js).

  python3 -I walking/make_mixed_tiles.py <plain folder of the fine tables> <plain folder of today's tables>
      <today's tile-population.bin> <output folder> [<least residents>]

Written: <output folder>/tiles-NNN.raw.bin (containers, not compressed, as engine/list_results reads them; streams h3_low,
h3_high, latitude_e7, longitude_e7, access_offsets, access_stations, access_seconds) and summary.json with their SHA-256.
Also says how the middle child of a tile compares with the tile itself (same point, so the same walks to the stations).
"""
import glob
import hashlib
import json
import os
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.join(HERE, "..", "prep"))
from container import read_container, write_container
from read_tables import read_tiles_part

fine_folder, today_folder, population_file, output_folder = sys.argv[1:5]
least_residents = int(sys.argv[5]) if len(sys.argv) > 5 else 20
TILES_PER_PART = 600000


def read_all(folder):
    parts = [read_tiles_part(path) for path in sorted(glob.glob(f"{folder}/tiles-*.bin"))]
    entries_before = np.cumsum([0] + [len(part["access_station"]) for part in parts])
    offsets = np.concatenate([part["access_offsets"][:-1].astype(np.int64) + before for part, before in zip(parts, entries_before)] + [entries_before[-1:]])
    return {"h3": np.concatenate([part["h3"] for part in parts]), "latitude_e7": np.concatenate([part["latitude_e7"] for part in parts]),
            "longitude_e7": np.concatenate([part["longitude_e7"] for part in parts]), "offsets": offsets,
            "stations": np.concatenate([part["access_station"] for part in parts]), "seconds": np.concatenate([part["access_seconds"] for part in parts])}


fine, today = read_all(fine_folder), read_all(today_folder)
population = read_container(population_file)[1]["population"]
parents = (fine["h3"] & ~np.uint64(0xF << 52)) | np.uint64(8 << 52) | np.uint64(7 << 18)
parent_index = np.searchsorted(today["h3"], parents)
assert np.all(today["h3"][parent_index] == parents)
fine_chosen, today_chosen = np.flatnonzero(population[parent_index] >= least_residents), np.flatnonzero(population < least_residents)

# The middle child (digit 0 at resolution 9) against its parent.
middle = np.flatnonzero(((fine["h3"] >> np.uint64(18)) & np.uint64(7)) == 0)
assert len(middle) == len(today["h3"]) and np.all(parent_index[middle] == np.arange(len(today["h3"])))
same_point = np.sum((fine["latitude_e7"][middle] == today["latitude_e7"]) & (fine["longitude_e7"][middle] == today["longitude_e7"]))
same_walks = 0
for child, parent in zip(middle.tolist(), range(len(today["h3"]))):
    a, b = slice(fine["offsets"][child], fine["offsets"][child + 1]), slice(today["offsets"][parent], today["offsets"][parent + 1])
    if a.stop - a.start == b.stop - b.start and np.array_equal(fine["stations"][a], today["stations"][b]) and np.array_equal(fine["seconds"][a], today["seconds"][b]):
        same_walks += 1
print(f"middle children: {same_point:,} of {len(middle):,} at exactly the parent's point, {same_walks:,} with exactly the parent's walks to stations")

# Both kinds in the order of the hexagon tree: the id without its resolution, cut after the digit of resolution 9.
position = lambda identifiers: (identifiers & np.uint64((1 << 52) - 1)) >> np.uint64(18)
sources = [(fine, fine_chosen), (today, today_chosen)]
keys = np.concatenate([position(source["h3"][chosen]) for source, chosen in sources])
order = np.argsort(keys, kind="stable")
assert np.all(np.diff(keys[order].astype(np.int64)) > 0)
merged = {name: np.concatenate([source[name][chosen] for source, chosen in sources])[order] for name in ("h3", "latitude_e7", "longitude_e7")}
starts = np.concatenate([source["offsets"][chosen] + (0 if number == 0 else len(fine["stations"])) for number, (source, chosen) in enumerate(sources)])[order]
lengths = np.concatenate([source["offsets"][chosen + 1] - source["offsets"][chosen] for source, chosen in sources])[order]
all_stations, all_seconds = np.concatenate([fine["stations"], today["stations"]]), np.concatenate([fine["seconds"], today["seconds"]])

os.makedirs(output_folder, exist_ok=True)
for old in glob.glob(f"{output_folder}/tiles-*.raw.bin"):
    os.remove(old)
summary = {"least_residents": least_residents, "tiles": int(len(order)), "access_entries": int(lengths.sum()), "split_tiles_of_today": int(len(fine_chosen) // 7),
           "middle_children_with_the_parents_walks": int(same_walks), "parts": []}
for first in range(0, len(order), TILES_PER_PART):
    part = slice(first, min(len(order), first + TILES_PER_PART))
    entries = np.repeat(starts[part] - np.concatenate([[0], np.cumsum(lengths[part])[:-1]]), lengths[part]) + np.arange(int(lengths[part].sum()))
    file = f"tiles-{len(summary['parts']):03d}.raw.bin"
    write_container(f"{output_folder}/{file}", "tiles", {
        "h3_low": (merged["h3"][part] & np.uint64(0xFFFFFFFF)).astype("<u4"), "h3_high": (merged["h3"][part] >> np.uint64(32)).astype("<u4"),
        "latitude_e7": merged["latitude_e7"][part], "longitude_e7": merged["longitude_e7"][part],
        "access_offsets": np.concatenate([[0], np.cumsum(lengths[part])]).astype("<u4"),
        "access_stations": all_stations[entries].astype("<i4"), "access_seconds": all_seconds[entries]}, False)
    summary["parts"].append({"file": file, "tiles": int(part.stop - part.start), "sha256": hashlib.sha256(open(f"{output_folder}/{file}", "rb").read()).hexdigest()})
json.dump(summary, open(f"{output_folder}/summary.json", "w"), indent=1)
print(f"{summary['tiles']:,} tiles ({summary['split_tiles_of_today']:,} tiles of today split), {summary['access_entries']:,} access entries, {len(summary['parts'])} files")
