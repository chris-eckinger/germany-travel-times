"""The additional set "paris-lyon" beside France (countries/france.md, "Additional set"): files of their own, never joined with France's.

  python3 -I prep/france_set.py tiles <set's own_stations.bin> <France's stations.bin> <France's tiles folder> <tiles.bin of France> <output tiles.bin> <output numbers.npy>
  python3 -I prep/france_set.py finish <set's built folder> <set's walking tables> <numbers.npy> <France's stations.bin> <France's tiles folder> <index.json> <output folder>
  python3 -I prep/france_set.py stops <France's own_stations.bin> <set's own_stations.bin> <tiles.bin> <output folder>
  python3 -I prep/france_set.py changes <station_footpaths.bin of both together> <France's stations.bin> <set folder>

tiles: the tiles for which a stop of the set can matter: within 4 km (the farthest a stop is chosen by line, walking/README.md), or nearer than the
third stop of France on some kind of day, or nearer than France's nearest train station. A straight line is never longer than the path, so nothing is lost.
finish: keeps, by the same rule but with the real walks, what matters, and every stop chosen by line (France's own files stay as they are) and writes the set.
Straight-line stand-ins and walks of 18.2 hours or more are left out.
stops, changes: the walks on real paths (up to 500 m, up to 1 km where a line needs them) between a stop of the set and a stop of France, numbers and seconds only. "stops" puts
the stops of both and their lines into one list, France's first, with a single tile, since build_walking_tables wants one; "changes" keeps the walks between the two.
"""
import glob
import gzip
import json
import os
import shutil
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, "..", "walking")]
from container import content_hash, read_container, write_container
from read_tables import read_footpaths, read_tiles_part

KINDS = ["weekday", "friday", "saturday", "sunday"]
WITHIN, STRAIGHT_LINE, BY_LINE, NONE = 1, 8, 16 + 32, 65535            # kinds of build_walking_tables; 32 = stops around a point where nobody gets on or off
FAR_SECONDS = 3000                                                    # 4 km at 4.8 km/h
FILES = {"80921": "Paris", "65812": "Lyon"}
MOBILITY = "https://data.grandlyon.com/portail/fr/assets/licences/Licence_mobilites_V_02_2021_EN.pdf"


def france_limits(stations_path, tiles_folder):
    """Per tile: seconds to France's third stop beyond which a stop of the set cannot matter (four kinds of day), and to its nearest train station."""
    stations = read_container(stations_path)[1]
    limits, hashes = [], {"coarse": [], "split": []}
    for group in hashes:
        for part in json.load(open(f"{tiles_folder}/tiles.json"))["groups"][group]["parts"]:
            path = f"{tiles_folder}/{part['file']}"
            hashes[group].append(content_hash(path))
            tiles = read_container(path)[1]
            offsets = tiles["access_offsets"].astype(np.int64)
            tile, station, seconds = np.repeat(np.arange(len(offsets) - 1), np.diff(offsets)), tiles["access_stations"], tiles["access_seconds"].astype(np.int64)
            order = np.lexsort((seconds, tile))
            tile, station, seconds = tile[order], station[order], seconds[order]
            limit = np.full((len(offsets) - 1, 5), NONE, dtype=np.int64)
            for column in range(5):
                counts = stations["train_station"][station] > 0 if column == 4 else (stations["served_days"][station] >> column & 1) > 0
                t, s = tile[counts], seconds[counts]
                place = np.arange(len(t)) - np.searchsorted(t, t)
                chosen = place == (0 if column == 4 else 2)
                limit[t[chosen], column] = s[chosen]
            limits.append(limit)
    return np.concatenate(limits), hashes


if sys.argv[1] == "tiles":
    from scipy.spatial import cKDTree
    own, stations_path, tiles_folder, tiles_path, output, numbers = sys.argv[2:8]
    limit, _ = france_limits(stations_path, tiles_folder)
    tiles = np.fromfile(tiles_path, dtype=[("h3", "<u8"), ("latitude", "<f8"), ("longitude", "<f8")])
    stops = np.fromfile(own, dtype=[("latitude", "<f8"), ("longitude", "<f8"), ("flag", "<u8")])
    assert len(tiles) == len(limit)

    def points(rows):
        a, b = np.radians(rows["latitude"]), np.radians(rows["longitude"])
        return 6_371_000 * np.c_[np.cos(a) * np.cos(b), np.cos(a) * np.sin(b), np.sin(a)]

    wanted = np.zeros(len(tiles), dtype=bool)
    for column in range(5):
        chosen = stops[(stops["flag"] >> np.uint64(0 if column == 4 else column + 1) & np.uint64(1)) > 0]
        metres = cKDTree(points(chosen)).query(points(tiles), workers=4)[0]
        wanted |= metres * 0.995 / (4.8 / 3.6) <= np.maximum(limit[:, column], FAR_SECONDS)
    tiles[wanted].tofile(output)
    np.save(numbers, np.flatnonzero(wanted))
    print(f"{int(wanted.sum()):,} of {len(tiles):,} tiles can need a stop of the set")
    sys.exit()

if sys.argv[1] == "stops":
    os.makedirs(sys.argv[5], exist_ok=True)
    np.concatenate([np.fromfile(path, dtype="V24") for path in sys.argv[2:4]]).tofile(f"{sys.argv[5]}/stations.bin")
    offsets, lines, days, line_count = [np.zeros(1, dtype="<u4")], [], [], 0
    for path in sys.argv[2:4]:                                        # no line belongs to both: the timetables are never joined
        data = np.fromfile(f"{path}.lines", dtype="<u1")
        assert data[:4].tobytes() == b"WLIN"
        version, stops, entries = data[4:16].view("<u4").tolist()
        numbers_of = data[16:16 + 4 * (stops + 1 + entries)].view("<u4")
        offsets.append(numbers_of[1:stops + 1] + offsets[-1][-1])
        lines.append(numbers_of[stops + 1:] + line_count)
        days.append(data[16 + 4 * (stops + 1 + entries):])
        assert len(days[-1]) == entries
        line_count += int(numbers_of[stops + 1:].max()) + 1
    with open(f"{sys.argv[5]}/stations.bin.lines", "wb") as handle:
        offsets, lines = np.concatenate(offsets), np.concatenate(lines)
        handle.write(b"WLIN" + np.array([version, len(offsets) - 1, len(lines)], dtype="<u4").tobytes() + offsets.astype("<u4").tobytes() + lines.astype("<u4").tobytes() + np.concatenate(days).tobytes())
    np.fromfile(sys.argv[4], dtype="V24", count=1).tofile(f"{sys.argv[5]}/tile.bin")
    sys.exit()

if sys.argv[1] == "changes":
    paths, stations_path, output = read_footpaths(sys.argv[2]), *sys.argv[3:5]
    border, own = (read_container(path)[0]["station_count"] for path in (stations_path, f"{output}/stations.bin"))
    offsets = paths["footpath_offsets"].astype(np.int64)
    assert len(offsets) == border + own + 1
    start, finish, seconds = np.repeat(np.arange(border + own), np.diff(offsets)), paths["footpath_station"].astype(np.int64), paths["footpath_seconds"]
    out, back = (start >= border) & (finish < border), (start < border) & (finish >= border)
    pairs = lambda a, b, chosen: sorted(zip(a[chosen].tolist(), b[chosen].tolist(), seconds[chosen].tolist()))
    assert pairs(start, finish, out) == pairs(finish, start, back)      # as long in either direction, so one is stored
    size = write_container(f"{output}/walks-france.bin", "footpaths", {"footpath_offsets": np.append(0, np.cumsum(np.bincount(start[out] - border, minlength=own))).astype("<u4"),
                           "footpath_targets": finish[out].astype("<i4"), "footpath_seconds": seconds[out].astype("<u2")}, True, station_count=own)
    facts = json.load(open(f"{output}/set.json", encoding="utf-8"))
    facts["built_for"]["stations"] = content_hash(stations_path)
    json.dump(facts, open(f"{output}/set.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(f"walks-france.bin: {int(out.sum()):,} pairs, {size:,} bytes")
    sys.exit()

built, walk, numbers, stations_path, tiles_folder, index_path, output = sys.argv[2:9]
shutil.rmtree(output, ignore_errors=True)
os.makedirs(output)
shutil.copy(f"{built}/stations.bin", output)
stations = read_container(f"{built}/stations.bin")[1]
for kind in KINDS:
    header, streams = read_container(f"{built}/service-day-{kind}.bin")
    with gzip.open(f"{built}/trip-facts-{kind}.tsv.gz", "rt", encoding="utf-8") as rows:
        next(rows)
        streams["trip_source"] = np.array([list(FILES).index(row.split(":", 1)[0]) for row in rows], dtype="<u1")
    assert len(streams["trip_source"]) == header["trip_count"] and not streams["trip_deutschlandticket"].any() and not streams["hop_deutschlandticket"].any()
    write_container(f"{output}/service-day-{kind}.bin", "service-day", streams, True, **{name: header[name] for name in ("service_date", "fill_date", "train_date", "station_count", "trip_count", "hop_count")})
    print(kind, dict(zip(FILES.values(), np.bincount(streams["trip_source"]).tolist())))

limit, hashes = france_limits(stations_path, tiles_folder)
parts = [read_tiles_part(path) for path in sorted(glob.glob(f"{walk}/tiles-*.bin"))]
counts = np.concatenate([np.diff(part["access_offsets"].astype(np.int64)) for part in parts])
tile = np.repeat(np.load(numbers), counts)
station, seconds, kinds = (np.concatenate([part[name] for part in parts]) for name in ("access_station", "access_seconds", "access_kind"))
seconds = seconds.astype(np.int64)
real = (kinds & STRAIGHT_LINE == 0) & (seconds < NONE)
matters = kinds & (WITHIN | BY_LINE) > 0
for column in range(5):
    counts_here = stations["train_station"][station] > 0 if column == 4 else (stations["served_days"][station] >> column & 1) > 0
    matters |= counts_here & (seconds < limit[tile, column])
print(f"walks: {len(tile):,} calculated, {int((~real).sum()):,} straight lines or too long, {int((real & ~matters).sum()):,} cannot matter, {int((real & matters).sum()):,} stay")
tile, station, seconds = (values[real & matters] for values in (tile, station, seconds))
coarse = json.load(open(f"{tiles_folder}/tiles.json"))["counts"]["coarse"]
for group, low, high in (("coarse", 0, coarse), ("split", coarse, len(limit))):
    inside = (tile >= low) & (tile < high)
    listed, first = np.unique(tile[inside] - low, return_index=True)
    size = write_container(f"{output}/walks-{group}.bin", "walks", {"tiles": listed.astype("<u4"), "access_offsets": np.append(first, inside.sum()).astype("<u4"),
                           "access_stations": station[inside].astype("<i4"), "access_seconds": seconds[inside].astype("<u2")}, True)
    print(f"walks-{group}.bin: {len(listed):,} tiles, {int(inside.sum()):,} walks, {size:,} bytes")
paths = read_footpaths(f"{walk}/station_footpaths.bin")
write_container(f"{output}/footpaths.bin", "footpaths", {"footpath_offsets": paths["footpath_offsets"], "footpath_targets": paths["footpath_station"].astype("<i4"),
                "footpath_seconds": paths["footpath_seconds"]}, True, station_count=len(paths["footpath_offsets"]) - 1)
index = {entry["resource"]: entry for entry in json.load(open(index_path, encoding="utf-8"))}
sources = [{"publisher": index[file]["publisher"], "database": index[file]["dataset_title"], "url": index[file]["page"], "licence": "Mobility Data Licence (Licence Mobilités)",
            "licence_url": MOBILITY, "updated": index[file]["updated"][:10],
            "notice": f"Contains information from {index[file]['dataset_title']}, currently made available under the terms of the “Mobility Data Licence”."} for file in FILES]
json.dump({"key": "paris-lyon", "country": "france", "name": "Paris and Lyon", "sources": sources,
           "walks_source": {"publisher": "OpenStreetMap contributors", "url": "https://www.openstreetmap.org/copyright", "licence": "ODbL 1.0", "licence_url": "https://opendatacommons.org/licenses/odbl/1-0/"},
           "notes": ["The timetables of Paris and Lyon were changed: double trips are left out, stops are grouped into stations and times are stored as rides between stops. The scripts are public.",
                     "In Paris, Sunday shows the timetable of 17 January 2027, because part of metro line 13 is closed on 10 January."],
           "built_for": hashes}, open(f"{output}/set.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
