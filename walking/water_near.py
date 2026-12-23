"""Lakes and rivers (OpenStreetMap natural=water) around some places, for connect_stops.py and checks/links_over_water.py."""
import numpy as np
import osmium
import shapely


def boxes_around(places, metres):
    """Squares of 2 x metres around places (latitude, longitude)."""
    high = metres / 111195
    wide = high / np.cos(np.radians(places[:, 0]))
    return shapely.box(places[:, 1] - wide, places[:, 0] - high, places[:, 1] + wide, places[:, 0] + high)


def water_in(boxes, map_files):
    """Per box the pieces of water that touch it, cut to the box: a lake like Saimaa has a very long shore."""
    tree, found = shapely.STRtree(boxes), [[] for _ in boxes]
    is_water = osmium.filter.TagFilter(("natural", "water"))
    for path in map_files:
        factory = osmium.geom.WKBFactory()
        for area in osmium.FileProcessor(path).with_areas(is_water).with_filter(osmium.filter.EntityFilter(osmium.osm.AREA)).with_filter(is_water):
            try:
                shape = shapely.make_valid(shapely.from_wkb(factory.create_multipolygon(area)))
            except RuntimeError:                     # a broken outline in the map
                continue
            for at in tree.query(shape).tolist():
                found[at].append(shapely.clip_by_rect(shape, *boxes[at].bounds))
    return [shapely.union_all(shapely.make_valid(pieces)) for pieces in found]
