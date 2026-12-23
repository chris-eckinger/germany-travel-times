"""Packs the two census grids into one small file, which replace_residents.py reads. Run once per census, not per country.

  python3 -I residents/make_squares.py <ESTAT_Census_2021_V3.parquet> <uk_residential_population_2021.tif> residents/census-squares.bin

Kept: every square of 1 km with residents, of all countries in the Eurostat grid except Germany (it has squares of 100 m), and of the United Kingdom.
Cyprus also keeps its empty squares: they tell where the census counted, as it left out the north. Sources and licences: residents/README.md.
Needs duckdb and pillow besides numpy.
"""
import os
import sys

import duckdb
import numpy as np
from PIL import Image

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "prep"))
from container import write_container

census, british, output = sys.argv[1:4]
rows = duckdb.connect().execute("select GRD_ID, CNTR_ID, T from read_parquet(?) where GRD_ID like 'CRS%' and CNTR_ID <> 'DE' and (T > 0 or (T = 0 and CNTR_ID = 'CY'))", [census]).fetchnumpy()
corner = np.array([value.rsplit("N", 1)[1].split("E") for value in rows["GRD_ID"].astype(str).tolist()], dtype=np.int64)
assert (corner % 1000 == 0).all()
north, east = corner.T // 1000
order = np.lexsort((east, north))
codes, code = np.unique(rows["CNTR_ID"].astype(str), return_inverse=True)
people = rows["T"].astype(np.int64)
assert len(codes) < 256 and (people == rows["T"]).all()
image = Image.open(british)
(size, _, _), (_, _, _, left, top, _) = image.tag_v2[33550], image.tag_v2[33922]
assert size == 1000 and left % 1000 == 0 and top % 1000 == 0
grid = np.array(image)
assert grid.dtype == np.float32
line, column = np.nonzero(np.where(np.isfinite(grid), grid, 0) > 0)
step = lambda values: np.diff(np.r_[0, values]).astype("<i4")
size = write_container(output, "census squares", {
    "codes": np.frombuffer(" ".join(codes).encode(), dtype=np.uint8), "code": code[order].astype("u1"), "north_km": step(north[order]), "east_km": step(east[order]), "people": people[order].astype("<u4"),
    "uk_north_km": step(int(top) // 1000 - line - 1), "uk_east_km": step(int(left) // 1000 + column), "uk_people": grid[line, column]}, True)
print(f"{len(people):,} squares of Eurostat with {people.sum():,} residents, {len(line):,} of the United Kingdom with {grid[line, column].astype(float).sum():,.0f}; {size / 1e6:.1f} MB")
