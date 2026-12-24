"""Prepares the walks of a country that was delivered finished: its own lists stay as they are, only what crosses a border is calculated.

  python3 -I walking/unpack_country.py <country-data/<country>> <data/<country>/work> [<border strip file>]
  python3 -I walking/unpack_country.py --outline <country-data/<country>> <data/<country>/work>       the outline alone

Reads tiles/ (tiles.json, coarse-*.bin, split-*.bin, footpaths.bin), border-strip.bin (or border-strip-*.bin) and the outline of the delivery and writes them in the formats of the
steps before: tiles_on_land/, walk/own/, tiles_coarse.bin, land.geojson and walk_graph/ (only the paths near the border; the file strip_only in it tells
link_walking.py so). A country with several strips (France: north, south, ports) names the one its joined neighbours lie at. After this build_country.sh <country> walking ticket works as for any country, without its OpenStreetMap file.
"""
import glob
import json
import os
import shutil
import struct
import subprocess
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "prep"))
from container import read_container

TILE = np.dtype([("h3", "<u8"), ("latitude", "<f8"), ("longitude", "<f8")])
only_outline = "--outline" in sys.argv
delivered, work = [word for word in sys.argv[1:] if word != "--outline"][:2]


def unpack_outline():
    """The outline, rounded for the delivery, so that some shores cross themselves: made valid again."""
    outline = next((path for path in (f"{delivered}/land.geojson", f"{delivered}/land.geojson.gz") if os.path.exists(path)), None)
    if not outline:
        return
    import gzip
    import shapely
    with (gzip.open(outline, "rt") if outline.endswith(".gz") else open(outline)) as handle:
        land = json.load(handle)
    pieces = shapely.get_parts(shapely.from_geojson(json.dumps(land["geometry"])))
    pieces = shapely.get_parts(shapely.make_valid(pieces))
    pieces = [part for piece in pieces for part in shapely.get_parts(piece) if part.geom_type == "Polygon"]
    whole = shapely.union_all(pieces)
    land["geometry"] = json.loads(shapely.to_geojson(whole))
    json.dump(land, open(f"{work}/land.geojson", "w"))
    print(f"outline: {len(shapely.get_parts(whole)):,} pieces, valid: {shapely.is_valid(whole)}")


if only_outline:                        # a country that only has to be known as a third one
    os.makedirs(work, exist_ok=True)
    unpack_outline()
    sys.exit()
strip = sys.argv[3] if len(sys.argv) > 3 else "border-strip.bin"
for folder in ("tiles_on_land", "walk/own", "walk_graph"):
    os.makedirs(f"{work}/{folder}", exist_ok=True)
summary = json.load(open(f"{delivered}/tiles/tiles.json"))
tiles, population, counts, stations, seconds, group_sizes = [], [], [], [], [], []
for group in ("coarse", "split"):
    group_sizes.append(0)
    for part in summary["groups"][group]["parts"]:
        streams = read_container(f"{delivered}/tiles/{part['file']}")[1]
        piece = np.zeros(len(streams["h3_low"]), dtype=TILE)
        piece["h3"] = streams["h3_low"].astype(np.uint64) | streams["h3_high"].astype(np.uint64) << np.uint64(32)
        piece["latitude"], piece["longitude"] = streams["latitude_e7"] / 1e7, streams["longitude_e7"] / 1e7
        tiles.append(piece)
        population.append(streams.get("population", np.zeros(len(piece), dtype="<u4")))          # Germany's large tiles come without
        counts.append(np.diff(streams["access_offsets"].astype(np.int64)))
        stations.append(streams["access_stations"])
        seconds.append(streams["access_seconds"])
        group_sizes[-1] += len(piece)
tiles, population, counts, stations, seconds = (np.concatenate(columns) for columns in (tiles, population, counts, stations, seconds))
assert group_sizes == [summary["counts"]["coarse"], summary["counts"]["fine"]], (group_sizes, summary["counts"])
tiles.tofile(f"{work}/tiles_on_land/tiles.bin")
tiles[:group_sizes[0]].tofile(f"{work}/tiles_coarse.bin")
population.astype("<u4").tofile(f"{work}/tiles_on_land/population.bin")
json.dump(summary["counts"], open(f"{work}/tiles_on_land/counts.json", "w"), indent=1)
# the files a group is cut into: Germany has 60,000 large tiles in each, the others 400,000; the page expects the same cut again
json.dump({name: [part["tiles"] for part in group["parts"]] for name, group in summary["groups"].items()}, open(f"{work}/tiles_on_land/parts.json", "w"))
with open(f"{work}/walk/own/tiles-000.bin", "wb") as out:          # as build_walking_tables writes it; how the walks were found is not known here (0)
    out.write(struct.pack("<4sIII", b"WTIL", 1, len(tiles), len(stations)))
    for values, kind in ((tiles["h3"], "<u8"), (np.rint(tiles["latitude"] * 1e7), "<i4"), (np.rint(tiles["longitude"] * 1e7), "<i4"), (np.r_[0, np.cumsum(counts)], "<u4"),
                         (stations, "<u4"), (seconds, "<u2"), (np.zeros(len(tiles)), "<u2"), (np.zeros(len(stations)), "<u1"), (np.zeros(len(tiles)), "<u1")):
        values.astype(kind).tofile(out)
paths = read_container(f"{delivered}/tiles/footpaths.bin")[1]
with open(f"{work}/walk/own/station_footpaths.bin", "wb") as out:
    station_count = len(paths["footpath_offsets"]) - 1
    out.write(struct.pack("<4sIII", b"WFOT", 1, station_count, len(paths["footpath_targets"])))
    for values, kind in ((paths["footpath_offsets"], "<u4"), (paths["footpath_targets"], "<u4"), (paths["footpath_seconds"], "<u2"), (np.zeros(station_count), "<u2")):
        values.astype(kind).tofile(out)
unpack_outline()
if os.path.exists(f"{delivered}/{strip}"):
    subprocess.run([sys.executable, "-I", os.path.join(HERE, "border_strip.py"), "unpack", f"{delivered}/{strip}", f"{work}/walk_graph"], check=True)
else:                                   # only joined to countries it does not touch, for trains that run through: one metre of path in the Atlantic
    for name, values in (("node_latitude_longitude", [0, 0, 0, 90]), ("edge_offsets", [0, 1, 2]), ("edge_targets", [1, 0]), ("edge_centimetres", [100, 100])):
        np.array(values, dtype="<i4").tofile(f"{work}/walk_graph/{name}.bin")
    json.dump({"extract": "none, no border strip in the delivery"}, open(f"{work}/walk_graph/graph.json", "w"))
    print("no border strip: no walks across its borders")
open(f"{work}/walk_graph/strip_only", "w").close()
print(f"{len(tiles):,} tiles, {len(stations):,} walks to stations, {len(paths['footpath_targets']):,} footpaths")
