"""The land of metropolitan France (Corsica included) and its coarse tiles.

  python3 -I walking/france_outline.py <graph folder> <relation id> <tiles.bin> <land.geojson>

make_tiles.py needs a closed outline. The French extract cuts the boundary off at sea and overseas, so here the land border and
the coastline together are cut into faces, and the land among them is kept: the mainland, Corsica and every island whose
coastline has the land on its left. Left out by position: Monaco, Llívia, the Channel Islands and the islands of Spain and Italy.
"""
import json
import sys

import h3
import numpy as np
import shapely
from shapely.ops import polygonize, unary_union

RECORD = np.dtype([("h3", "<u8"), ("latitude", "<f8"), ("longitude", "<f8")])
graph_folder, relation, tiles_path, land_path = sys.argv[1:5]
read = lambda name: [shapely.LineString(way["points"]) for way in json.load(open(f"{graph_folder}/{name}.json")) if len(way["points"]) >= 2]
border, coast = read(f"outline_relation_{relation}"), read("coastline")
faces = list(polygonize(unary_union(border + coast)))
# land or sea: the coastline is drawn with the land on its left
votes = np.zeros((2, len(faces)))
points = [np.asarray(line.coords) for line in coast]
middle = np.concatenate([line[1:] + line[:-1] for line in points]) / 2
way = np.concatenate([line[1:] - line[:-1] for line in points])
length = np.hypot(*way.T)
middle, way, length = middle[length > 0], way[length > 0], length[length > 0]
left = np.column_stack([-way[:, 1], way[:, 0]]) / length[:, None] * 2e-5
shapely.prepare(faces)
for side, sign in enumerate((1, -1)):
    point = middle + sign * left
    order = np.argsort(point[:, 0])
    x, y, weight = point[order, 0], point[order, 1], length[order]
    for number, face in enumerate(faces):
        west, south, east, north = face.bounds
        part = slice(np.searchsorted(x, west), np.searchsorted(x, east))
        near = np.flatnonzero((y[part] >= south) & (y[part] <= north))
        votes[side][number] = weight[part][near][shapely.contains_xy(face, x[part][near], y[part][near])].sum()


def foreign(face):
    x, y = face.representative_point().coords[0]
    return (shapely.contains_xy(face, 1.98, 42.464) and face.area < 0.01) or (shapely.contains_xy(face, 7.4246, 43.7384) and face.area < 0.01) or \
        (x < -1.96 and y > 48.93 and x > -3) or (x < 5 and y < 42.43 and face.area < 1) or (x > 7.53 and y > 43.3 and face.area < 1) or y < 41.33 or (x > 9.6 and y < 43.3)


kept = [face for number, face in enumerate(faces) if votes[0][number] > votes[1][number] and not foreign(face)]
land = unary_union(kept)
json.dump({"type": "Feature", "properties": {"source": "OpenStreetMap", "licence": "ODbL, © OpenStreetMap contributors"}, "geometry": shapely.geometry.mapping(land)}, open(land_path, "w"))
shapely.prepare(land)
cells = set()
for south in range(41, 52):
    for west in range(-6, 10):
        cells.update(h3.polygon_to_cells(h3.LatLngPoly([(south, west), (south, west + 1), (south + 1, west + 1), (south + 1, west)]), 8))
cells = np.array(sorted(cells))
centres = np.array([h3.cell_to_latlng(cell) for cell in cells])
inside = shapely.contains_xy(land, centres[:, 1], centres[:, 0])
records = np.zeros(int(inside.sum()), dtype=RECORD)
records["h3"] = [int(cell, 16) for cell in cells[inside]]
records["latitude"], records["longitude"] = centres[inside].T
records.tofile(tiles_path)
print(f"{len(faces):,} faces, {len(kept):,} of them French land; {len(records):,} tiles")
