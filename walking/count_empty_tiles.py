"""How many tiles of a country have neither residents nor a stop, and what coarser tiles there would save. Decides nothing.

  python3 -I walking/count_empty_tiles.py <tiles folder> <stations.raw.bin> [<folder with coarse-NNN.bin>]

Counted for whole parents only: a tile of resolution 7 (6) stands for its up to 7 (49) coarse tiles where all of them are empty.
"""
import glob
import json
import os
import sys

import h3
import numpy as np

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "prep"))
from container import read_container

tiles_folder, stations = sys.argv[1:3]
counts = json.load(open(f"{tiles_folder}/counts.json"))
cells = np.fromfile(f"{tiles_folder}/tiles.bin", dtype=[("h3", "<u8"), ("latitude", "<f8"), ("longitude", "<f8")])["h3"]
people = np.fromfile(f"{tiles_folder}/population.bin", dtype="<u4")
coarse, people = cells[:counts["coarse"]], people[:counts["coarse"]]
streams = read_container(stations)[1]
with_stop = {int(h3.latlng_to_cell(latitude / 1e7, longitude / 1e7, 8), 16) for latitude, longitude in zip(streams["latitude_e7"].tolist(), streams["longitude_e7"].tolist())}
empty = (people == 0) & ~np.isin(coarse, np.array(sorted(with_stop), dtype=np.uint64))
split = int((people >= counts["least_residents"]).sum())
shown = len(coarse) - split + counts["fine"]
print(f"coarse tiles {len(coarse):,}, of them empty {int(empty.sum()):,} ({empty.mean():.0%}); fine tiles {counts['fine']:,}; tiles of the mixed set {shown:,}; residents {counts['residents']:,}")


def parent(values, resolution):
    """The H3 index one or more steps up: its resolution bits lowered, the digits below set to 7."""
    values = values & ~np.uint64(0xF << 52) | np.uint64(resolution << 52)
    return values | np.uint64((1 << 3 * (15 - resolution)) - 1)


left = empty.copy()
for resolution in (6, 7):
    parents = parent(coarse, resolution)
    assert int(parents[0]) == int(h3.cell_to_parent(h3.int_to_str(int(coarse[0])), resolution), 16)
    names, place = np.unique(parents, return_inverse=True)
    whole = np.bincount(place, weights=~empty) == 0
    alone = int(whole.sum())
    inside = int(whole[place].sum())
    print(f"resolution {resolution} where all tiles are empty: {alone:,} tiles for {inside:,}; the mixed set falls to {shown - inside + alone:,} ({(inside - alone) / shown:.0%} fewer), the coarse set to {len(coarse) - inside + alone:,} ({(inside - alone) / len(coarse):.0%} fewer)")
if len(sys.argv) > 3:
    print(f"files of the coarse tiles today: {sum(os.path.getsize(path) for path in glob.glob(sys.argv[3] + '/coarse-*.bin')) / 1e6:.1f} MB")
