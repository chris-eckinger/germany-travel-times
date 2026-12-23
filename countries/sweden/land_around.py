"""Sweden's land together with that of Norway and Finland, so that a walk across the land border does not count as one over the sea.

  python3 -I countries/sweden/land_around.py <Sweden's land.geojson> <output.geojson> <neighbour's land.geojson or .gz> ...
"""
import gzip
import json
import sys

import numpy as np
import shapely

parts = []
for path in [sys.argv[1]] + sys.argv[3:]:
    with (gzip.open if path.endswith(".gz") else open)(path, "rt") as file:
        parts.append(shapely.get_parts(shapely.from_geojson(json.dumps(json.load(file)["geometry"]))))
land = shapely.multipolygons(np.concatenate(parts))
open(sys.argv[2], "w").write('{"type":"Feature","properties":{},"geometry":' + shapely.to_geojson(land) + "}")
