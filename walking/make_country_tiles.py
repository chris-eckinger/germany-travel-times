"""The tiles of a neighbouring country in both sizes, with their residents.

  python3 -I walking/make_country_tiles.py <coarse tiles.bin> <coarse tiles.bin of the countries before it, comma-separated> <Kontur population .gpkg> <least residents> <output folder> [<outline.geojson>]

<coarse tiles.bin> comes from make_tiles.py. Tiles a country before it already has are left out (rivers shared by both).
Residents: Kontur Population counts them per H3 cell of resolution 8, which is exactly our coarse tile. A coarse tile with
at least <least residents> is also written as its seven fine children; Kontur knows nothing finer, so its residents are
shared out evenly (whole numbers, the middle child first), unless the file also has rows for the fine tiles (resolution 9).
With <outline.geojson> (the whole outline, sea included) a tile with its centre in the sea counts too when it has residents:
along fjords and on small islands many people live in such tiles.
Written: tiles.bin (all coarse tiles, then all fine ones, each sorted by H3 id; the format of make_tiles.py) and
population.bin (u32 per tile, in the same order), counts.json.
"""
import json
import os
import sqlite3
import sys

import h3
import numpy as np
import shapely

RECORD = np.dtype([("h3", "<u8"), ("latitude", "<f8"), ("longitude", "<f8")])
coarse_path, first_path, kontur_path, least, output_folder = sys.argv[1:6]
os.makedirs(output_folder, exist_ok=True)
outline_path = sys.argv[6] if len(sys.argv) > 6 else None
coarse, taken = np.fromfile(coarse_path, dtype=RECORD), np.concatenate([np.fromfile(path, dtype=RECORD)["h3"] for path in first_path.split(",")])
kontur = {int(cell, 16): float(people) for cell, people in sqlite3.connect(f"file:{kontur_path}?mode=ro", uri=True).execute("SELECT h3, population FROM population")}
on_the_shore = 0
if outline_path:
    outline = shapely.from_geojson(json.dumps(json.load(open(outline_path))["geometry"]))
    shapely.prepare(outline)
    known = set(coarse["h3"].tolist())
    more = [(cell, *h3.cell_to_latlng(h3.int_to_str(cell))) for cell, people in kontur.items() if round(people) > 0 and cell not in known and cell >> 52 & 15 == 8]
    more = [row for row in more if shapely.contains_xy(outline, row[2], row[1])]
    on_the_shore = len(more)
    coarse = np.sort(np.concatenate([coarse, np.array(more, dtype=RECORD)]), order="h3")
shared = np.isin(coarse["h3"], taken)
coarse = coarse[~shared]
residents = np.array([round(kontur.get(int(cell), 0)) for cell in coarse["h3"]], dtype=np.int64)
own = set(coarse["h3"].tolist())
outside = sum(people for cell, people in kontur.items() if cell not in own and cell >> 52 & 15 == 8)
fine = []
for cell, people in zip(coarse["h3"].tolist(), residents.tolist()):
    if people >= int(least):
        middle = h3.cell_to_center_child(h3.int_to_str(cell), 9)
        parts = [people // 7 + (place < people % 7) for place in range(7)]
        children = [middle] + [child for child in h3.cell_to_children(h3.int_to_str(cell), 9) if child != middle]
        if any(int(child, 16) in kontur for child in children):      # the file knows the fine tiles too (swiss_residents.py)
            parts = [round(kontur.get(int(child, 16), 0)) for child in children]
        fine += [(int(child, 16), part) for child, part in zip(children, parts)]
fine.sort()
records = np.zeros(len(coarse) + len(fine), dtype=RECORD)
records[:len(coarse)] = coarse
for index, (cell, _) in enumerate(fine, len(coarse)):
    records[index] = (cell, *h3.cell_to_latlng(h3.int_to_str(cell)))
records.tofile(f"{output_folder}/tiles.bin")
np.concatenate([residents, [people for _, people in fine]]).astype("<u4").tofile(f"{output_folder}/population.bin")
json.dump({"coarse": len(coarse), "fine": len(fine), "least_residents": int(least), "shared_with_first": int(shared.sum()), "centre_in_the_sea": on_the_shore,
           "residents": int(residents.sum()), "residents_outside_the_tiles": round(outside)}, open(f"{output_folder}/counts.json", "w"), indent=1)
print(open(f"{output_folder}/counts.json").read())
