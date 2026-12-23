"""Helper of missing_stops_link.sh: the walks of the tiles along a border as inputs for missing_stops.c, and what was found into the link.

  python3 -I walking/missing_stops_link.py prepare <first tiles> <second tiles> <link folder> <walk folder> <work folder> <rounds> <places> <seed>
  python3 -I walking/missing_stops_link.py ways <the same first five> <walk graph folder> [<land.geojson>,<land.geojson>,...]
  python3 -I walking/missing_stops_link.py ask|add <the same first five>

prepare  tiles.bin: the tiles of the run "joint" that the countries really have, with their own walks and the link's; behind them the random places
ways     the places get no ways to neighbours: they only stand for themselves. With outlines of all land around: which tiles are joined to their path across
         the sea (stricter than pack_own_tables.py, which lets the first 500 m pass: a small island must not get the stops of the next shore); they get no walks
ask      the page's station numbers in wanted.bin become those of the run "joint"
add      the walks found go into link-tiles.bin
"""
import glob
import json
import os
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.join(HERE, "..", "prep"))
from container import read_container, write_container

TILE = np.dtype([("h3", "<u8"), ("latitude", "<f8"), ("longitude", "<f8")])
NONE, WAYS, METRES_PER_SECOND, TOO_LONG, CHECK_PLACES = 0xFFFFFFFF, 10, 4.8 / 3.6, 65535, 12
mode, first_tiles, second_tiles, link, walk, work = sys.argv[1:7]
canonical = read_container(f"{work}/canonical.bin")[1]["canonical"].astype(np.int64)
codes = np.fromfile(f"{walk}/joint_codes.bin", dtype="<i8")          # per station of the run "joint": its number in the link's files
first_count = int(read_container(f"{work}/canonical.bin")[1]["canonical"].shape[0]) - int(os.path.getsize(f"{walk}/own_stations.bin") // 24)
page_number = lambda code: canonical[np.where(code >= 0, code, first_count - code - 1)]
wide = lambda streams: streams["h3_low"].astype(np.uint64) | streams["h3_high"].astype(np.uint64) << np.uint64(32)


def lists_of(streams, station):
    return np.repeat(np.arange(len(streams["h3_low"])), np.diff(streams["access_offsets"].astype(np.int64))), station, streams["access_seconds"].astype(np.int64)


def write_inputs():
    """tiles.bin from the tiles' own walks (own.npz) and the link as it is now."""
    own = np.load(f"{work}/own.npz")
    streams = read_container(f"{link}/link-tiles.bin")[1]
    row, station, seconds = lists_of(streams, page_number(streams["access_stations"].astype(np.int64)))
    order = np.argsort(own["h3"], kind="stable")
    ordered = own["h3"][order]
    parts = [(own["tile"], own["station"], own["seconds"])]
    cells = wide(streams)[row]
    low, high = np.searchsorted(ordered, cells), np.searchsorted(ordered, cells, side="right")          # a place may stand there a second time
    for more in range(int((high - low).max(initial=0))):
        here = low + more < high
        parts.append((order[low[here] + more], station[here], seconds[here]))
    tile, station, seconds = (np.concatenate(values) for values in zip(*parts))
    order = np.lexsort((station, seconds, tile))
    tile, station, seconds = tile[order], station[order], seconds[order]
    write_container(f"{work}/tiles.bin", "tiles", {"latitude_e7": own["latitude"], "longitude_e7": own["longitude"], "access_offsets": np.r_[0, np.cumsum(np.bincount(tile, minlength=len(own["h3"])))].astype("<u4"),
                    "access_stations": station.astype("<i4"), "access_seconds": seconds.astype("<u2")}, False)
    return len(tile)


if mode == "prepare":
    rounds, places, seed = map(int, sys.argv[7:10])
    cells, latitude, longitude, people, tile, station, seconds, tiles = [], [], [], [], [], [], [], 0
    for folder, offset in ((first_tiles, 0), (second_tiles, first_count)):
        for path in sorted(glob.glob(f"{folder}/coarse-*.bin")) + sorted(glob.glob(f"{folder}/split-*.bin")):
            streams = read_container(path)[1]
            own = lists_of(streams, canonical[offset + streams["access_stations"].astype(np.int64)])
            tile.append(own[0] + tiles), station.append(own[1]), seconds.append(own[2])
            cells.append(wide(streams)), latitude.append(streams["latitude_e7"]), longitude.append(streams["longitude_e7"])
            people.append(streams["population"] if "population" in streams else np.zeros(len(streams["h3_low"]), dtype="<u4"))          # Germany's large tiles come without
            tiles += len(streams["h3_low"])
    cells, latitude, longitude, people, tile, station, seconds = map(np.concatenate, (cells, latitude, longitude, people, tile, station, seconds))
    fine = cells[(cells >> np.uint64(52) & np.uint64(15)) == 9]
    parents = np.unique((fine & ~(np.uint64(15) << np.uint64(52))) | (np.uint64(8) << np.uint64(52)) | (np.uint64(7) << np.uint64(18)))
    people = np.where(np.isin(cells, parents), 0, people)               # nobody counts twice
    here = np.flatnonzero(np.isin(cells, np.fromfile(f"{walk}/joint_tiles.bin", dtype=TILE)["h3"]))
    if not len(here) or not people[here].sum():
        sys.exit("no residents along this border: nothing to look for")
    # Places by turns along the border and anywhere in both countries, mostly where people live. Two of a kind follow each other: one for each kind of day.
    draw, chosen = np.random.default_rng(seed), []
    share = people / people.sum()
    for at in range(rounds * places + CHECK_PLACES):
        near = at % 4 < 2
        chosen.append(draw.choice(here) if near and at % 8 >= 4 else draw.choice(here, p=people[here] / people[here].sum()) if near else draw.choice(len(cells), p=share))
    rows = np.r_[here, np.array(chosen)]
    for number in range(rounds + 1):
        first = len(here) + number * places
        np.arange(first, first + (places if number < rounds else CHECK_PLACES), dtype="<i4").tofile(f"{work}/places-{number + 1 if number < rounds else 'check'}.bin")
    np.r_[people[here], np.zeros(len(chosen), dtype=np.int64)].astype("<u4").tofile(f"{work}/residents.bin")
    starts = np.r_[0, np.cumsum(np.bincount(tile, minlength=len(cells)))]
    lengths = np.diff(starts)[rows]
    entries = np.repeat(starts[rows] - np.r_[0, np.cumsum(lengths)[:-1]], lengths) + np.arange(lengths.sum())          # the walks stand in the order of the tiles
    np.savez(f"{work}/own.npz", h3=cells[rows], latitude=latitude[rows], longitude=longitude[rows], tile=np.repeat(np.arange(len(rows)), lengths), station=station[entries], seconds=seconds[entries])
    asked = np.zeros(len(here), dtype=TILE)
    asked["h3"], asked["latitude"], asked["longitude"] = cells[here], latitude[here] / 1e7, longitude[here] / 1e7
    asked.tofile(f"{work}/asked_tiles.bin")
    print(f"{len(here):,} tiles along the border with {int(people[here].sum()):,} residents, {write_inputs():,} walks with those of the places")
elif mode == "ways":
    here, tiles = os.path.getsize(f"{work}/asked_tiles.bin") // TILE.itemsize, os.path.getsize(f"{work}/residents.bin") // 4
    data = np.fromfile(f"{work}/tile_ways.bin", dtype="<u4")
    assert len(data) == here * (1 + 2 * WAYS)
    asked = np.fromfile(f"{work}/asked_tiles.bin", dtype=TILE)["h3"]
    before = np.fromfile(f"{walk}/joint_tiles.bin", dtype=TILE)["h3"]
    order = np.argsort(before)
    at = order[np.minimum(np.searchsorted(before, asked, sorter=order), len(before) - 1)]
    known = before[at] == asked
    if (np.fromfile(f"{walk}/joint/tile_nodes.bin", dtype="<u4")[at] != np.fromfile(f"{work}/tile_nodes.bin", dtype="<u4"))[known].any():
        sys.exit("STOPPED: the joint run joined tiles to the paths in another way, see WALK_OPTIONS")
    over = np.zeros(here, dtype=bool)
    if len(sys.argv) > 8:
        import shapely
        from sea_walks import SEA_METRES, over_the_sea, small_pieces

        tree = shapely.STRtree([piece for path in sys.argv[8].split(",") for piece in small_pieces(shapely.from_geojson(json.dumps(json.load(open(path))["geometry"])))])
        asked, node = np.fromfile(f"{work}/asked_tiles.bin", dtype=TILE), np.fromfile(f"{work}/tile_nodes.bin", dtype="<u4")
        far = np.flatnonzero((node != NONE) & (data[:here] > 100 * SEA_METRES))
        at = np.array(np.memmap(f"{sys.argv[7]}/node_latitude_longitude.bin", dtype="<i4", mode="r").reshape(-1, 2)[node[far]]) / 1e7
        over[far] = over_the_sea(tree, None, asked["latitude"][far], asked["longitude"][far], at[:, 0], at[:, 1])
        print(f"{int(over.sum()):,} tiles are joined to their path across the sea: no walks for them")
    over.tofile(f"{work}/over_the_sea.bin")
    np.concatenate([data[:here], np.zeros(tiles - here, dtype="<u4"), data[here:], np.full((tiles - here) * 2 * WAYS, NONE, dtype="<u4")]).tofile(f"{work}/tile_ways.bin")
elif mode == "ask":
    number = np.full(len(canonical), -1, dtype=np.int64)
    number[page_number(codes)] = np.arange(len(codes))
    wanted = np.fromfile(f"{work}/wanted.bin", dtype="<u4").reshape(-1, 2).astype(np.int64)
    station = number[wanted[:, 1]]
    known = station >= 0
    np.column_stack([wanted[known, 0], station[known]]).astype("<u4").tofile(f"{work}/wanted.bin")
    if not known.all():
        print(f"{int((~known).sum()):,} wanted stops lie outside the paths along the border")
elif mode == "add":
    wanted, centimetres = np.fromfile(f"{work}/wanted.bin", dtype="<u4").reshape(-1, 2), np.fromfile(f"{work}/walks_wanted.bin", dtype="<u4")
    walk_seconds = np.ceil(centimetres / 100 / METRES_PER_SECOND).astype(np.int64)
    usable = (centimetres != NONE) & (walk_seconds < TOO_LONG)
    usable &= ~np.fromfile(f"{work}/over_the_sea.bin", dtype=bool)[wanted[:, 0]]
    header, streams = read_container(f"{link}/link-tiles.bin")
    row, code, seconds = lists_of(streams, streams["access_stations"].astype(np.int64))
    cells = np.r_[wide(streams)[row], np.fromfile(f"{work}/asked_tiles.bin", dtype=TILE)["h3"][wanted[usable, 0]]]
    code, seconds = np.r_[code, codes[wanted[usable, 1]]], np.r_[seconds, walk_seconds[usable]]
    order = np.lexsort((np.arange(len(cells)), cells))
    tiles, starts = np.unique(cells[order], return_index=True)
    write_container(f"{link}/link-tiles.bin", header["content"], {
        "h3_low": (tiles & np.uint64(0xFFFFFFFF)).astype("<u4"), "h3_high": (tiles >> np.uint64(32)).astype("<u4"), "access_offsets": np.r_[starts, len(order)].astype("<u4"),
        "access_stations": code[order].astype("<i4"), "access_seconds": seconds[order].astype("<u2")}, True)
    write_inputs()
    print(f"{int(usable.sum()):,} walks added, {int((~usable).sum()):,} wanted ones left out; {len(order):,} walks in the link now")
