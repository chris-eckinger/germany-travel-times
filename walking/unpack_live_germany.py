"""Germany's tiles and walks out of the published site files, in the formats link_walking.py reads. For joining a country on another machine.

  python3 -I walking/unpack_live_germany.py <site folder, e.g. docs> <data/walking>

Writes work/tiles_germany.bin and germany/plain/ (coarse tiles, as link_walking.py uses them) and the footpaths. So the joining fits the files that
are live, even if OpenStreetMap has moved on since; and the ten minutes for Germany's walking tables are saved.
"""
import json
import os
import struct
import sys

import numpy as np

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "prep"))
from container import read_container

TILE = np.dtype([("h3", "<u8"), ("latitude", "<f8"), ("longitude", "<f8")])
site, target = sys.argv[1:3]
manifest = json.load(open(f"{site}/manifest.json"))
os.makedirs(f"{target}/work", exist_ok=True)
os.makedirs(f"{target}/germany/plain", exist_ok=True)
tiles, entries = [], 0
for number, part in enumerate(manifest["tiles"]["parts"]):
    streams = read_container(f"{site}/{part['file']['file']}")[1]
    piece = np.zeros(len(streams["h3_low"]), dtype=TILE)
    piece["h3"] = streams["h3_low"].astype(np.uint64) | streams["h3_high"].astype(np.uint64) << np.uint64(32)
    piece["latitude"], piece["longitude"] = streams["latitude_e7"] / 1e7, streams["longitude_e7"] / 1e7
    tiles.append(piece)
    stations, seconds, offsets = streams["access_stations"], streams["access_seconds"], streams["access_offsets"]
    entries += len(stations)
    with open(f"{target}/germany/plain/tiles-{number:03d}.bin", "wb") as out:     # how the walks were found is not known here (0)
        out.write(struct.pack("<4sIII", b"WTIL", 1, len(piece), len(stations)))
        for values, kind in ((piece["h3"], "<u8"), (streams["latitude_e7"], "<i4"), (streams["longitude_e7"], "<i4"), (offsets, "<u4"), (stations, "<u4"), (seconds, "<u2"),
                             (np.zeros(len(piece)), "<u2"), (np.zeros(len(stations)), "<u1"), (np.zeros(len(piece)), "<u1")):
            values.astype(kind).tofile(out)
tiles = np.concatenate(tiles)
assert len(tiles) == manifest["tiles"]["count"], (len(tiles), manifest["tiles"]["count"])
assert (np.diff(tiles["h3"].astype(np.int64)) > 0).all(), "tiles are not sorted by H3 id"
tiles.tofile(f"{target}/work/tiles_germany.bin")
paths = read_container(f"{site}/{manifest['footpaths']['file']['file']}")[1]
with open(f"{target}/germany/plain/station_footpaths.bin", "wb") as out:
    count = len(paths["footpath_offsets"]) - 1
    out.write(struct.pack("<4sIII", b"WFOT", 1, count, len(paths["footpath_targets"])))
    for values, kind in ((paths["footpath_offsets"], "<u4"), (paths["footpath_targets"], "<u4"), (paths["footpath_seconds"], "<u2"), (np.zeros(count), "<u2")):
        values.astype(kind).tofile(out)
print(f"{len(tiles):,} tiles, {entries:,} walks to stations, {len(paths['footpath_targets']):,} footpaths")
