"""Writes the tile list that build_walking_tables reads: per tile u64 H3 id, f64 latitude, f64 longitude of the centre.

  python3 -I walking/make_tiles.py frankfurt <old map.html> <tiles.bin>
      The 948 tiles of the old Frankfurt map, in the order of the old map.
  python3 -I walking/make_tiles.py germany <graph folder> <relation id> <tiles.bin> [<area.geojson> [<south,west,north,east>]]
      Every resolution-8 cell whose centre lies inside the outline (the member ways of the OpenStreetMap
      boundary relation, written into the graph folder by extract_walk_graph) and not in the sea
      (coastline.json in the same folder). Sorted by H3 id. With a box, only the pieces of the outline whose
      middle lies in it count (Norway without Svalbard and Jan Mayen).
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
    the face on either side, weighted by its length. Faces that touch no coastline count as land."""
    import shapely
    from shapely.ops import polygonize, unary_union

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
        for number, face in enumerate(faces):
            west, south, east, north = face.bounds
            near = (side[:, 0] >= west) & (side[:, 0] <= east) & (side[:, 1] >= south) & (side[:, 1] <= north)
            votes[number] = length[near][shapely.contains_xy(face, side[near, 0], side[near, 1])].sum()
    sea = sea_votes > land_votes
    # A face without any coastline is land (an exclave such as Büsingen) only if a walkable way runs through it;
    # otherwise it is a piece of territorial sea drawn on its own (the deep-water anchorage west of Helgoland).
    for number in np.flatnonzero((sea_votes == 0) & (land_votes == 0)):
        west, south, east, north = faces[number].bounds
        near = np.flatnonzero((node_longitude >= west * 1e7) & (node_longitude <= east * 1e7) & (node_latitude >= south * 1e7) & (node_latitude <= north * 1e7))
        sea[number] = not shapely.contains_xy(faces[number], node_longitude[near] / 1e7, node_latitude[near] / 1e7).any()
    print(f"coastline: {len(coastline_lines):,} ways cut the outline into {len(faces):,} faces, {int(sea.sum()):,} of them sea")
    return unary_union([face for face, is_sea in zip(faces, sea) if not is_sea])


MANY_COASTLINE_WAYS = 50_000


def land_with_islands_apart(area, outline_lines, coastline_lines, node_latitude, node_longitude):
    """The same for a coast with very many islands (Norway, Sweden), where cutting all faces at once would take hours.
    Pieces of coastline are joined in their direction. What closes into a ring is an island (land on the left: the ring runs
    against the clock) or, the other way round, a piece of sea inside the land. Only the open lines, the coast of the mainland,
    cut the outline into faces."""
    import shapely

    joined = shapely.get_parts(shapely.line_merge(shapely.MultiLineString(coastline_lines), directed=True))
    closed = shapely.is_closed(joined) & (shapely.get_num_coordinates(joined) >= 4)
    rings = shapely.linearrings(shapely.get_coordinates(joined[closed]), indices=np.repeat(np.arange(int(closed.sum())), shapely.get_num_coordinates(joined[closed])))
    against_the_clock = shapely.is_ccw(rings)
    ring_areas = shapely.make_valid(shapely.polygons(rings))
    shapely.prepare(area)
    touching = shapely.intersects(area, ring_areas)
    print(f"coastline: {len(coastline_lines):,} ways join into {int(closed.sum()):,} rings and {int((~closed).sum()):,} open lines; "
          f"{int((touching & against_the_clock).sum()):,} islands and {int((touching & ~against_the_clock).sum()):,} inner seas touch the outline")
    mainland = land_inside(area, outline_lines, list(joined[~closed]), node_latitude, node_longitude)
    islands, seas = ring_areas[touching & against_the_clock], ring_areas[touching & ~against_the_clock]
    cut = ~shapely.contains_properly(area, islands)
    islands[cut] = shapely.intersection(islands[cut], area)
    if len(seas):
        mainland = shapely.difference(mainland, shapely.union_all(seas))
    return shapely.union_all(np.r_[shapely.get_parts(mainland), islands])


def outline_cells(graph_folder, outline_path, coastline_path, geojson_path=None, box_text=None):
    import shapely
    from shapely.ops import polygonize, unary_union

    outline_lines = lines_of(json.load(open(outline_path)))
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
        find_land = land_with_islands_apart if len(coastline) > MANY_COASTLINE_WAYS else land_inside
        area = find_land(area, outline_lines, coastline, np.array(nodes[:, 0]), np.array(nodes[:, 1]))
    shapely.prepare(area)
    inside = shapely.contains_xy(area, centres[:, 1], centres[:, 0])
    print(f"{int(inside.sum()):,} tiles kept")
    if geojson_path:
        if box_text is not None:      # for make_country_tiles.py: homes on the shore whose tile has its centre in the water
            json.dump({"type": "Feature", "properties": {}, "geometry": shapely.geometry.mapping(whole)}, open(f"{geojson_path}.outline", "w"))
        json.dump({"type": "Feature", "properties": {"source": "OpenStreetMap", "licence": "ODbL, © OpenStreetMap contributors"},
                   "geometry": shapely.geometry.mapping(area)}, open(geojson_path, "w"))
    return [cell for cell, keep in zip(candidates, inside) if keep]


mode = sys.argv[1]
if mode == "frankfurt":
    write_tiles(frankfurt_cells(sys.argv[2]), sys.argv[3])
elif mode == "germany":
    graph_folder, relation = sys.argv[2:4]
    write_tiles(outline_cells(graph_folder, f"{graph_folder}/outline_relation_{relation}.json", f"{graph_folder}/coastline.json",
                              *sys.argv[5:7]), sys.argv[4])
else:
    sys.exit(__doc__)
