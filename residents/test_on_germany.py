"""Tests the repair where the truth is known: Germany's census in squares of 100 m against Kontur, and against the repaired figures.

  python3 -I residents/test_on_germany.py <Zensus2022_Bevoelkerungszahl.zip> <Kontur population of Germany .gpkg> <ESTAT_Census_2021_V3.parquet>
"""
import io
import multiprocessing
import os
import sqlite3
import sys
import zipfile

import duckdb
import h3.api.basic_int as h3
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from repair_residents import german_function, neighbours, overlaps


def cells(places):
    return np.fromiter((h3.latlng_to_cell(*place, 8) for place in places), dtype=np.uint64)


if __name__ == "__main__":
    census_zip, kontur_path, grid_path = sys.argv[1:4]
    with zipfile.ZipFile(census_zip) as archive, archive.open("Zensus2022_Bevoelkerungszahl_100m-Gitter.csv") as handle:
        rows = np.loadtxt(io.TextIOWrapper(handle), delimiter=";", usecols=(1, 2, 3), skiprows=1)
    places = np.column_stack(german_function()(rows[:, 0], rows[:, 1]))
    kontur = sqlite3.connect(f"file:{kontur_path}?mode=ro", uri=True).execute("SELECT h3, population FROM population").fetchall()
    squares = duckdb.connect().execute("select GRD_ID, T from read_parquet(?) where CNTR_ID = 'DE' and T > 0 and GRD_ID like 'CRS%'", [grid_path]).fetchnumpy()
    corner = np.array([value.rsplit("N", 1)[1].split("E") for value in squares["GRD_ID"].astype(str).tolist()], dtype=float)
    with multiprocessing.Pool() as pool:
        lived = np.concatenate(pool.map(cells, np.array_split(places, 100)))
        square, cell, share = (np.concatenate(part) for part in zip(*pool.map(overlaps, [(False, start, corner[start:start + 5000, 1], corner[start:start + 5000, 0]) for start in range(0, len(corner), 5000)])))
        estimated = np.array([int(name, 16) for name, _ in kontur], dtype=np.uint64)
        tiles = np.unique(np.r_[lived, estimated, cell])
        near = np.concatenate(pool.map(neighbours, np.array_split(tiles, 100)))
    at = np.minimum(np.searchsorted(tiles, near), len(tiles) - 1)
    near = np.where(tiles[at] == near, at, len(tiles))
    truth = np.bincount(np.searchsorted(tiles, lived), rows[:, 2], len(tiles))
    now = np.zeros(len(tiles))
    now[np.searchsorted(tiles, estimated)] = [people for _, people in kontur]
    now *= truth.sum() / now.sum()
    place, inside = np.searchsorted(tiles, cell), np.zeros(len(tiles) + 1, bool)
    inside[place] = True
    inside = inside[near].all(1)      # without the border, whose squares are shared

    def share_out(weight):
        total = np.bincount(square, weight, len(corner))[square]
        weight = np.where(total > 0, weight, share)
        return np.bincount(place, weight / np.bincount(square, weight, len(corner))[square] * squares["T"][square], len(tiles))

    around = lambda values: np.r_[values, 0][near].sum(1)
    for name, values in (("Kontur, as on the page abroad", now), ("census, shared out by area", share_out(share)), ("census, shared out by Kontur (the repair)", share_out(share * now[place]))):
        wrong, wrong_around = np.abs(values - truth)[inside].sum() / 2, np.abs(around(values) - around(truth))[inside].sum() / 14
        hot = inside & (around(values) > 3 * around(truth)) & (around(values) - around(truth) > 1500)
        print(f"{name:44} in the wrong tile {wrong / truth[inside].sum():6.1%}   in the wrong neighbourhood {wrong_around / truth[inside].sum():6.1%}   too many where there are three times too many {(values - truth)[hot].sum():12,.0f}")
