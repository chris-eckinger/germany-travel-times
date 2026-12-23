"""Helper of missing_stops.sh: turns walking tables into inputs for the engine, and adds the walks that were found.

  python3 -I walking/missing_stops.py prepare <built folder> <plain tables> <population.bin> <work folder>
  python3 -I walking/missing_stops.py add <plain tables> <work folder>

An added walk has the kind 64 in access_kind. "add" writes the tables in place and the inputs anew.
"""
import glob
import json
import os
import struct
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.join(HERE, "..", "prep"))
from container import read_container, write_container
from read_tables import read_footpaths, read_tiles_part

MISSING, NOT_ON_THE_NETWORK, METRES_PER_SECOND = 64, 0xFFFFFFFF, 4.8 / 3.6
TOO_LONG = 65535          # seconds are stored in 16 bits; pack_own_tables.py leaves such walks out


def write_inputs(plain, work):
    parts = [read_tiles_part(path) for path in sorted(glob.glob(f"{plain}/tiles-*.bin"))]
    joined = {name: np.concatenate([part[name] for part in parts]) for name in ("latitude_e7", "longitude_e7", "access_station", "access_seconds")}
    lengths = np.concatenate([np.diff(part["access_offsets"].astype(np.int64)) for part in parts])
    write_container(f"{work}/tiles.bin", "tiles", {
        "latitude_e7": joined["latitude_e7"], "longitude_e7": joined["longitude_e7"], "access_offsets": np.concatenate([[0], np.cumsum(lengths)]).astype("<u4"),
        "access_stations": joined["access_station"].astype("<i4"), "access_seconds": joined["access_seconds"]}, False)
    return len(lengths), int(lengths.sum())


def prepare(built, plain, population, work):
    os.makedirs(work, exist_ok=True)
    for name in ("stations", "service-day-weekday", "service-day-friday", "service-day-saturday", "service-day-sunday"):
        path = f"{built}/{name}.raw.bin" if os.path.exists(f"{built}/{name}.raw.bin") else f"{built}/{name}.bin"
        write_container(f"{work}/{name.replace('service-day-', '')}.bin", "export", read_container(path)[1], False)
    paths = read_footpaths(f"{plain}/station_footpaths.bin")
    write_container(f"{work}/footpaths.bin", "footpaths", {
        "footpath_offsets": paths["footpath_offsets"], "footpath_targets": paths["footpath_station"].astype("<i4"), "footpath_seconds": paths["footpath_seconds"]}, False)
    residents = np.fromfile(population, dtype="<u4")
    tiles, walks = write_inputs(plain, work)
    if len(residents) != tiles:
        sys.exit(f"STOPPED: {population} has {len(residents)} tiles, the tables have {tiles}")
    # A country's list holds the coarse tiles that are split beside their seven fine ones: nobody may count twice.
    cells = np.concatenate([read_tiles_part(path)["h3"] for path in sorted(glob.glob(f"{plain}/tiles-*.bin"))])
    fine = cells[(cells >> np.uint64(52) & np.uint64(15)) == 9]
    parents = np.unique((fine & ~(np.uint64(15) << np.uint64(52))) | (np.uint64(8) << np.uint64(52)) | (np.uint64(7) << np.uint64(18)))
    residents = np.where(np.isin(cells, parents), 0, residents).astype("<u4")
    residents.tofile(f"{work}/residents.bin")
    print(f"{tiles:,} tiles with {int(residents.sum()):,} residents, {walks:,} walks")


def add(plain, work):
    pairs = np.fromfile(f"{work}/wanted.bin", dtype="<u4").reshape(-1, 2).astype(np.int64)
    centimetres = np.fromfile(f"{work}/walks_wanted.bin", dtype="<u4")
    assert len(pairs) == len(centimetres)
    seconds = np.ceil(centimetres / 100 / METRES_PER_SECOND).astype(np.int64)
    usable = (centimetres != NOT_ON_THE_NETWORK) & (seconds < TOO_LONG)
    pairs, seconds, first_tile = pairs[usable], seconds[usable], 0
    for path in sorted(glob.glob(f"{plain}/tiles-*.bin")):
        part = read_tiles_part(path)
        tiles = len(part["h3"])
        here = (pairs[:, 0] >= first_tile) & (pairs[:, 0] < first_tile + tiles)
        tile = np.concatenate([np.repeat(np.arange(tiles), np.diff(part["access_offsets"].astype(np.int64))), pairs[here, 0] - first_tile])
        station = np.concatenate([part["access_station"].astype(np.int64), pairs[here, 1]])
        walk = np.concatenate([part["access_seconds"].astype(np.int64), seconds[here]])
        kind = np.concatenate([part["access_kind"], np.full(int(here.sum()), MISSING, dtype=np.uint8)])
        order = np.lexsort((station, walk, tile))
        offsets = np.concatenate([[0], np.cumsum(np.bincount(tile, minlength=tiles))])
        columns = (part["h3"], part["latitude_e7"], part["longitude_e7"], offsets.astype("<u4"), station[order].astype("<u4"), walk[order].astype("<u2"),
                   part["snap_metres"], kind[order], part["flags"])
        with open(path + ".new", "wb") as handle:
            handle.write(struct.pack("<4sIII", b"WTIL", 1, tiles, len(order)))
            for column in columns:
                handle.write(column.tobytes())
        os.replace(path + ".new", path)
        first_tile += tiles
    tiles, walks = write_inputs(plain, work)
    summary = json.load(open(f"{plain}/summary.json"))
    summary["access_entries"] = walks
    summary["missing_stops_added"] = summary.get("missing_stops_added", 0) + len(pairs)
    json.dump(summary, open(f"{plain}/summary.json", "w"), indent=1)
    print(f"{len(pairs):,} walks added, {int((~usable).sum()):,} wanted ones left out (no way on the path map, or 18 hours and more); {walks:,} walks now")


{"prepare": prepare, "add": add}[sys.argv[1]](*sys.argv[2:])
