"""Writes the tile list that build_walking_tables reads: per tile u64 H3 id, f64 latitude, f64 longitude of the centre.

  python3 -I walking/make_tiles.py frankfurt <old map.html> <tiles.bin>
      The 948 tiles of the old Frankfurt map, in the order of the old map.
  python3 -I walking/make_tiles.py germany <graph folder> <relation id> <tiles.bin> [<area.geojson>]
      Every resolution-8 cell whose centre lies inside the outline (the member ways of the OpenStreetMap
      boundary relation, written into the graph folder by extract_walk_graph) and not in the sea
      (coastline.json in the same folder). Sorted by H3 id.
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

    # Islands that do not touch the outline are taken as they are: the coastline runs around them against the clock. (A ring
    # with the clock is sea enclosed by land.) A coast of 80,000 islands could not be cut into faces in reasonable time.
    merged = shapely.line_merge(shapely.multilinestrings(coastline_lines))
    chains = np.array(shapely.get_parts(merged))
    alone = shapely.is_ring(chains) & (shapely.get_num_coordinates(chains) >= 4)
    touching = shapely.STRtree(chains).query(shapely.union_all(outline_lines), predicate="intersects")
    alone[touching] = False
    rings = np.array([shapely.Polygon(shapely.get_coordinates(chain)) for chain in chains[alone]], dtype=object)
    against_the_clock = shapely.is_ccw(shapely.get_exterior_ring(rings))
    in_area = shapely.contains(area, shapely.point_on_surface(rings))
    islands, enclosed_sea = rings[in_area & against_the_clock], rings[in_area & ~against_the_clock]
    coastline_lines = list(chains[~alone])
    if not coastline_lines:   # a country of islands
        return shapely.difference(unary_union(list(islands)), shapely.union_all(enclosed_sea))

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
    tree = shapely.STRtree(faces)
    for votes, side in ((land_votes, middle + to_the_left), (sea_votes, middle - to_the_left)):
        for start in range(0, len(side), 500_000):
            # first by bounding box, then exactly: the prepared face answers fast, however long its shore is
            chunk = side[start:start + 500_000]
            near, number = tree.query(shapely.points(chunk))
            inside = shapely.contains_xy(np.array(faces)[number], chunk[near, 0], chunk[near, 1])
            votes += np.bincount(number[inside], weights=length[start:start + 500_000][near[inside]], minlength=len(faces))
    for votes, pieces in ((sea_votes, islands), (land_votes, enclosed_sea)):     # around an island is sea, around enclosed sea is land
        corners = np.array([shapely.get_coordinates(piece)[0] for piece in pieces]).reshape(-1, 2)
        near, number = tree.query(shapely.points(corners))
        inside = shapely.contains_xy(np.array(faces)[number], corners[near, 0], corners[near, 1])
        votes += np.bincount(number[inside], weights=shapely.length(pieces)[near[inside]], minlength=len(faces))
    sea = sea_votes > land_votes
    # A face without any coastline is land (an exclave such as Büsingen) only if a walkable way runs through it;
    # otherwise it is a piece of territorial sea drawn on its own (the deep-water anchorage west of Helgoland).
    for number in np.flatnonzero((sea_votes == 0) & (land_votes == 0)):
        west, south, east, north = faces[number].bounds
        near = np.flatnonzero((node_longitude >= west * 1e7) & (node_longitude <= east * 1e7) & (node_latitude >= south * 1e7) & (node_latitude <= north * 1e7))
        sea[number] = not shapely.contains_xy(faces[number], node_longitude[near] / 1e7, node_latitude[near] / 1e7).any()
    print(f"coastline: {len(coastline_lines):,} ways cut the outline into {len(faces):,} faces, {int(sea.sum()):,} of them sea")
    print(f"besides: {len(islands):,} islands and {len(enclosed_sea):,} pieces of enclosed sea that touch no outline")
    return shapely.difference(unary_union([face for face, is_sea in zip(faces, sea) if not is_sea] + list(islands)), shapely.union_all(enclosed_sea))


def outline_cells(graph_folder, outline_path, coastline_path, geojson_path):
    import shapely
    from shapely.ops import polygonize, unary_union

    outline_lines = lines_of(json.load(open(outline_path)))
    area = unary_union(list(polygonize(unary_union(outline_lines))))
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
    if geojson_path:
        json.dump({"type": "Feature", "properties": {"source": "OpenStreetMap", "licence": "ODbL, © OpenStreetMap contributors"},
                   "geometry": shapely.geometry.mapping(area)}, open(geojson_path, "w"))
    return [cell for cell, keep in zip(candidates, inside) if keep]


mode = sys.argv[1]
if mode == "frankfurt":
    write_tiles(frankfurt_cells(sys.argv[2]), sys.argv[3])
elif mode == "germany":
    graph_folder, relation = sys.argv[2:4]
    write_tiles(outline_cells(graph_folder, f"{graph_folder}/outline_relation_{relation}.json", f"{graph_folder}/coastline.json",
                              sys.argv[5] if len(sys.argv) > 5 else None), sys.argv[4])
else:
    sys.exit(__doc__)
