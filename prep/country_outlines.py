"""Which country a point lies in, from the outline files of walking/make_tiles.py (GeoJSON)."""
import functools
import json

import numpy as np
import shapely
import shapely.geometry


@functools.lru_cache(maxsize=4)          # one script asks for the same outlines once per country; Norway and Sweden have 65,000 islands each
def read_outlines(outlines):
    """outlines: 'germany=<geojson>,luxembourg=<geojson>'. Returns {country: prepared geometry}."""
    found = {}
    for entry in outlines.split(","):
        country, path = entry.split("=", 1)
        content = json.load(open(path, encoding="utf-8"))
        shapes = [feature["geometry"] for feature in content["features"]] if content["type"] == "FeatureCollection" else [content.get("geometry", content)]
        area = shapely.union_all([shapely.make_valid(shapely.geometry.shape(shape)) for shape in shapes])      # an outline rounded for the delivery can cross itself
        shapely.prepare(area)
        found[country] = area
    return found


def mark_countries(outlines, latitude, longitude):
    """The country of every point, '' if it lies in none of them."""
    areas, result = read_outlines(outlines), np.full(len(latitude), "", dtype=object)
    for country, area in areas.items():
        left = np.flatnonzero(result == "")
        result[left[shapely.contains_xy(area, np.asarray(longitude)[left], np.asarray(latitude)[left])]] = country
    return result
