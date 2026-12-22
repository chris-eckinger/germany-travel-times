"""Keeps the tiles of a country without any timetable: for Great Britain, whose timetable is not cleared.

  python3 -I countries/british-isles/tiles_without_walks.py pack   <tiles folder> <output folder>
  python3 -I countries/british-isles/tiles_without_walks.py unpack <that folder> <tiles folder>

"pack" takes the result of leave_out_water.py, run without any stations file, and writes the H3 numbers and residents of the coarse
tiles, counts.json and water-tiles.json. "unpack" writes tiles.bin and population.bin again, the fine tiles with them, exactly as they were.
"""
import json
import os
import shutil
import sys

import h3
import numpy as np

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "prep"))
from container import read_container, write_container

RECORD = np.dtype([("h3", "<u8"), ("latitude", "<f8"), ("longitude", "<f8")])
mode, source, output = sys.argv[1:4]
os.makedirs(output, exist_ok=True)
counts = json.load(open(f"{source}/counts.json"))


def with_fine(cells, residents):
    """The same steps as in walking/make_country_tiles.py."""
    fine = []
    for cell, people in zip(cells.tolist(), residents.tolist()):
        if people >= counts["least_residents"]:
            text = h3.int_to_str(cell)
            middle = h3.cell_to_center_child(text, 9)
            children = [middle] + [child for child in h3.cell_to_children(text, 9) if child != middle]
            fine += [(int(child, 16), people // 7 + (place < people % 7)) for place, child in enumerate(children)]
    fine.sort()
    every = np.concatenate([cells, np.array([cell for cell, _ in fine], dtype=np.uint64)])
    records = np.zeros(len(every), dtype=RECORD)
    for index, cell in enumerate(every.tolist()):
        records[index] = (cell, *h3.cell_to_latlng(h3.int_to_str(cell)))
    return records, np.concatenate([residents, np.array([people for _, people in fine], dtype=residents.dtype)]).astype("<u4")


if mode == "pack":
    tiles, population = np.fromfile(f"{source}/tiles.bin", dtype=RECORD), np.fromfile(f"{source}/population.bin", dtype="<u4")
    cells, residents = tiles["h3"][:counts["coarse"]], population[:counts["coarse"]]
    again, people = with_fine(cells, residents)
    assert again.tobytes() == tiles.tobytes() and people.tobytes() == population.tobytes(), "would not come back the same"
    size = write_container(f"{output}/coarse-tiles.bin", "coarse-tiles", {"h3_low": (cells & np.uint64(0xFFFFFFFF)).astype("<u4"), "h3_high": (cells >> np.uint64(32)).astype("<u4"), "population": residents}, True)
    print(f"{len(cells):,} coarse tiles, {len(tiles) - len(cells):,} fine ones follow from them, {size:,} bytes; {int((residents == 0).sum()):,} without residents")
else:
    streams = read_container(f"{source}/coarse-tiles.bin")[1]
    tiles, population = with_fine(streams["h3_low"].astype(np.uint64) | streams["h3_high"].astype(np.uint64) << np.uint64(32), streams["population"])
    tiles.tofile(f"{output}/tiles.bin")
    population.tofile(f"{output}/population.bin")
for name in ("counts.json", "water-tiles.json"):
    shutil.copyfile(f"{source}/{name}", f"{output}/{name}")
