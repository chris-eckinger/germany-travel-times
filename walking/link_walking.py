"""Walking tables of a neighbouring country, and the walks that cross the border.

  python3 -I walking/link_walking.py prepare <arguments below>     writes the inputs of two runs of build_walking_tables
  python3 -I walking/link_walking.py finish  <arguments below>     packs their results for the website

  <first stations.raw.bin> <second stations.raw.bin> <link folder> <country tiles folder> <first coarse tiles.bin>
  <first walking plain folder> <work folder> <first land.geojson> <output folder>

  python3 -I walking/link_walking.py ticket-prepare <the same arguments>    writes the input of a third run of build_walking_tables
  python3 -I walking/link_walking.py ticket-finish  <the same arguments>    packs its result

Between the first two steps, with the joined graph of merge_walk_graphs.py:
  build_walking_tables <graph> <country tiles>/tiles.bin <work>/own_stations.bin <work>/own
  build_walking_tables <graph> <work>/joint_tiles.bin <work>/joint_stations.bin <work>/joint

Between the last two:
  build_walking_tables <graph> <work>/ticket_tiles.bin <work>/ticket_stations.bin <work>/ticket --ticket-lists

One more argument, <land.geojson>,<land.geojson>,... of all countries around, leaves the walks out of the link that lead over the sea
(sea_walks.py; the rules of pack_own_tables.py). Walks of 18.2 hours or more, which the file cannot tell apart, are always left out.

The first country need not be Germany: then <first coarse tiles.bin> and <first walking plain folder> are its own tiles.bin
(only the coarse ones count) and its run "own", and <work folder>/own is a link to the second country's one run "own".

Run "own": the neighbour's tiles with the neighbour's stations only. Its lists are the country's own files.
Run "joint": the stations of both countries around the border, those that are the same (link-stations.bin) once, with the
neighbour's tiles and the first country's tiles near a station of the neighbour. What the joint run finds beyond the lists
each country has by itself goes into the link: more stations for tiles, more footpaths between stations. Nothing is taken
away from a country's own lists.
Run "ticket": abroad the Deutschlandticket covers few stations, often none of a tile's list. For "D-Ticket only" each tile of
the neighbour also gets the 3 nearest covered stations per kind of day, however far (up to a walk of 24 hours), and the nearest
covered train station: up to a walk of about two hours, and however far where the list has no covered station. They go into files of their own, so "All connections" neither loads nor uses them. Station numbers in the link: as in prep/link_countries.py (below 0: the second country's).
"""
import glob
import json
import math
import os
import subprocess
import sys

import h3
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.join(HERE, "..", "prep"))
import border_waters
from apart_walks import add_apart_walks
from container import read_container, write_container
from read_tables import read_footpaths, read_tiles_part

TILE = np.dtype([("h3", "<u8"), ("latitude", "<f8"), ("longitude", "<f8")])
STATION = np.dtype([("latitude", "<f8"), ("longitude", "<f8"), ("flag", "<u8")])
INSET_DEGREES = 0.17                # tiles of the first country take part near stations this far inside the edge of the graph
TILE_NEAR_STATION_METRES = 10_500   # ... within this distance; and farther where a train station abroad is nearer than the tile's own nearest
WALKING_METRES_PER_SECOND = 4.8 / 3.6
TILES_PER_PART = 400_000
mode, first_stations, second_stations, link_folder, tiles_folder, first_tiles, first_plain, work, first_land, output = sys.argv[1:11]
lands = sys.argv[11].split(",") if len(sys.argv) > 11 else []      # outlines of all land around: then no walk of the link leads over the sea
os.makedirs(work, exist_ok=True)


def stations_of(path, name):
    """The stations with their flags and, beside them, the lines that call there (station_lines.rs), calculated once per link in "prepare"."""
    target = f"{work}/{name}_stations.bin"
    if mode == "prepare":
        subprocess.run([sys.executable, "-I", os.path.join(HERE, "make_station_input.py"), "stations", path, target], check=True)
    return np.fromfile(target, dtype=STATION)


def read_lines(name):
    """(first entry per station, line, days) of <name>_stations.bin.lines."""
    data = np.fromfile(f"{work}/{name}_stations.bin.lines", dtype="<u1")
    count, entries = data[8:16].view("<u4").tolist()
    numbers = data[16:16 + 4 * (count + 1 + entries)].view("<u4").astype(np.int64)
    return numbers[:count + 1], numbers[count + 1:], data[16 + 4 * (count + 1 + entries):]


def write_joint_lines(place_first, place_second, count):
    """The lines of both countries at the stations of the joint run. A line keeps to its own country's timetable: a train that both files name is two lines."""
    stations, lines, days, before = [], [], [], 0
    for name, place in (("first", place_first), ("own", place_second)):
        offsets, line, day = read_lines(name)
        station = place[np.repeat(np.arange(len(place)), np.diff(offsets))]
        stations.append(station[station >= 0]), lines.append(line[station >= 0] + before), days.append(day[station >= 0])
        before += int(line.max(initial=-1)) + 1
    stations, lines, days = np.concatenate(stations), np.concatenate(lines), np.concatenate(days)
    order = np.lexsort((lines, stations))
    with open(f"{work}/joint_stations.bin.lines", "wb") as out:
        out.write(b"WLIN")
        np.array([1, count, len(order)], dtype="<u4").tofile(out)
        np.r_[0, np.cumsum(np.bincount(stations, minlength=count))].astype("<u4").tofile(out)
        lines[order].astype("<u4").tofile(out)
        days[order].tofile(out)


first, second = stations_of(first_stations, "first"), stations_of(second_stations, "own")
link = read_container(f"{link_folder}/link-stations.bin")[1]
same = np.full(len(second), -1, dtype=np.int64)
same[link["same_second"]] = link["same_first"]
# The joined graph reaches a little beyond the neighbour's own paths. A feed also names stops far away (trains to Berlin or
# Stockholm); outside the graph there are no paths, so walks there are left to the first country's own lists.
nodes = np.memmap(os.path.join(work, "..", "joint_graph", "node_latitude_longitude.bin"), dtype="<i4", mode="r").reshape(-1, 2)
SOUTH, WEST = nodes.min(axis=0) / 1e7
NORTH, EAST = nodes.max(axis=0) / 1e7


# A country delivered finished comes with the paths near its border only (unpack_country.py). Then only its tiles within STRIP_TILE_METRES of a
# station of the first country are asked for more stations, and stations without any path around them take no part.
strip_only = os.path.exists(os.path.join(work, "..", "walk_graph", "strip_only"))
STRIP_TILE_METRES, CELLS_PER_DEGREE, WHOLE_NETWORK = 15_000, 50, 0.95       # the last: share of its tiles with paths around them
if strip_only:
    cells = np.unique(np.concatenate([np.unique((np.asarray(nodes[at:at + 4_000_000]) // (10**7 // CELLS_PER_DEGREE)).astype(np.int64) @ np.array([100_000, 1])) for at in range(0, len(nodes), 4_000_000)]))


def on_graph(latitude, longitude, inset):
    inside = in_box(latitude, longitude, inset)
    if strip_only:
        cell = np.floor(np.asarray(latitude) * CELLS_PER_DEGREE).astype(np.int64) * 100_000 + np.floor(np.asarray(longitude) * CELLS_PER_DEGREE).astype(np.int64)
        inside &= np.isin(cell, cells)
    return inside


def in_box(latitude, longitude, inset):
    return (latitude >= SOUTH + inset) & (latitude <= NORTH - inset) & (longitude >= WEST + inset) & (longitude <= EAST - inset)


around = np.flatnonzero(on_graph(first["latitude"], first["longitude"], 0))
only_second = np.flatnonzero((same < 0) & (on_graph(second["latitude"], second["longitude"], 0) | (not strip_only)))
# the joint numbering: position -> code of the link files
joint_codes = np.r_[around, -only_second - 1]
if mode == "prepare":
    joint_codes.astype("<i8").tofile(f"{work}/joint_codes.bin")          # for missing_stops_link.py
matched_first = np.zeros(len(first), dtype=bool)
matched_first[link["same_first"]] = True

def read_all(folder):
    parts = [read_tiles_part(path) for path in sorted(glob.glob(f"{folder}/tiles-*.bin"))]
    if not parts and folder == f"{work}/joint" and not os.path.getsize(f"{work}/joint_tiles.bin"):      # no common border, or the sea between them: no tile was asked for
        empty = {name: np.zeros(0, dtype=kind) for name, kind in (("h3", "<u8"), ("latitude_e7", "<i4"), ("longitude_e7", "<i4"), ("access_station", "<u4"), ("access_seconds", "<u2"), ("access_kind", "<u1"), ("snap_metres", "<u2"), ("tile", "<i8"))}
        return dict(empty, offsets=np.zeros(1, dtype=np.int64))
    before = np.cumsum([0] + [len(part["access_station"]) for part in parts])
    offsets = np.concatenate([part["access_offsets"][:-1].astype(np.int64) + start for part, start in zip(parts, before)] + [before[-1:]])
    joined = {name: np.concatenate([part[name] for part in parts]) for name in ("h3", "latitude_e7", "longitude_e7", "access_station", "access_seconds", "access_kind", "snap_metres")}
    joined["tile"] = np.repeat(np.arange(len(joined["h3"])), np.diff(offsets))
    return dict(joined, offsets=offsets)


def read_joint():
    """The joint run with the numbers of the country's tiles as in its own lists ("tile"); "row" is the place in the run."""
    joint, chosen = read_all(f"{work}/joint"), np.fromfile(f"{work}/joint_own_tiles.bin", dtype="<i8")
    joint["row"] = joint["tile"]
    joint["tile"] = np.where(joint["row"] < len(chosen), np.append(chosen, 0)[np.minimum(joint["row"], len(chosen))], joint["row"] - len(chosen) + own_tile_count())
    return joint


def fit_for_link(joint):
    """Which walks of the joint run may go into the link: shorter than the file can hold, no straight line over a border river, and not over the sea."""
    from sea_walks import STRAIGHT_LINE

    fit = joint["access_seconds"] < 65535
    lines = np.flatnonzero((joint["access_kind"] & STRAIGHT_LINE > 0) & fit)
    row, to = joint["row"][lines], np.fromfile(f"{work}/joint_stations.bin", dtype=STATION)[joint["access_station"][lines]]
    second_name, first_name = os.path.basename(os.path.dirname(os.path.abspath(link_folder))), os.path.basename(os.path.abspath(link_folder)).removeprefix("link-")
    over = border_waters.crosses(first_name, second_name, joint["latitude_e7"][row] / 1e7, joint["longitude_e7"][row] / 1e7, to["latitude"], to["longitude"])
    if os.path.exists(border_waters.path_of(first_name, second_name)):
        print(f"joint run: {int(over.sum()):,} of {len(lines):,} straight lines that stand in for a walk cross a border river and do not count")
    fit[lines[over]] = False
    if not lands:
        return fit
    import shapely
    from sea_walks import OWN_TILE_METRES, STRAIGHT_LINE, over_the_sea, small_pieces

    tree = shapely.STRtree([piece for path in lands for piece in small_pieces(shapely.from_geojson(json.dumps(json.load(open(path))["geometry"])))])
    stations = np.fromfile(f"{work}/joint_stations.bin", dtype=STATION)
    tile_node = np.fromfile(f"{work}/joint/tile_nodes.bin", dtype="<u4")
    graph = next(folder for folder in (f"{work}/joint_graph", f"{work}/../joint_graph") if os.path.exists(folder))      # the first one: after connect_stops.py
    places = np.memmap(f"{graph}/node_latitude_longitude.bin", dtype="<i4", mode="r").reshape(-1, 2)
    latitude, longitude = joint["latitude_e7"] / 1e7, joint["longitude_e7"] / 1e7
    snapped = np.flatnonzero((tile_node != 0xFFFFFFFF) & (joint["snap_metres"] > OWN_TILE_METRES))
    at, over = np.array(places[tile_node[snapped]]) / 1e7, np.zeros(len(latitude), dtype=bool)
    over[snapped] = over_the_sea(tree, None, latitude[snapped], longitude[snapped], at[:, 0], at[:, 1])
    straight = (joint["access_kind"] & STRAIGHT_LINE) > 0
    gone, lines = ~straight & over[joint["row"]], np.flatnonzero(straight & fit)
    to = stations[joint["access_station"][lines]]
    gone[lines] = over_the_sea(tree, None, latitude[joint["row"][lines]], longitude[joint["row"][lines]], to["latitude"], to["longitude"])
    print(f"joint run: {int((joint["access_seconds"] == 65535).sum()):,} walks of 18.2 hours or more and {int((gone & fit).sum()):,} over the sea do not count")
    return fit & ~gone


def own_tile_count():
    return os.path.getsize(f"{tiles_folder}/tiles.bin") // TILE.itemsize


def near_places(tiles, places, metres):
    """Which tiles lie within so many metres of one of the places (latitude, longitude)."""
    order = np.argsort(tiles["latitude"], kind="stable")
    ordered, near, north = tiles["latitude"][order], np.zeros(len(tiles), dtype=bool), metres / 111195
    for latitude, longitude in places:
        numbers = order[np.searchsorted(ordered, latitude - north):np.searchsorted(ordered, latitude + north)]
        x = (tiles["longitude"][numbers] - longitude) * math.cos(math.radians(latitude))
        near[numbers[x * x + (tiles["latitude"][numbers] - latitude) ** 2 <= north * north]] = True
    return near


def coarse_count():
    """How many tiles of the first country are coarse ones: all for Germany, the first ones of the list for any other."""
    counts_path = os.path.join(os.path.dirname(first_tiles), "counts.json")
    return json.load(open(counts_path))["coarse"] if os.path.basename(first_tiles) == "tiles.bin" else None


def coarse_lists(folder):
    """read_all for the first country's coarse tiles alone."""
    table, count = read_all(folder), coarse_count()
    if count is None:
        return table
    end = table["offsets"][count]
    return {name: values[:count + 1] if name == "offsets" else values[:end] if name in ("access_station", "access_seconds", "access_kind", "tile") else values[:count] for name, values in table.items()}


if mode == "prepare":
    joint_first = first[around].copy()
    place = np.full(len(first), -1, dtype=np.int64)
    place[around] = np.arange(len(around))
    inside = place[link["same_first"]] >= 0
    np.bitwise_or.at(joint_first["flag"], place[link["same_first"]][inside], second["flag"][link["same_second"]][inside])
    np.concatenate([joint_first, second[only_second]]).tofile(f"{work}/joint_stations.bin")
    place_second = np.full(len(second), -1, dtype=np.int64)
    place_second[link["same_second"]] = place[link["same_first"]]
    place_second[only_second] = len(around) + np.arange(len(only_second))
    write_joint_lines(place, place_second, len(around) + len(only_second))
    # the first country's tiles near a station that it does not have, or that lies beyond its border
    from country_outlines import mark_countries

    abroad = around[mark_countries(f"home={first_land}", first["latitude"][around], first["longitude"][around]) != "home"]
    points = np.concatenate([np.column_stack([second["latitude"][only_second], second["longitude"][only_second]]), np.column_stack([first["latitude"][abroad], first["longitude"][abroad]])])
    points = points[on_graph(points[:, 0], points[:, 1], INSET_DEGREES)]
    tiles = np.fromfile(first_tiles, dtype=TILE)[:coarse_count()]
    near = np.zeros(len(tiles), dtype=bool)
    north = TILE_NEAR_STATION_METRES / 111195
    order = np.argsort(tiles["latitude"], kind="stable")
    sorted_latitude = tiles["latitude"][order]
    for latitude, longitude in points:
        numbers = order[np.searchsorted(sorted_latitude, latitude - north):np.searchsorted(sorted_latitude, latitude + north)]
        x = (tiles["longitude"][numbers] - longitude) * math.cos(math.radians(latitude))
        near[numbers[(x * x + (tiles["latitude"][numbers] - latitude) ** 2) <= north * north]] = True
    # An ordinary list names the nearest train station however far it is. Where one abroad may be nearer, the tile takes part too.
    listed = coarse_lists(first_plain)
    assert np.array_equal(listed["h3"], tiles["h3"]), "the first country's walking tables belong to other tiles"
    to_train = np.full(len(tiles), np.inf)
    is_train = (first["flag"][listed["access_station"]] & np.uint64(1)) > 0
    np.minimum.at(to_train, listed["tile"][is_train], listed["access_seconds"][is_train] * WALKING_METRES_PER_SECOND)
    trains = np.concatenate([second[only_second], first[abroad]])
    trains = trains[(trains["flag"] & np.uint64(1)) > 0]
    trains = trains[on_graph(trains["latitude"], trains["longitude"], INSET_DEGREES)]
    far = np.flatnonzero(~near & (to_train > TILE_NEAR_STATION_METRES) & on_graph(tiles["latitude"], tiles["longitude"], 0.02))
    before = int(near.sum())
    for station in trains:
        x = (tiles["longitude"][far] - station["longitude"]) * np.cos(np.radians(tiles["latitude"][far]))
        near[far[np.hypot(x, tiles["latitude"][far] - station["latitude"]) * 111195 < to_train[far]]] = True
    print(f"{int(near.sum()) - before:,} tiles of the first country farther away, to which a train station abroad may be the nearest")
    chosen = tiles[near]
    children = sorted(int(child, 16) for cell in chosen["h3"].tolist() for child in h3.cell_to_children(h3.int_to_str(cell), 9))
    fine = np.zeros(len(children), dtype=TILE)
    for index, cell in enumerate(children):
        fine[index] = (cell, *h3.cell_to_latlng(h3.int_to_str(cell)))
    own = np.fromfile(f"{tiles_folder}/tiles.bin", dtype=TILE)
    asked = np.arange(len(own))
    if strip_only:
        home = np.setdiff1d(around, link["same_first"])         # also those the first country's file alone has in this country (a ferry quay)
        asked = np.flatnonzero(near_places(own, np.column_stack([first["latitude"][home], first["longitude"][home]]), STRIP_TILE_METRES) & on_graph(own["latitude"], own["longitude"], 0))
        print(f"only a border strip of paths: {len(asked):,} tiles of the country near a station of the first take part")
    # Stations may be a long walk away, those with the ticket above all: where the paths of the whole country came along, all its tiles are asked, as in one built here
    if strip_only and on_graph(own["latitude"], own["longitude"], 0).mean() >= WHOLE_NETWORK:
        asked = np.arange(len(own))
        print("the paths of the whole country are there: all its tiles take part")
    for_ticket = asked
    asked.astype("<i8").tofile(f"{work}/joint_own_tiles.bin")
    for_ticket.astype("<i8").tofile(f"{work}/ticket_own_tiles.bin")
    own[for_ticket].tofile(f"{work}/ticket_tiles.bin")
    np.concatenate([own[asked], chosen, fine]).tofile(f"{work}/joint_tiles.bin")
    print(f"stations: {len(second):,} of the neighbour, joint {len(around) + len(only_second):,}; tiles: {len(own):,} of the neighbour, {len(chosen):,} coarse and {len(fine):,} fine ones of the first country near its stations")
    sys.exit()


def covered_days(kind_number, kind):
    """The stations at which one can board or leave a covered trip on this kind of day, as bits: (first country's, second's).
    What prep/link_countries.py replaces or takes out of the ticket counts as it does in the page (web/countries.js)."""
    joined = read_container(f"{link_folder}/link-{kind}.bin")[1]
    served = [np.zeros(len(first), dtype=np.uint64), np.zeros(len(second), dtype=np.uint64)]
    bit = np.uint64(1 << kind_number)
    for side, (stations_path, replaced) in enumerate(((first_stations, "replaced_first"), (second_stations, "replaced_second"))):
        folder = os.path.dirname(stations_path)
        hops = np.fromfile(f"{folder}/hops-{kind}.bin", dtype="<i4", offset=32).reshape(-1, 6)
        streams = read_container(f"{folder}/service-day-{kind}.raw.bin")[1]
        covered = streams["hop_deutschlandticket"] > 0 if "hop_deutschlandticket" in streams else streams["trip_deutschlandticket"][hops[:, 4]] > 0
        keep = (hops[:, 5] > 0) & covered & ~np.isin(hops[:, 4], joined[replaced])
        if side == 0:
            starts = np.r_[0, np.cumsum(np.bincount(hops[:, 4]))[:-1]]
            keep[starts[joined["uncovered_first_trip"]] + joined["uncovered_first_hop"]] = False
        served[side][np.unique(hops[keep][:, :2])] |= bit
    changes, hop = dict(zip(joined["mismatch_hop"].tolist(), joined["mismatch_station"].tolist())), 0
    for trip, count in enumerate(joined["trip_hops"].tolist()):
        station = int(joined["trip_first_station"][trip])
        for _ in range(count):
            station, target = changes.get(hop, station), int(joined["hop_arrival_station"][hop])
            if joined["hop_flags"][hop] and joined["hop_deutschlandticket"][hop]:
                for code in (station, target):
                    served[0 if code >= 0 else 1][code if code >= 0 else -code - 1] |= bit
            station, hop = target, hop + 1
    return served


if mode == "ticket-prepare":
    records, days = np.concatenate([first[around], second[only_second]]), [np.zeros(len(first), dtype=np.uint64), np.zeros(len(second), dtype=np.uint64)]
    for number, kind in enumerate(("weekday", "friday", "saturday", "sunday")):
        for side, served in enumerate(covered_days(number, kind)):
            days[side] |= served
    np.bitwise_or.at(days[0], link["same_first"], days[1][link["same_second"]])
    train = np.zeros(len(first), dtype=np.uint64)
    np.bitwise_or.at(train, link["same_first"], second["flag"][link["same_second"]] & np.uint64(1))
    records["flag"] = np.r_[(first["flag"][around] | train[around]) & np.uint64(1) | days[0][around] << np.uint64(5), second["flag"][only_second] & np.uint64(1) | days[1][only_second] << np.uint64(5)]
    records.tofile(f"{work}/ticket_stations.bin")
    print(f"served with the ticket: {int((days[1][only_second] > 0).sum()):,} stations of the neighbour alone, {int((days[0][around] > 0).sum()):,} of the first country or shared")
    sys.exit()


if mode == "ticket-finish":
    counts = json.load(open(f"{tiles_folder}/counts.json"))
    cells, own_count = np.fromfile(f"{tiles_folder}/tiles.bin", dtype=TILE)["h3"], counts["coarse"] + counts["fine"]
    canonical = np.where(same >= 0, same, -np.arange(len(second)) - 1)
    pair = lambda a, b: (a.astype(np.int64) + 2**21) * 2**22 + b.astype(np.int64) + 2**21
    own, joint = read_all(f"{work}/own"), read_joint()
    assert np.array_equal(own["h3"], cells)
    known = np.r_[pair(own["tile"], canonical[own["access_station"]]), pair(joint["tile"], joint_codes[joint["access_station"]])]
    tile, station, seconds, kind = np.fromfile(f"{work}/ticket/ticket.bin", dtype="<u4").reshape(-1, 4).T
    tile = np.fromfile(f"{work}/ticket_own_tiles.bin", dtype="<i8")[tile]
    codes = joint_codes[station]
    new = ~np.isin(pair(tile, codes), known)
    # A covered train station more than about two hours' walk away counts only where the list has no covered station:
    # otherwise "D-Ticket only" could be faster than "All connections", as in the north of Luxembourg.
    days = np.fromfile(f"{work}/ticket_stations.bin", dtype=STATION)["flag"] >> np.uint64(5)
    day_of = dict(zip(joint_codes.tolist(), days.tolist()))
    known_tile, known_code = known // 2**22 - 2**21, known % 2**22 - 2**21
    found = np.zeros(own_count, dtype=np.uint8)
    of_own = known_tile < own_count
    np.bitwise_or.at(found, known_tile[of_own], np.array([day_of.get(code, 0) for code in known_code[of_own].tolist()], dtype=np.uint8))
    new &= ~((kind == 4) & (seconds > 7500) & (found[tile] == 15))
    print(f"ticket: {len(tile):,} walks to covered stations, {int(new.sum()):,} of them not in the lists yet; longest {seconds.max(initial=0) / 3600:.1f} h; {own_count - len(np.unique(tile)):,} of {own_count:,} tiles without any")
    tile, codes, seconds = tile[new].astype(np.int64), codes[new], seconds[new]
    # The page puts a country's tiles in the order of the hexagon tree (web/tiles.js: treePosition); the lists stand in that
    # order, for the coarse tiles alone and for the fine ones together with the coarse ones that are not split.
    position = (cells & np.uint64((1 << 52) - 1)) >> np.uint64(18)
    is_split = np.isin(cells[:counts["coarse"]], [int(h3.cell_to_parent(h3.int_to_str(cell), 8), 16) for cell in cells[counts["coarse"]::7].tolist()])
    for name, chosen in (("coarse", np.arange(counts["coarse"])), ("fine", np.r_[np.flatnonzero(~is_split), np.arange(counts["coarse"], own_count)])):
        chosen = chosen[np.argsort(position[chosen], kind="stable")]
        place = np.full(own_count, -1, dtype=np.int64)
        place[chosen] = np.arange(len(chosen))
        entries = np.flatnonzero(place[tile] >= 0)
        entries = entries[np.lexsort((seconds[entries], place[tile[entries]]))]
        size = write_container(f"{link_folder}/link-ticket-{name}.bin", "link-ticket", {
            "entry_counts": np.bincount(place[tile[entries]], minlength=len(chosen)).astype("<u2"), "access_stations": codes[entries].astype("<i4"), "access_seconds": seconds[entries].astype("<u4")}, True)
        print(f"ticket lists, {name}: {len(chosen):,} tiles, {len(entries):,} entries, {size / 1e6:.1f} MB")
    sys.exit()

os.makedirs(output, exist_ok=True)
os.makedirs(link_folder, exist_ok=True)
own, joint, counts = read_all(f"{work}/own"), read_joint(), json.load(open(f"{tiles_folder}/counts.json"))
population = np.fromfile(f"{tiles_folder}/population.bin", dtype="<u4")
summary = {"counts": counts, "least_residents": counts["least_residents"], "groups": {}}
for name, start, count in (("coarse", 0, counts["coarse"]), ("split", counts["coarse"], counts["fine"])):
    group = {"tiles": count, "access_entries": 0, "parts": []}
    for low in range(start, start + count, TILES_PER_PART):
        high = min(low + TILES_PER_PART, start + count)
        entries = slice(own["offsets"][low], own["offsets"][high])
        cells = own["h3"][low:high]
        file = f"{name}-{len(group['parts']):03d}.bin"
        size = write_container(f"{output}/{file}", "tiles", {
            "h3_low": (cells & np.uint64(0xFFFFFFFF)).astype("<u4"), "h3_high": (cells >> np.uint64(32)).astype("<u4"),
            "latitude_e7": own["latitude_e7"][low:high], "longitude_e7": own["longitude_e7"][low:high],
            "access_offsets": (own["offsets"][low:high + 1] - own["offsets"][low]).astype("<u4"),
            "access_stations": own["access_station"][entries].astype("<i4"), "access_seconds": own["access_seconds"][entries],
            "population": population[low:high]}, True)
        group["parts"].append({"file": file, "tiles": high - low, "access_entries": int(entries.stop - entries.start), "bytes": size})
        group["access_entries"] += int(entries.stop - entries.start)
    summary["groups"][name] = group
paths = read_footpaths(f"{work}/own/station_footpaths.bin")
write_container(f"{output}/footpaths.bin", "footpaths", {"footpath_offsets": paths["footpath_offsets"], "footpath_targets": paths["footpath_station"].astype("<i4"),
                "footpath_seconds": paths["footpath_seconds"]}, True, station_count=len(second))
json.dump(summary, open(f"{output}/tiles.json", "w"), indent=1)

canonical = np.where(same >= 0, same, -np.arange(len(second)) - 1)
pair = lambda a, b: (a.astype(np.int64) + 2**21) * 2**22 + b.astype(np.int64) + 2**21


def much_shorter(pairs, seconds, listed_pairs, listed_seconds):
    """Which walks are in the lists already, but more than a minute longer there."""
    order = np.lexsort((listed_seconds, listed_pairs))
    listed_pairs, listed_seconds = listed_pairs[order], listed_seconds[order].astype(np.int64)
    if not len(listed_pairs):
        return np.zeros(len(pairs), dtype=bool)
    place = np.minimum(np.searchsorted(listed_pairs, pairs), len(listed_pairs) - 1)       # the first one: the shortest
    return (listed_pairs[place] == pairs) & (seconds.astype(np.int64) + 60 < listed_seconds[place])


# more stations for tiles
own_count = counts["coarse"] + counts["fine"]
codes = joint_codes[joint["access_station"]]
is_own_tile = joint["tile"] < own_count
known_own = pair(own["tile"], canonical[own["access_station"]])
fit = fit_for_link(joint)
more = fit & is_own_tile & ~np.isin(pair(joint["tile"], codes), known_own)
# A country delivered finished was built with care for its small islands, which the joint run does not take: what it says about walks between
# its own stations stands, and only the stations that the first country alone has are news.
only_first = lambda codes: (codes >= 0) & ~matched_first[np.maximum(codes, 0)]
# For the first country's tiles only stations it does not have, or beyond its border, are news: its own lists stand.
from country_outlines import mark_countries

at_home = mark_countries(f"home={first_land}", first["latitude"], first["longitude"]) == "home"
second_at_home = mark_countries(f"home={first_land}", second["latitude"], second["longitude"]) == "home"
# The same for stations inside a third country whose paths came along (link_pair.sh): Clervaux and Troisvierges in Belgium's timetable lie in Luxembourg
if third_lands := os.environ.get("THIRD_LANDS", ""):
    first_known_less, second_known_less = (at | (mark_countries(third_lands, side["latitude"], side["longitude"]) != "") for at, side in ((at_home, first), (second_at_home, second)))
else:
    first_known_less, second_known_less = at_home, second_at_home
# Its word does not count either for stations inside the first country, also those that both timetables have: there it knew no paths
# (Bad Bentheim, 16 minutes from Dutch tiles; the two halves of Köln Messe/Deutz).
# Nor for a stop of its own that the first country's timetable serves too: its lists were chosen by its own lines (Glanerbrug with the German trains,
# Maldingen with a bus of Luxembourg's timetable). Such a walk only comes on top where the joint run chose it and the list does not have the stop.
served_by_first = np.zeros(len(first), dtype=bool)
served_by_first[link["same_first"]] = first["flag"][link["same_first"]] & np.uint64(31) > 0
unknown_to_it = lambda codes: only_first(codes) | (codes >= 0) & served_by_first[np.maximum(codes, 0)] | np.where(codes >= 0, first_known_less[np.maximum(codes, 0)], second_known_less[np.maximum(-codes - 1, 0)])
if strip_only:
    more &= unknown_to_it(codes)
more |= fit & is_own_tile & much_shorter(pair(joint["tile"], codes), joint["access_seconds"], known_own, own["access_seconds"])       # the stop of the first country's file stands nearer
beyond = np.where(joint_codes >= 0, ~at_home[np.maximum(joint_codes, 0)], True)
known_first = coarse_lists(first_plain)
first_tile_number = np.searchsorted(known_first["h3"], joint["h3"])       # per row of the joint run
first_tile_number[first_tile_number == len(known_first["h3"])] = 0
is_coarse_first = known_first["h3"][first_tile_number] == joint["h3"]
listed = pair(known_first["tile"], known_first["access_station"])
# a fine tile's own list is not looked up: a station named twice does no harm, the shorter walk counts
news = fit & ~is_own_tile & beyond[joint["access_station"]] & ~(is_coarse_first[joint["row"]] & (codes >= 0) & np.isin(pair(first_tile_number[joint["row"]], codes), listed))
chosen = np.flatnonzero(more | news)
cells = joint["h3"][joint["row"][chosen]]
order = np.lexsort((np.arange(len(chosen)), cells))
chosen, cells = chosen[order], cells[order]
tiles, tile_starts = np.unique(cells, return_index=True)
write_container(f"{link_folder}/link-tiles.bin", "link-tiles", {
    "h3_low": (tiles & np.uint64(0xFFFFFFFF)).astype("<u4"), "h3_high": (tiles >> np.uint64(32)).astype("<u4"),
    "access_offsets": np.r_[tile_starts, len(chosen)].astype("<u4"), "access_stations": codes[chosen].astype("<i4"), "access_seconds": joint["access_seconds"][chosen]}, True)

# more footpaths
joint_paths, first_paths = read_footpaths(f"{work}/joint/station_footpaths.bin"), read_footpaths(f"{first_plain}/station_footpaths.bin")
ends = lambda table: (np.repeat(np.arange(len(table["footpath_offsets"]) - 1), np.diff(table["footpath_offsets"].astype(np.int64))), table["footpath_station"].astype(np.int64))
source, target = (joint_codes[side] for side in ends(joint_paths))
own_source, own_target = (canonical[side] for side in ends(paths))
first_source, first_target = ends(first_paths)
both_home = (source >= 0) & (target >= 0) & at_home[np.maximum(source, 0)] & at_home[np.maximum(target, 0)]
listed_pairs = np.r_[pair(own_source, own_target), pair(first_source, first_target)]
new = ~both_home & ~np.isin(pair(source, target), listed_pairs)
if strip_only:
    new &= unknown_to_it(source) | unknown_to_it(target)
# A stop of both may stand elsewhere in each file, and the first country's file only estimates walks abroad: a walk that is clearly shorter
# than the listed one comes along, the page takes the shorter (Kroměříž's bus station: 3 instead of 10 minutes).
new |= ~both_home & much_shorter(pair(source, target), joint_paths["footpath_seconds"], listed_pairs, np.r_[paths["footpath_seconds"], first_paths["footpath_seconds"]])
write_container(f"{link_folder}/link-footpaths.bin", "link-footpaths", {
    "source": source[new].astype("<i4"), "target": target[new].astype("<i4"), "seconds": joint_paths["footpath_seconds"][new]}, True)
add_apart_walks(link_folder)
print(json.dumps(summary, indent=1))
print(f"link: {int(more.sum()):,} more stations for the neighbour's tiles, {int(news.sum()):,} for the first country's; {len(tiles):,} tiles in all; {int(new.sum()):,} more footpaths (directed)")
