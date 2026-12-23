"""Leaves out the tiles of a neighbouring country that are open water.

  python3 -I walking/leave_out_water.py <openstreetmap.osm.pbf> <walk graph folder> <land.geojson> <tiles folder> <output folder> <stations.raw.bin>... [--wide-water]

make_tiles.py cuts away the sea along the coastline. Lakes, lagoons and closed-off sea arms (IJsselmeer, Limfjord) lie
inside the coastline and stay. Here a coarse tile goes when at least half of it is water (OpenStreetMap: natural=water,
bays, tidal flats, or outside the land) and it has no residents, no stop of any of the stations files and no path. So
dykes with a road, inhabited islands and harbours with a stop stay. Tiles with residents, and so all fine ones, are left alone.
Written: tiles.bin, population.bin, counts.json as in make_country_tiles.py, and water-tiles.json, the tiles left out;
with --wide-water ("wide_water": true in countries.json, read by build_alone.sh) also wide-water.geojson, the parts of rivers and lakes
wider than 500 m, which pack_own_tables.py then counts as sea. Needs `pip install osmium shapely h3`.
"""
import json
import os
import sys

import h3
import numpy as np
import osmium
import shapely

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "prep"))
from container import read_container

RECORD = np.dtype([("h3", "<u8"), ("latitude", "<f8"), ("longitude", "<f8")])
WATER_SHARE = 0.5
WIDE_METRES = 500
pbf, graph_folder, land_path, tiles_folder, output, *station_files = [argument for argument in sys.argv[1:] if argument != "--wide-water"]
with_wide_water = "--wide-water" in sys.argv
os.makedirs(output, exist_ok=True)
tiles, population = np.fromfile(f"{tiles_folder}/tiles.bin", dtype=RECORD), np.fromfile(f"{tiles_folder}/population.bin", dtype="<u4")
counts = json.load(open(f"{tiles_folder}/counts.json"))


def cells_of(latitudes, longitudes):
    return {int(h3.latlng_to_cell(latitude, longitude, 8), 16) for latitude, longitude in zip(latitudes.tolist(), longitudes.tolist())}


used = set()
for path in station_files:
    streams = read_container(path)[1]
    used |= cells_of(streams["latitude_e7"] / 1e7, streams["longitude_e7"] / 1e7)
empty = np.flatnonzero(population[:counts["coarse"]] == 0)
empty = empty[~np.isin(tiles["h3"][empty], np.array(sorted(used), dtype=np.uint64))]
# paths: nodes are thinned to a grid of about 40 m before their tile is looked up; only squares near an empty tile matter
nodes = np.memmap(f"{graph_folder}/node_latitude_longitude.bin", dtype="<i4", mode="r").reshape(-1, 2)
grid = np.unique(np.array(nodes) // 4000, axis=0)
square = lambda latitude, longitude: np.floor(latitude * 100).astype(np.int64) * 100000 + np.floor(longitude * 100).astype(np.int64)
near = np.unique(np.concatenate([square(tiles["latitude"][empty] + up, tiles["longitude"][empty] + right) for up in (-0.01, 0, 0.01) for right in (-0.01, 0, 0.01)]))
latitude, longitude = (grid[:, 0] + 0.5) * 4000 / 1e7, (grid[:, 1] + 0.5) * 4000 / 1e7
chosen = np.isin(square(latitude, longitude), near)
with_path = cells_of(latitude[chosen], longitude[chosen])
empty = empty[~np.isin(tiles["h3"][empty], np.array(sorted(with_path), dtype=np.uint64))]
print(f"{len(empty):,} coarse tiles without residents, stop or path", flush=True)

# 49 points per tile: the centres of its children two sizes down
points = np.fromiter((value for cell in tiles["h3"][empty].tolist() for child in h3.cell_to_children(h3.int_to_str(cell), 10) for value in h3.cell_to_latlng(child)),
                     dtype=np.float64, count=len(empty) * 98).reshape(-1, 49, 2)
print("points of the tiles ready", flush=True)
land = shapely.from_geojson(json.dumps(json.load(open(land_path))["geometry"]))
is_water = np.zeros(points.shape[:2], dtype=bool)
# the tree holds one box per tile, not every point: Norway and Sweden have more than ten million points
tree = shapely.STRtree(shapely.box(points[:, :, 1].min(axis=1), points[:, :, 0].min(axis=1), points[:, :, 1].max(axis=1), points[:, :, 0].max(axis=1)))
# Only a tile that the edge of the land runs through can be partly outside the land (every tile given here is on land by its centre, or
# has residents). The edge is cut into short pieces, so that a coast with millions of corners is asked about quickly.
corners = [shapely.get_coordinates(ring) for ring in shapely.get_rings(shapely.get_parts(land))]
pieces = shapely.linestrings(np.concatenate([ring[first:first + 65] for ring in corners for first in range(0, len(ring) - 1, 64)]),
                             indices=np.repeat(*zip(*enumerate(len(ring[first:first + 65]) for ring in corners for first in range(0, len(ring) - 1, 64)))))
on_the_edge = np.unique(tree.query(pieces)[1])
bands = 400                                                    # in bands of latitude, each with the land inside it only
order = on_the_edge[np.argsort(points[on_the_edge, 0, 0])]
parts = shapely.get_parts(land)
part_tree = shapely.STRtree(parts)
for band in np.array_split(order, bands):
    if len(band):
        west, south, east, north = points[band, :, 1].min(), points[band, :, 0].min(), points[band, :, 1].max(), points[band, :, 0].max()
        inside = shapely.union_all(shapely.clip_by_rect(parts[part_tree.query(shapely.box(west, south, east, north))], west - 0.001, south - 0.001, east + 0.001, north + 0.001))
        shapely.prepare(inside)
        is_water[band] = ~shapely.contains_xy(inside, points[band, :, 1], points[band, :, 0])
print(f"{len(on_the_edge):,} of them on the edge of the land", flush=True)
# Only the water itself is taken out of the file first: the positions of all nodes of Germany would need more than 7 GB.
is_wanted = lambda tags: tags.get("natural") in ("water", "bay", "strait") or tags.get("wetland") == "tidalflat"
water_path = f"{output}/water.osm.pbf"
with osmium.BackReferenceWriter(water_path, ref_src=pbf, overwrite=True, relation_depth=0) as writer:
    for thing in osmium.FileProcessor(pbf, osmium.osm.WAY | osmium.osm.RELATION).with_filter(osmium.filter.KeyFilter("natural", "wetland")):
        if is_wanted(thing.tags):
            writer.add(thing)
print("water taken out of the file", flush=True)
factory, areas, broken, large = osmium.geom.WKBFactory(), 0, 0, []
processor = osmium.FileProcessor(water_path).with_areas(osmium.filter.KeyFilter("natural")).with_filter(osmium.filter.EntityFilter(osmium.osm.AREA))
for area in processor:
    if not is_wanted(area.tags):
        continue
    try:
        shape = shapely.from_wkb(factory.create_multipolygon(area))
    except RuntimeError:
        broken += 1
        continue
    if shape.area < 1e-7:                                     # under about 800 square metres: ponds
        continue
    areas += 1
    if with_wide_water and shape.area > 2e-5:                                     # 0.17 square kilometres: may be wider than WIDE_METRES somewhere
        large.append(shape)
    near = tree.query(shape)
    if len(near):
        shapely.prepare(shape)
        is_water[near] |= shapely.contains_xy(shape, points[near, :, 1], points[near, :, 0])
share = is_water.mean(axis=1)
gone = empty[share >= WATER_SHARE]
kept = np.ones(len(tiles), dtype=bool)
kept[gone] = False
tiles[kept].tofile(f"{output}/tiles.bin")
population[kept].tofile(f"{output}/population.bin")
counts.update(coarse=counts["coarse"] - len(gone), left_out_as_water=len(gone))
json.dump(counts, open(f"{output}/counts.json", "w"), indent=1)
json.dump({"source": "OpenStreetMap, ODbL", "tiles": [h3.int_to_str(cell) for cell in tiles["h3"][gone].tolist()]}, open(f"{output}/water-tiles.json", "w"), separators=(",", ":"))
print(f"{areas:,} water areas ({broken} could not be read); {len(gone):,} tiles left out as water, {int((share < WATER_SHARE).sum()):,} empty ones stay")
os.remove(water_path)
if os.path.exists(f"{output}/wide-water.geojson"):
    os.remove(f"{output}/wide-water.geojson")                 # of an earlier run
if with_wide_water:
    # The parts of rivers and lakes that are wider than WIDE_METRES, for pack_own_tables.py: nobody walks straight across them (the Danube)
    stretch = np.cos(np.radians(tiles["latitude"].mean()))
    flat = shapely.transform(shapely.union_all(np.array(large)) if large else shapely.MultiPolygon(), lambda at: at * [111195 * stretch, 111195])
    wide = shapely.simplify(flat, 20).buffer(-WIDE_METRES / 2).buffer(WIDE_METRES / 2)
    wide = shapely.transform(wide, lambda at: at / [111195 * stretch, 111195])
    json.dump({"type": "Feature", "properties": {"source": "OpenStreetMap, ODbL"}, "geometry": shapely.geometry.mapping(wide)}, open(f"{output}/wide-water.geojson", "w"))
    print(f"{len(shapely.get_parts(wide)):,} stretches of water wider than {WIDE_METRES} m")
