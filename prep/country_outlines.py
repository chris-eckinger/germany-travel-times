"""Which country a point lies in, from the outline files of walking/make_tiles.py (GeoJSON)."""
import functools
import json
import os

import numpy as np
import shapely
import shapely.geometry


def one_area(path):
    """The outline as one valid area. Norway takes over two minutes, for every link again, so the result is kept beside the file (<path>.area.wkb, to the last bit
    the same) until the outline changes."""
    path = os.path.realpath(path)
    kept, stamp = f"{path}.area.wkb", os.stat(path)
    mark = f"{stamp.st_size} {stamp.st_mtime_ns} shapely {shapely.__version__} {shapely.geos_version_string}\n".encode()
    if os.path.exists(kept):
        with open(kept, "rb") as handle:
            if handle.readline() == mark:
                return shapely.from_wkb(handle.read())
    content = json.load(open(path, encoding="utf-8"))
    shapes = [feature["geometry"] for feature in content["features"]] if content["type"] == "FeatureCollection" else [content.get("geometry", content)]
    area = shapely.union_all([shapely.make_valid(shapely.geometry.shape(shape)) for shape in shapes])      # an outline rounded for the delivery can cross itself
    try:
        with open(f"{kept}.{os.getpid()}", "wb") as handle:           # two links may be built at once
            handle.write(mark + shapely.to_wkb(area))
        os.replace(f"{kept}.{os.getpid()}", kept)
    except OSError:                                     # a folder that cannot be written to: calculated again next time
        pass
    return area


@functools.lru_cache(maxsize=4)          # one script asks for the same outlines once per country; Norway and Sweden have 65,000 islands each
def read_outlines(outlines):
    """outlines: 'germany=<geojson>,luxembourg=<geojson>'. Returns {country: (its separate pieces of land, prepared; a tree to find them by place)}."""
    found = {}
    for entry in outlines.split(","):
        country, path = entry.split("=", 1)
        pieces = shapely.get_parts(one_area(path))
        shapely.prepare(pieces)
        found[country] = pieces, shapely.STRtree(pieces)
    return found


def mark_countries(outlines, latitude, longitude):
    """The country of every point, '' if it lies in none of them."""
    areas, result = read_outlines(outlines), np.full(len(latitude), "", dtype=object)
    latitude, longitude = np.asarray(latitude), np.asarray(longitude)
    for country, (pieces, tree) in areas.items():
        left = np.flatnonzero(result == "")
        # only the pieces whose frame holds the point: Finland as one area with all its islands took 33 seconds for 1,500 stops, this way 0.2 seconds for all 49,000
        point, piece = tree.query(shapely.points(longitude[left], latitude[left]))
        inside = shapely.contains_xy(pieces[piece], longitude[left][point], latitude[left][point])
        result[left[point[inside]]] = country
    return result
