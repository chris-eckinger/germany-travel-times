"""The walking paths near a country's land border, packed small, for the walks into the neighbouring country.

  python3 -I walking/border_strip.py pack   <graph folder> <land.geojson> <output file> [<latitude,longitude of a ferry port> ...]
  python3 -I walking/border_strip.py unpack <file> <graph folder>
  python3 -I walking/border_strip.py cells  <strip> <cells file>
  python3 -I walking/border_strip.py renew  <graph folder> <cells file or earlier strip> <output file>

"pack" takes the output of extract_walk_graph and the outline from make_tiles.py and keeps the paths within 25 km of the
land border (the outline without its coast) and of the ports given. "-" instead of the outline: the ports alone, for a country
whose strip would be too large in one file. "north" or "south" instead of a port: only the
border on that side of latitude 46.5. "unpack" writes a folder in the format of
extract_walk_graph again, for merge_walk_graphs.py. "renew" takes from a new graph the paths of exactly the cells (0.02 degrees) that
an earlier strip covers: borders, ports and far stops stay without being listed again; also for Germany's strips (border_strips_of_first.py). "cells" writes
which cells those are into a file of a few kilobytes: the strips are not in the repository, their cells are. Coordinates and lengths are kept exactly; the numbers of the nodes change.
"""
import json
import math
import os
import sys

import numpy as np

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "prep"))
from container import read_container, write_container

KILOMETRES, COAST_METRES, CELL, STEP_DEGREES = 25, 1000, 0.02, 0.02
LIMIT_BYTES = 90_000_000


def points_of(shape):
    """Points along every line of a GeoJSON-like list, at most STEP_DEGREES apart."""
    found = []

    def walk(part):
        if len(part) and isinstance(part[0][0], (int, float)):
            line = np.asarray([point[:2] for point in part], dtype=float)
            for start, end in zip(line, line[1:]):
                pieces = max(1, math.ceil(np.abs(end - start).max() / STEP_DEGREES))
                found.append(start + (end - start) * np.arange(pieces)[:, None] / pieces)
            found.append(line[-1:])
        else:
            for inner in part:
                walk(inner)
    walk(shape)
    return np.concatenate(found) if found else np.zeros((0, 2))


def pack(folder, outline_path, output, ports, part=None):
    import shapely
    outline = json.load(open(outline_path)) if outline_path != "-" else {"features": []}
    shapes = [feature["geometry"] for feature in outline["features"]] if "features" in outline else [outline.get("geometry", outline)]
    border = np.concatenate([np.zeros((0, 2))] + [points_of(shape["coordinates"]) for shape in shapes])
    middle = math.cos(math.radians(border[:, 1].mean() if len(border) else float(ports[0].split(",")[0])))
    scaled = lambda points: shapely.points(points[:, 0] * middle, points[:, 1])
    coast_path = f"{folder}/coastline.json"
    coast = points_of_ways(json.load(open(coast_path))) if os.path.exists(coast_path) else np.zeros((0, 2))
    if len(coast) and len(border):
        _, metres = shapely.STRtree(scaled(coast)).query_nearest(scaled(border), return_distance=True, all_matches=False)
        border = border[metres * 111195 > COAST_METRES]
    if part:
        border = border[border[:, 1] >= 46.5] if part == "north" else border[border[:, 1] < 46.5]
    anchors = np.concatenate([border] + [np.array([[float(port.split(",")[1]), float(port.split(",")[0])]]) for port in ports])
    if not len(anchors):
        sys.exit("no land border and no port: nothing to pack")
    nodes = np.fromfile(f"{folder}/node_latitude_longitude.bin", "<i4").reshape(-1, 2)
    offsets, targets = np.fromfile(f"{folder}/edge_offsets.bin", "<u4"), np.memmap(f"{folder}/edge_targets.bin", "<u4", "r")
    lengths = np.memmap(f"{folder}/edge_centimetres.bin", "<u4", "r")
    key, usable = cell_keys(nodes)
    different, back = np.unique(key, return_inverse=True)
    centres = np.column_stack([(different % 1_000_000 - 100_000 + 0.5) * CELL, (different // 1_000_000 - 100_000 + 0.5) * CELL])
    _, metres = shapely.STRtree(scaled(anchors)).query_nearest(scaled(centres), return_distance=True, all_matches=False)
    half_cell = CELL * 111_195
    write(nodes, offsets, targets, lengths, key, (metres * 111_195 <= KILOMETRES * 1000 + half_cell)[back] & usable, output)


def cell_keys(nodes):
    usable = np.abs(nodes[:, 0].astype(np.int64)) <= 900_000_000
    key = np.empty(len(nodes), dtype=np.int64)
    for at in range(0, len(nodes), 5_000_000):          # in portions: Germany has 81 million nodes
        cells = np.floor(nodes[at:at + 5_000_000] / 1e7 / CELL).astype(np.int64)
        key[at:at + len(cells)] = (cells[:, 0] + 100_000) * 1_000_000 + cells[:, 1] + 100_000
    return key, usable


def cells_of(path):
    streams = read_container(path)[1]
    if "cells" in streams:
        return np.cumsum(streams["cells"].astype(np.int64))
    return np.unique(cell_keys(np.column_stack(places(streams)[:2]))[0])


def renew(folder, earlier, output):
    nodes = np.fromfile(f"{folder}/node_latitude_longitude.bin", "<i4").reshape(-1, 2)
    key, usable = cell_keys(nodes)
    covered = cells_of(earlier)
    found = np.zeros(len(key), dtype=bool)
    for at in range(0, len(key), 5_000_000):
        part = key[at:at + 5_000_000]
        found[at:at + len(part)] = covered[np.minimum(np.searchsorted(covered, part), len(covered) - 1)] == part
    write(nodes, np.fromfile(f"{folder}/edge_offsets.bin", "<u4"), np.memmap(f"{folder}/edge_targets.bin", "<u4", "r"), np.memmap(f"{folder}/edge_centimetres.bin", "<u4", "r"), key, found & usable, output, 99_000_000)


def write(nodes, offsets, targets, lengths, key, kept, output, limit=LIMIT_BYTES):
    chosen = np.flatnonzero(kept)
    chosen = chosen[np.lexsort((nodes[chosen, 1], nodes[chosen, 0], key[chosen]))]          # neighbours get neighbouring numbers
    number = np.full(len(nodes), -1, dtype=np.int64)
    number[chosen] = np.arange(len(chosen))
    first, count = offsets[chosen].astype(np.int64), (offsets[chosen + 1] - offsets[chosen]).astype(np.int64)
    slots = np.repeat(first - np.r_[0, np.cumsum(count)[:-1]], count) + np.arange(count.sum())
    source, target = np.repeat(np.arange(len(chosen)), count), number[targets[slots]]
    keep = target > source
    source, target, metres = source[keep], target[keep], lengths[slots[keep]]
    each = np.bincount(source, minlength=len(chosen))
    split = lambda values: {f"byte{index}": ((values >> (8 * index)) & 255).astype("u1") for index in range(4)}
    zigzag = lambda values: ((values << 1) ^ (values >> 63)).astype(np.uint64)
    streams = {"edges_of_node": each.astype("<u2")}
    assert each.max() < 65536
    for name, values in (("latitude", zigzag(np.diff(nodes[chosen, 0].astype(np.int64), prepend=0))), ("longitude", zigzag(np.diff(nodes[chosen, 1].astype(np.int64), prepend=0))),
                         ("target", (target - source).astype(np.uint64)), ("length", np.asarray(metres).astype(np.uint64))):
        assert (values >> np.uint64(32) == 0).all()
        for part, data in split(values.astype(np.int64)).items():
            streams[f"{name}_{part}"] = data
    size = write_container(output, "border-strip", streams, True)
    print(f"{len(chosen):,} of {len(nodes):,} nodes, {len(source):,} edges, {metres.sum() / 1e5:,.0f} km, {size:,} bytes")
    if size > limit:
        sys.exit(f"larger than {limit / 1e6:.0f} MB: split it")


def points_of_ways(ways):
    """coastline.json as extract_walk_graph writes it."""
    if isinstance(ways, dict):
        ways = ways.get("ways", ways.get("coordinates", ways))
    ways = ways.values() if isinstance(ways, dict) else ways
    lines = [way.get("points", way.get("coordinates", way.get("nodes"))) if isinstance(way, dict) else way for way in ways]
    return points_of(lines) if lines else np.zeros((0, 2))


def places(streams):
    whole = lambda name: sum(streams[f"{name}_byte{index}"].astype(np.int64) << (8 * index) for index in range(4))
    plain = lambda values: (values >> 1) ^ -(values & 1)
    return np.cumsum(plain(whole("latitude"))), np.cumsum(plain(whole("longitude"))), whole


def unpack(path, folder):
    streams = read_container(path)[1]
    latitude, longitude, whole = places(streams)
    a = np.repeat(np.arange(len(latitude)), streams["edges_of_node"])
    b, metres = a + whole("target"), whole("length")
    source, target, both = np.r_[a, b], np.r_[b, a], np.r_[metres, metres]
    order = np.lexsort((target, source))
    os.makedirs(folder, exist_ok=True)
    np.column_stack([latitude, longitude]).astype("<i4").tofile(f"{folder}/node_latitude_longitude.bin")
    np.r_[0, np.cumsum(np.bincount(source, minlength=len(latitude)))].astype("<u4").tofile(f"{folder}/edge_offsets.bin")
    target[order].astype("<u4").tofile(f"{folder}/edge_targets.bin")
    both[order].astype("<u4").tofile(f"{folder}/edge_centimetres.bin")
    json.dump({"extract": os.path.basename(path), "nodes": len(latitude), "undirected_edges": len(a), "total_kilometres": round(metres.sum() / 1e5)}, open(f"{folder}/graph.json", "w"), indent=1)
    print(f"{len(latitude):,} nodes, {len(a):,} edges")


if __name__ == "__main__":
    if sys.argv[1] == "pack":
        parts = [word for word in sys.argv[5:] if word in ("north", "south")]
        pack(sys.argv[2], sys.argv[3], sys.argv[4], [word for word in sys.argv[5:] if word not in parts], *parts)
    elif sys.argv[1] == "cells":
        covered = cells_of(sys.argv[2])
        size = write_container(sys.argv[3], "strip-cells", {"cells": np.diff(covered, prepend=0).astype("<i8")}, True)
        print(f"{len(covered):,} cells, {size:,} bytes")
    elif sys.argv[1] == "renew":
        renew(*sys.argv[2:5])
    else:
        unpack(sys.argv[2], sys.argv[3])
