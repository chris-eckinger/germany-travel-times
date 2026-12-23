"""Which straight pieces of a walk lead over the sea. Used by pack_own_tables.py and link_walking.py."""
import numpy as np

SEA_METRES, OWN_TILE_METRES, STEP_METRES, STRAIGHT_LINE = 100, 500, 25, 8


def small_pieces(shape, corners=200):
    """The land cut into small polygons, so that millions of points can be looked up quickly."""
    import shapely
    done, waiting = [], list(shapely.get_parts(shape))
    while waiting:
        piece = waiting.pop()
        if piece.is_empty or piece.geom_type != "Polygon":
            continue
        if shapely.get_num_coordinates(piece) <= corners:
            done.append(piece)
            continue
        west, south, east, north = piece.bounds
        middle = ((west + east) / 2, (south + north) / 2)
        halves = ((west, south, middle[0], north), (middle[0], south, east, north)) if east - west > north - south else ((west, south, east, middle[1]), (west, middle[1], east, north))
        for half in halves:
            try:
                part = shapely.clip_by_rect(piece, *half)
            except shapely.errors.GEOSException:            # the fast way stumbles over some tiny corners
                part = shapely.intersection(piece, shapely.box(*half))
            waiting += list(shapely.get_parts(part))
    return done


def over_the_sea(tree, waters, from_latitude, from_longitude, to_latitude, to_longitude):
    """For every straight line (degrees), whether it is a walk over the sea."""
    import shapely
    result = np.zeros(len(from_latitude), dtype=bool)
    metres = np.hypot((to_latitude - from_latitude) * 111195, (to_longitude - from_longitude) * 111195 * np.cos(np.radians(from_latitude)))
    order = np.flatnonzero(metres > SEA_METRES)
    counts = np.ceil(metres[order] / STEP_METRES).astype(np.int64)
    borders = np.searchsorted(np.cumsum(counts), np.arange(0, counts.sum() + 3_000_000, 3_000_000))
    for low, high in zip(borders[:-1], borders[1:]):
        lines, steps = order[low:high], counts[low:high]
        if not len(lines):
            continue
        line = np.repeat(np.arange(len(lines)), steps)
        share = (np.arange(steps.sum()) - np.repeat(np.cumsum(steps) - steps, steps) + 0.5) / steps[line]
        start, end = lines[line], lines[line]
        points = shapely.points(from_longitude[start] + share * (to_longitude - from_longitude)[end], from_latitude[start] + share * (to_latitude - from_latitude)[end])
        sea = np.ones(len(points), dtype=bool)
        sea[tree.query(points, predicate="intersects")[0]] = False
        if waters is not None:
            own_waters = np.zeros(len(points), dtype=bool)
            own_waters[waters.query(points, predicate="intersects")[0]] = True
            sea &= own_waters
        starts_in_the_sea = sea[np.cumsum(steps) - steps]
        sea &= ~(starts_in_the_sea[line] & (share * metres[lines][line] < OWN_TILE_METRES))
        result[lines] = np.bincount(line, weights=sea, minlength=len(lines)) * (metres[lines] / steps) > SEA_METRES
    return result
