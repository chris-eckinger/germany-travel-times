"""Residents of Switzerland and Liechtenstein per H3 tile, in the format of Kontur's file, with real numbers for the fine tiles.

  python3 -I walking/swiss_residents.py <statistik-bevoelkerung_haushalte_..._ha_2056.csv> <kontur_population_LI.gpkg> <output .gpkg>

The Federal Statistical Office counts residents per 100 m square, named by its south-west corner in the Swiss grid (LV95). Each square
is put into the fine tile (H3 resolution 9) around its middle; a coarse tile gets the sum of its seven fine ones. One to three residents
are published as 3. Liechtenstein comes from Kontur, which knows only coarse tiles: shared out evenly.
Written: a table population(h3, population) with rows of both sizes; make_country_tiles.py takes the fine numbers from it where they are.
"""
import collections
import csv
import os
import sqlite3
import sys

import h3

squares_path, liechtenstein_path, output = sys.argv[1:4]


def degrees(east, north):
    """LV95 metres to WGS84 degrees: swisstopo's approximation, good to about a metre."""
    y, x = (east - 2_600_000) / 1e6, (north - 1_200_000) / 1e6
    longitude = 2.6779094 + 4.728982 * y + 0.791484 * y * x + 0.1306 * y * x * x - 0.0436 * y ** 3
    latitude = 16.9023892 + 3.238272 * x - 0.270978 * y * y - 0.002528 * x * x - 0.0447 * y * y * x - 0.0140 * x ** 3
    return latitude * 100 / 36, longitude * 100 / 36


fine, squares = collections.Counter(), 0
with open(squares_path, encoding="utf-8-sig", newline="") as handle:
    reader = csv.DictReader(handle, delimiter=";")
    columns = {name.lower(): name for name in reader.fieldnames}
    east, north, people = columns["e_koord"], columns["n_koord"], columns["bbtot"]
    for row in reader:
        if row[people] and float(row[people]) > 0:
            fine[h3.latlng_to_cell(*degrees(float(row[east]) + 50, float(row[north]) + 50), 9)] += float(row[people])
            squares += 1
swiss = sum(fine.values())
for cell, count in sqlite3.connect(f"file:{liechtenstein_path}?mode=ro", uri=True).execute("SELECT h3, population FROM population"):
    middle, count = h3.cell_to_center_child(cell, 9), round(count)
    children = [middle] + [child for child in h3.cell_to_children(cell, 9) if child != middle]
    for place, child in enumerate(children):
        fine[child] += count // 7 + (place < count % 7)
coarse = collections.Counter()
for cell, count in fine.items():
    coarse[h3.cell_to_parent(cell, 8)] += count
if os.path.exists(output):
    os.remove(output)
base = sqlite3.connect(output)
base.execute("CREATE TABLE population (h3 TEXT, population REAL)")
base.executemany("INSERT INTO population VALUES (?, ?)", [*coarse.items(), *((cell, count) for cell, count in fine.items() if count)])
base.commit()
print(f"{squares:,} squares with {swiss:,.0f} residents, Liechtenstein {sum(fine.values()) - swiss:,.0f}; {len(coarse):,} coarse and {len(fine):,} fine tiles")
