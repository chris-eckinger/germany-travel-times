"""The stretches of a land border that run in a river or lake: a straight-line stand-in for a walk (walking/README.md) may not cross them.

  python3 -I walking/border_waters.py make <openstreetmap.osm.pbf>[,<more>...] <first> <second> <relation of the first> <relation of the second>

Writes countries/border-waters/<first>-<second>.json; link_walking.py and keep_live_link_walks.py read it, a pair without the file is treated as before.
The border is the ways of either country's outline relation within OTHER_METRES of the other's (between Germany and Luxembourg the rivers belong to both, and each has its own line). A piece is wet within BANK_METRES of natural=water or within LINE_METRES of a line
waterway=river or canal. Pieces up to GAP_METRES apart count as one stretch, and stretches shorter than SHORTEST_METRES are left out; the dry gaps between the pieces stay open, like the land between Haparanda and Tornio: one walks round a pond, and a river that
only crosses the border is no obstacle along it. On dry land nothing is in the file, so nothing changes there. Needs `pip install osmium shapely`.
"""
import json
import os
import sys

import numpy as np
import shapely

HERE = os.path.dirname(os.path.abspath(__file__))
LINE_METRES, BANK_METRES, OTHER_METRES, GAP_METRES, SHORTEST_METRES, METRE = 50, 10, 500, 200, 1000, 1 / 111195
DETOUR, METRES_PER_SECOND = 1.25, 4.8 / 3.6             # as in build_walking_tables.rs


def path_of(first, second):
    return os.path.join(HERE, "..", "countries", "border-waters", f"{first}-{second}.json")


def crosses(first, second, from_latitude, from_longitude, to_latitude, to_longitude):
    """For every straight line (degrees), whether it crosses the border where that is a river or lake."""
    result = np.zeros(len(from_latitude), dtype=bool)
    if not os.path.exists(path_of(first, second)) or not len(result):
        return result
    lines = [shapely.linestrings(np.array(line)[low:low + 20]) for line in json.load(open(path_of(first, second)))["lines"] for low in range(0, len(line) - 1, 19)]
    walks = shapely.linestrings(np.stack([np.column_stack([from_longitude, from_latitude]), np.column_stack([to_longitude, to_latitude])], axis=1))
    result[shapely.STRtree(lines).query(walks, predicate="intersects")[0]] = True
    return result


def is_stand_in(seconds, from_latitude, from_longitude, to_latitude, to_longitude):
    """Whether a walk of a finished file, which does not say how it was made, takes exactly the time of a stand-in."""
    low, high, east = np.radians(from_latitude), np.radians(to_latitude), np.radians(to_longitude - from_longitude)
    metres = 2 * RADIUS * np.arcsin(np.sqrt(np.sin((high - low) / 2) ** 2 + np.cos(low) * np.cos(high) * np.sin(east / 2) ** 2))
    late = seconds - metres * DETOUR / METRES_PER_SECOND            # the tables round up to whole seconds
    return (late > -0.1) & (late < 1.1)


RADIUS = 6_371_008.8                                    # distance_centimetres in lib.rs


def make(files, first, second, relations):
    import osmium

    members, points, waters, rivers = {relation: set() for relation in relations}, {}, [], []
    for file in files:
        for relation in osmium.FileProcessor(file, osmium.osm.RELATION).with_filter(osmium.filter.KeyFilter("boundary")):
            if relation.id in members:
                members[relation.id] |= {member.ref for member in relation.members if member.type == "w"}
    outlines = set.union(*members.values())
    for file in files:
        print(f"{file}: taking out waters and borders", flush=True)
        cut = f"{path_of(first, second)}.osm.pbf"
        with osmium.BackReferenceWriter(cut, ref_src=file, overwrite=True, relation_depth=0) as writer:
            for thing in osmium.FileProcessor(file, osmium.osm.WAY | osmium.osm.RELATION):
                river = thing.is_way() and thing.tags.get("waterway") in ("river", "canal")
                if river or thing.tags.get("natural") == "water" or thing.is_way() and thing.id in outlines:
                    writer.add(thing)
        for thing in osmium.FileProcessor(cut).with_areas(osmium.filter.KeyFilter("natural")):
            if thing.is_way():
                line = [(node.lon, node.lat) for node in thing.nodes if node.location.valid()]
                if len(line) < 2:
                    continue
                if thing.id in outlines:
                    points[thing.id] = line
                if thing.tags.get("waterway") in ("river", "canal"):
                    rivers.append(shapely.LineString(line))
            elif thing.is_area() and thing.tags.get("natural") == "water":
                try:
                    waters.append(shapely.from_wkb(osmium.geom.WKBFactory().create_multipolygon(thing)))
                except RuntimeError:
                    pass
        os.remove(cut)
    first_ways, second_ways = ([shapely.LineString(line) for way, line in points.items() if way in members[relation]] for relation in relations)
    middle = np.radians(np.mean([line[0][1] for line in points.values()]))
    metres = lambda shapes: [shapely.transform(shape, lambda at: at * [np.cos(middle) / METRE, 1 / METRE]) for shape in shapes]
    kept = []
    for own, other in ((first_ways, second_ways), (second_ways, first_ways)):
        around = shapely.union_all([shape.buffer(OTHER_METRES) for shape in metres(other)])
        kept += [piece for shape in metres(own) for piece in shapely.get_parts(shapely.intersection(shape, around)) if piece.geom_type == "LineString" and piece.length]
    border = shapely.transform(shapely.line_merge(shapely.union_all(kept)), lambda at: at * [METRE / np.cos(middle), METRE])
    west, south, east, north = border.bounds
    stretch = np.cos(np.radians((south + north) / 2))
    flat = lambda shape: shapely.transform(shape, lambda at: at * [stretch / METRE, 1 / METRE])
    border = flat(border)
    parts = shapely.get_parts(border)
    near = lambda shapes: [shapes[i] for i in np.unique(shapely.STRtree(shapes).query(parts, predicate="dwithin", distance=LINE_METRES)[1])] if shapes else []
    wet_area = shapely.union_all([shapely.make_valid(shape).buffer(BANK_METRES) for shape in near([flat(shape) for shape in waters])] + [shape.buffer(LINE_METRES) for shape in near([flat(shape) for shape in rivers])])
    lines, wet_metres = [], 0
    for part in parts:
        inside = [piece for piece in shapely.get_parts(shapely.intersection(part, wet_area)) if piece.geom_type == "LineString" and not piece.is_empty]
        spans = sorted(sorted((part.project(shapely.Point(piece.coords[0])), part.project(shapely.Point(piece.coords[-1])))) for piece in inside)
        joined = []
        for low, high in spans:
            if joined and low - joined[-1][-1][1] <= GAP_METRES:
                joined[-1].append((low, high))
            else:
                joined.append([(low, high)])
        for group in joined:
            if group[-1][1] - group[0][0] >= SHORTEST_METRES:
                lines += [shapely.ops.substring(part, low, high) for low, high in group if high > low]
                wet_metres += sum(high - low for low, high in group)
    back = [np.round(shapely.get_coordinates(line.simplify(3)) * [METRE / stretch, METRE], 5).tolist() for line in lines]
    os.makedirs(os.path.dirname(path_of(first, second)), exist_ok=True)
    json.dump({"source": "OpenStreetMap, ODbL", "border_kilometres": round(border.length / 1000), "wet_kilometres": round(wet_metres / 1000), "lines": back}, open(path_of(first, second), "w"), separators=(",", ":"))
    print(f"{first}-{second}: border {border.length / 1000:.0f} km (both lines where there are two), {wet_metres / 1000:.0f} km of it in rivers and lakes, {len(lines)} pieces")


if __name__ == "__main__":
    import shapely.ops

    if sys.argv[1] != "make":
        sys.exit(__doc__)
    make(sys.argv[2].split(","), sys.argv[3], sys.argv[4], [int(number) for number in sys.argv[5:7]])
