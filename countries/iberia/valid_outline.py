"""Writes an outline whose rings cross nowhere: France's crosses itself near the Channel Islands, and the joining stops there.

  python3 -I countries/iberia/valid_outline.py <land.geojson> <output>
"""
import json
import sys

import shapely
import shapely.geometry

feature = json.load(open(sys.argv[1]))
before = shapely.geometry.shape(feature["geometry"])
after = shapely.make_valid(before)
after = shapely.MultiPolygon([part for piece in shapely.get_parts(after) for part in shapely.get_parts(piece) if part.geom_type == "Polygon"])
after = after if after.is_valid else shapely.union_all(shapely.get_parts(after))
assert after.is_valid and abs(after.area - before.area) < 1e-3, (before.area, after.area)
feature["geometry"] = shapely.geometry.mapping(after)
json.dump(feature, open(sys.argv[2], "w"))
print(f"area {before.area:.6f} -> {after.area:.6f} square degrees, {len(shapely.get_parts(after)):,} pieces")
