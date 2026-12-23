"""France with its coastal waters, for pack_own_tables.py (<whole outline.geojson>).

  python3 -I walking/france_waters.py <graph folder> <relation id> <output.geojson>

The French extract cuts the boundary off at the coast, so the outline of france_outline.py holds no water and no walk would ever count
as a walk over the sea. This is a coarse shape of squares of 0.05 degrees: all within 0.3 degrees (22 to 33 km) of the coastline; a
tile is joined to a path at most 20 km away. Land in it does no harm, pack_own_tables.py knows the land. Squares at the land border
(and their neighbours) are left out: what lies outside France there may be the neighbour's land.
"""
import json
import sys

import numpy as np
import shapely

SQUARE, REACH = 0.05, 6
graph_folder, relation, output = sys.argv[1:4]
WEST, SOUTH, SHAPE = -6.5, 40.5, (240, 340)


def squares(points):
    grid = np.zeros(SHAPE, dtype=bool)
    grid[((points[:, 1] - SOUTH) / SQUARE).astype(int), ((points[:, 0] - WEST) / SQUARE).astype(int)] = True
    return grid


def grown(grid, steps):
    for _ in range(steps):
        wide = np.pad(grid, 1)
        grid = np.any([wide[1 + a:wide.shape[0] - 1 + a, 1 + b:wide.shape[1] - 1 + b] for a in (-1, 0, 1) for b in (-1, 0, 1)], axis=0)
    return grid


def corners(name):
    lines = [shapely.LineString(way["points"]) for way in json.load(open(f"{graph_folder}/{name}.json")) if len(way["points"]) >= 2]
    points = shapely.get_coordinates(shapely.segmentize(lines, SQUARE / 4))
    return points[(points[:, 0] > WEST) & (points[:, 0] < WEST + SHAPE[1] * SQUARE) & (points[:, 1] > SOUTH) & (points[:, 1] < SOUTH + SHAPE[0] * SQUARE)]


coast, border = corners("coastline"), corners(f"outline_relation_{relation}")
known = {tuple(point) for point in np.round(coast, 7).tolist()}
border = np.array([point for point in np.round(border, 7).tolist() if tuple(point) not in known and point[1] > 42])      # in places the boundary runs along the coast; south of Corsica it runs through the sea
waters = grown(squares(coast), REACH) & ~grown(squares(border), 1)
south, west = np.nonzero(waters)
whole = shapely.unary_union(shapely.box(WEST + west * SQUARE, SOUTH + south * SQUARE, WEST + (west + 1) * SQUARE, SOUTH + (south + 1) * SQUARE))
json.dump({"type": "Feature", "properties": {"source": "OpenStreetMap", "licence": "ODbL, © OpenStreetMap contributors"}, "geometry": shapely.geometry.mapping(whole)}, open(output, "w"))
print(f"{int(waters.sum()):,} squares of coastal waters;", ", ".join(f"{name} {'inside' if whole.contains(shapely.Point(x, y)) else 'outside'}" for name, x, y in (
    ("Brest roads", -5.0, 48.2), ("off Marseille", 5.3, 43.2), ("off Porquerolles", 6.2, 43.04), ("off Molène", -4.9, 48.38), ("off Bastia", 9.6, 42.7),
    ("Belgian coast", 2.6, 51.09), ("Spanish coast", -1.82, 43.35), ("Italian coast", 7.56, 43.79))))
