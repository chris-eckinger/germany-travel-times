"""Splits the United Kingdom's land and tiles into Great Britain and Northern Ireland, and joins the latter with Ireland.

  python3 -I countries/british-isles/split_land.py <uk land.geojson> <uk tiles.bin> <ireland land.geojson> <ireland tiles.bin> <gb work folder> <ireland work folder> <kontur GB.gpkg> <kontur IE.gpkg> <uk whole.geojson> <ireland whole.geojson>

Both inputs of land and tiles come from walking/make_tiles.py. The whole outlines have the sea in them. Written into each work folder: land.geojson, whole.geojson, tiles_coarse.bin; into
Ireland's also residents.gpkg: the residents of both Kontur files in one (a tile on the border is in both; its residents are added up).
"""
import json
import os
import sqlite3
import sys

import numpy as np
import shapely
import shapely.geometry

RECORD = np.dtype([("h3", "<u8"), ("latitude", "<f8"), ("longitude", "<f8")])
uk_land, uk_tiles, ie_land, ie_tiles, gb_folder, ie_folder, kontur_gb, kontur_ie, uk_whole, ie_whole = sys.argv[1:11]
read = lambda path: shapely.geometry.shape(json.load(open(path))["geometry"])
pieces = list(read(uk_land).geoms)


def in_northern_ireland(piece):
    """West of 5.42 W and between 53.9 and 55.32 N lies only Northern Ireland, but for the islands off the Mull of Kintyre. (Farther south: Scilly.)"""
    middle = piece.representative_point()
    return middle.x < -5.42 and 53.9 < middle.y < 55.32 and not (middle.x > -5.8 and middle.y > 55.2) and piece.bounds[3] < 55.4


north = [piece for piece in pieces if in_northern_ireland(piece)]
britain = shapely.MultiPolygon([piece for piece in pieces if not in_northern_ireland(piece)])
north = shapely.union_all(north)
island = shapely.union_all([north, read(ie_land)])
tiles = np.fromfile(uk_tiles, dtype=RECORD)
shapely.prepare(north)
is_north = shapely.contains_xy(north, tiles["longitude"], tiles["latitude"])
ireland = np.fromfile(ie_tiles, dtype=RECORD)
joined = np.concatenate([ireland, tiles[is_north & ~np.isin(tiles["h3"], ireland["h3"])]])
joined = joined[np.argsort(joined["h3"])]
for folder, area, chosen in ((gb_folder, britain, tiles[~is_north]), (ie_folder, island, joined)):
    json.dump({"type": "Feature", "properties": {"source": "OpenStreetMap", "licence": "ODbL, © OpenStreetMap contributors"}, "geometry": shapely.geometry.mapping(area)}, open(f"{folder}/land.geojson", "w"))
    chosen.tofile(f"{folder}/tiles_coarse.bin")
    print(folder, f"{len(chosen):,} tiles, bounds", [round(value, 3) for value in area.bounds])
# the waters: Northern Ireland's lie in this area, the corner off the Mull of Kintyre is Scotland's
waters = shapely.Polygon([(-9, 53.9), (-5.3, 53.9), (-5.3, 55.05), (-5.8, 55.2), (-5.95, 55.4), (-9, 55.4)])
whole = shapely.make_valid(read(uk_whole))
for folder, area in ((gb_folder, shapely.difference(whole, waters)), (ie_folder, shapely.union_all([shapely.intersection(whole, waters), shapely.make_valid(read(ie_whole))]))):
    json.dump({"type": "Feature", "properties": {}, "geometry": shapely.geometry.mapping(area)}, open(f"{folder}/whole.geojson", "w"))
print(f"Northern Ireland: {int(is_north.sum()):,} tiles")
residents = {}
for path in (kontur_gb, kontur_ie):
    for cell, people in sqlite3.connect(f"file:{path}?mode=ro", uri=True).execute("SELECT h3, population FROM population"):
        residents[cell] = residents.get(cell, 0) + people
path = f"{ie_folder}/residents.gpkg"
if os.path.exists(path):
    os.remove(path)
with sqlite3.connect(path) as database:
    database.execute("CREATE TABLE population (h3 TEXT, population REAL)")
    database.executemany("INSERT INTO population VALUES (?, ?)", residents.items())
