"""Stations and trips per county, to see at a glance whether a region is missing.

  python3 -I countries/sweden/count_by_county.py <Kontur boundaries .gpkg> <built folder>

A trip counts in every county it calls in. Counties: Kontur Boundaries (ODbL, from OpenStreetMap), used for this check only.
"""
import os
import sqlite3
import struct
import sys

import numpy as np
import shapely

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "prep"))
from container import read_container

boundaries, built = sys.argv[1:3]
counties = []
for blob, name, english, people in sqlite3.connect(f"file:{boundaries}?mode=ro", uri=True).execute("SELECT geom, name, name_en, population FROM boundaries WHERE admin_level = 4"):
    envelope = {0: 0, 1: 32, 2: 48, 3: 48, 4: 64}[blob[3] >> 1 & 7]
    shape, reference = shapely.from_wkb(blob[8 + envelope:]), struct.unpack("<i" if blob[3] & 1 else ">i", blob[4:8])[0]
    if reference == 3857:
        shape = shapely.transform(shape, lambda xy: np.column_stack([np.degrees(xy[:, 0] / 6378137), np.degrees(2 * np.arctan(np.exp(xy[:, 1] / 6378137)) - np.pi / 2)]))
    counties.append((name, people, shape))
streams = read_container(f"{built}/stations.bin")[1]
points = shapely.points(streams["longitude_e7"] / 1e7, streams["latitude_e7"] / 1e7)
county = np.full(len(points), len(counties))
number, point = shapely.STRtree(points).query([entry[2] for entry in counties], predicate="contains")
county[point] = number
rows = [[int((county == index).sum()), int((streams["train_station"][county == index] > 0).sum())] for index in range(len(counties) + 1)]
for kind in ("weekday", "friday", "saturday", "sunday"):
    hops = np.fromfile(f"{built}/hops-{kind}.bin", dtype="<i4", offset=32).reshape(-1, 6)
    pairs = np.unique(np.r_[hops[:, 4], hops[:, 4]].astype(np.int64) * 100 + np.r_[county[hops[:, 0]], county[hops[:, 1]]])
    for index, trips in enumerate(np.bincount(pairs % 100, minlength=len(counties) + 1)):
        rows[index].append(int(trips))
print("| County | Residents | Stations | Train stations | Mon–Thu | Fri | Sat | Sun | Mon–Thu trips per 1,000 |\n|---|---|---|---|---|---|---|---|---|")
for index in sorted(range(len(counties) + 1), key=lambda index: -rows[index][2]):
    name, people = counties[index][:2] if index < len(counties) else ("(abroad, or beside the outline)", None)
    print(f"| {name} | {int(people or 0):,} | " + " | ".join(f"{value:,}" for value in rows[index]) + f" | {rows[index][2] / people * 1000 if people else 0:.0f} |")
