"""Writes the tile list that build_walking_tables reads: per tile u64 H3 id, f64 latitude, f64 longitude of the centre.

  python3 -I walking/make_tiles.py frankfurt <old map.html> <tiles.bin>
      The 948 tiles of the old Frankfurt map, in the order of the old map.
  python3 -I walking/make_tiles.py germany <graph folder> <relation id> <tiles.bin> [<area.geojson> [<whole outline.geojson> [<south,west,north,east>]]]
      Every resolution-8 cell whose centre lies inside the outline (the member ways of the OpenStreetMap
      boundary relation, written into the graph folder by extract_walk_graph) and not in the sea
      (coastline.json in the same folder). Sorted by H3 id. With a box, only the pieces of the outline whose
      middle lies in it count (Norway without Svalbard and Jan Mayen). Several relations: 51701+1155955.
"""
import json
import re
import sys

import h3
import numpy as np

sys.stdout.reconfigure(line_buffering=True)

RESOLUTION = 8
RECORD = np.dtype([("h3", "<u8"), ("latitude", "<f8"), ("longitude", "<f8")])


def write_tiles(cells, path):
    records = np.zeros(len(cells), dtype=RECORD)
    for index, cell in enumerate(cells):
        records["h3"][index] = int(cell, 16)
        records["latitude"][index], records["longitude"][index] = h3.cell_to_latlng(cell)
    records.tofile(path)
    print(f"{len(cells):,} tiles written to {path}")


def frankfurt_cells(map_path):
    html = open(map_path, encoding="utf-8").read()
    return json.loads(re.search(r"\nconst D = (\{.*\});\n", html).group(1))["cells"]


def lines_of(ways):
    import shapely

    return [shapely.LineString(way["points"]) for way in ways if len(way["points"]) >= 2]


def land_inside(area, outline_lines, coastline_lines, node_latitude, node_longitude):
    """The part of the area that is not sea. The coastline cuts the area into faces; OpenStreetMap draws
    the coastline with the land on its left and the sea on its right, so every piece of coastline votes for
    the face on either side, weighted by its length. Faces that touch no coastline count as land.
    Closed coastlines that stay inside the area (Sweden has tens of thousands of islands) need no cutting: they are
    islands where the land is inside (drawn anticlockwise), otherwise a sea inside the land."""
    import shapely
    from shapely.ops import polygonize, unary_union

    merged = shapely.get_parts(shapely.line_merge(shapely.multilinestrings(coastline_lines)))
    shapely.prepare(area)
    alone = shapely.is_ring(merged) & shapely.contains_properly(area, merged)
    rings = np.array([shapely.Polygon(ring.coords) for ring in merged[alone]], dtype=object)
    is_island = shapely.is_ccw(merged[alone])
    islands, inner_seas = rings[is_island], rings[~is_island]
    coastline_lines = list(merged[~alone])
    print(f"coastline: {len(islands):,} islands and {len(inner_seas):,} seas inside the land have a closed coastline of their own")

    faces = [face for face in polygonize(unary_union(outline_lines + coastline_lines)) if area.contains(face.representative_point())]
    shapely.prepare(faces)
    land_votes, sea_votes = np.zeros(len(faces)), np.zeros(len(faces))
    step = 2e-5  # about 2 m to either side of the coastline
    points = [np.asarray(line.coords) for line in coastline_lines]
    middle = np.concatenate([line[1:] + line[:-1] for line in points]) / 2
    direction = np.concatenate([line[1:] - line[:-1] for line in points])
    length = np.hypot(direction[:, 0], direction[:, 1])
    middle, direction, length = middle[length > 0], direction[length > 0], length[length > 0]
    to_the_left = np.column_stack([-direction[:, 1], direction[:, 0]]) / length[:, None] * step
    for votes, side in ((land_votes, middle + to_the_left), (sea_votes, middle - to_the_left)):
        # a tree of the points, asked face by face: Sweden has tens of thousands of islands
        face, point = shapely.STRtree(shapely.points(side)).query(faces, predicate="contains")
        votes += np.bincount(face, weights=length[point], minlength=len(faces))
    # the coastlines set aside above vote for the face around them: sea around an island, land around an inner sea
    for votes, closed in ((sea_votes, islands), (land_votes, inner_seas)):
        if len(closed):
            face, ring = shapely.STRtree(shapely.points([ring.exterior.coords[0] for ring in closed])).query(faces, predicate="contains")
            votes += np.bincount(face, weights=shapely.length(closed[ring]), minlength=len(faces))
    sea = sea_votes > land_votes
    # A face without any coastline is land (an exclave such as Büsingen) only if a walkable way runs through it;
    # otherwise it is a piece of territorial sea drawn on its own (the deep-water anchorage west of Helgoland).
    for number in np.flatnonzero((sea_votes == 0) & (land_votes == 0)):
        west, south, east, north = faces[number].bounds
        near = np.flatnonzero((node_longitude >= west * 1e7) & (node_longitude <= east * 1e7) & (node_latitude >= south * 1e7) & (node_latitude <= north * 1e7))
        sea[number] = not shapely.contains_xy(faces[number], node_longitude[near] / 1e7, node_latitude[near] / 1e7).any()
    print(f"coastline: {len(coastline_lines):,} ways cut the outline into {len(faces):,} faces, {int(sea.sum()):,} of them sea")
    land = unary_union([face for face, is_sea in zip(faces, sea) if not is_sea] + list(islands))
    if len(inner_seas):
        in_a_sea = np.unique(shapely.STRtree(islands).query(inner_seas, predicate="contains")[1]) if len(islands) else []
        land = unary_union([land.difference(unary_union(inner_seas)), *islands[in_a_sea]])
    return land


def outline_cells(graph_folder, outline_path, coastline_path, geojson_path=None, whole_path=None, box_text=None):
    import shapely
    from shapely.ops import polygonize, unary_union

    lines_by_path = {path: lines_of(json.load(open(path))) for path in outline_path}
    for path, lines in lines_by_path.items():      # an extract cut off at a border holds only a part of the neighbour's outline (Liechtenstein in Switzerland's)
        if not list(polygonize(unary_union(lines))):
            sys.exit(f"STOPPED: the outline in {path} does not close, so the map would silently lack that country. The OpenStreetMap extract has to hold all of it.")
    outline_lines = [line for lines in lines_by_path.values() for line in lines]
    pieces = list(polygonize(unary_union(outline_lines)))
    if box_text:
        limits = [float(value) for value in box_text.split(",")]
        chosen = [piece for piece in pieces if limits[0] <= piece.centroid.y <= limits[2] and limits[1] <= piece.centroid.x <= limits[3]]
        print(f"{len(pieces) - len(chosen)} of {len(pieces)} pieces of the outline lie outside the box and are left out")
        pieces = chosen
    whole = area = unary_union(pieces)
    west, south, east, north = area.bounds
    print(f"outline: {len(outline_lines):,} ways, bounds {west:.4f} {south:.4f} {east:.4f} {north:.4f}")
    margin = 0.02
    box = h3.LatLngPoly([(south - margin, west - margin), (south - margin, east + margin),
                         (north + margin, east + margin), (north + margin, west - margin)])
    candidates = sorted(h3.polygon_to_cells(box, RESOLUTION))
    centres = np.array([h3.cell_to_latlng(cell) for cell in candidates])
    shapely.prepare(area)
    print(f"{len(candidates):,} cells in the bounding box, {int(shapely.contains_xy(area, centres[:, 1], centres[:, 0]).sum()):,} with their centre inside the outline")
    nodes = np.memmap(f"{graph_folder}/node_latitude_longitude.bin", dtype="<i4").reshape(-1, 2)
    coastline = lines_of(json.load(open(coastline_path)))
    if coastline:  # a country without a coast has nothing to cut away
        area = land_inside(area, outline_lines, coastline, np.array(nodes[:, 0]), np.array(nodes[:, 1]))
    shapely.prepare(area)
    inside = shapely.contains_xy(area, centres[:, 1], centres[:, 0])
    print(f"{int(inside.sum()):,} tiles kept")
    if whole_path:      # sea included, for make_country_tiles.py: homes on the shore whose tile has its centre in the water
        json.dump({"type": "Feature", "properties": {}, "geometry": shapely.geometry.mapping(whole)}, open(whole_path, "w"))
    if geojson_path:
        json.dump({"type": "Feature", "properties": {"source": "OpenStreetMap", "licence": "ODbL, © OpenStreetMap contributors"},
                   "geometry": shapely.geometry.mapping(area)}, open(geojson_path, "w"))
    return [cell for cell, keep in zip(candidates, inside) if keep]


mode = sys.argv[1]
if mode == "frankfurt":
    write_tiles(frankfurt_cells(sys.argv[2]), sys.argv[3])
elif mode == "germany":
    graph_folder, relation = sys.argv[2:4]
    write_tiles(outline_cells(graph_folder, [f"{graph_folder}/outline_relation_{number}.json" for number in relation.split("+")], f"{graph_folder}/coastline.json",
                              *sys.argv[5:8]), sys.argv[4])
else:
    sys.exit(__doc__)
