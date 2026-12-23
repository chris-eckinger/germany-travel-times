"""Joins the outlines of countries that share one path network, so that a path beyond the border does not count as one across the sea.

  python3 -I countries/finland-baltics/land_around.py <output.geojson> <land.geojson> [<land.geojson> ...]
"""
import json
import sys

import numpy as np
import shapely

parts = [shapely.get_parts(shapely.from_geojson(json.dumps(json.load(open(path))["geometry"]))) for path in sys.argv[2:]]
open(sys.argv[1], "w").write('{"type":"Feature","properties":{},"geometry":' + shapely.to_geojson(shapely.multipolygons(np.concatenate(parts))) + "}")
