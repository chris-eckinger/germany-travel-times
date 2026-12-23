"""Stand-in footpaths between stations from straight-line distances.

Usage: python3 -I prep/build_footpaths.py <database_file> <temporary_folder> <output_folder>
                                         [<path_limit_metres> <detour_factor> <walking_kilometres_per_hour>]

Defaults: 500 m, 1.25, 4.8 km/h. Two stations are joined when their straight-line distance times
the detour factor is at most the path limit (so at most 400 m in a straight line). The walking
time is that estimated path length at walking speed, rounded up to whole seconds.
Footpaths on real paths replace this file later; the layout stays the same.

Writes into <output_folder>:
  footpaths.bin      for the website (deflated streams)
  footpaths.raw.bin  the same streams, not compressed
  footpaths.info.json  how the footpaths were made, copied into the manifest
The stream layout is documented in prep/README.md.
"""
import json
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import duckdb
import numpy as np

from container import write_container

EARTH_RADIUS_METRES = 6371008.8

database_file, temporary_folder, output_folder = sys.argv[1:4]
path_limit_metres = float(sys.argv[4]) if len(sys.argv) > 4 else 500.0
detour_factor = float(sys.argv[5]) if len(sys.argv) > 5 else 1.25
walking_kilometres_per_hour = float(sys.argv[6]) if len(sys.argv) > 6 else 4.8
straight_limit_metres = path_limit_metres / detour_factor
metres_per_second = walking_kilometres_per_hour / 3.6

started = time.time()
connection = duckdb.connect(database_file, read_only=True)
connection.execute(f"PRAGMA memory_limit='{os.environ.get('PREP_MEMORY', '5GB')}'")
connection.execute("PRAGMA threads=2")
connection.execute(f"PRAGMA temp_directory='{temporary_folder}'")

# Points on the globe in metres from its centre. Stations within the limit lie in the same or a
# neighbouring cube of a grid whose cubes are as wide as the limit.
connection.execute(
    f"""
CREATE TEMP TABLE points AS
SELECT station_index,
       {EARTH_RADIUS_METRES} * cos(radians(latitude)) * cos(radians(longitude)) AS x,
       {EARTH_RADIUS_METRES} * cos(radians(latitude)) * sin(radians(longitude)) AS y,
       {EARTH_RADIUS_METRES} * sin(radians(latitude)) AS z
FROM stations
"""
)
connection.execute(
    f"""CREATE TEMP TABLE cells AS
        SELECT *, floor(x / {straight_limit_metres})::BIGINT AS cell_x, floor(y / {straight_limit_metres})::BIGINT AS cell_y,
               floor(z / {straight_limit_metres})::BIGINT AS cell_z FROM points"""
)
result = connection.execute(
    f"""
WITH steps AS (SELECT * FROM (VALUES (-1), (0), (1)) t(step)),
neighbours AS (
  SELECT a.station_index AS source, b.station_index AS target,
         2 * {EARTH_RADIUS_METRES} * asin(least(1.0, sqrt((a.x-b.x)*(a.x-b.x) + (a.y-b.y)*(a.y-b.y) + (a.z-b.z)*(a.z-b.z)) / (2 * {EARTH_RADIUS_METRES}))) AS metres
  FROM cells a, steps step_x, steps step_y, steps step_z, cells b
  WHERE b.cell_x = a.cell_x + step_x.step AND b.cell_y = a.cell_y + step_y.step AND b.cell_z = a.cell_z + step_z.step
    AND a.station_index <> b.station_index)
SELECT source, target, metres FROM neighbours WHERE metres <= {straight_limit_metres} ORDER BY source, metres, target
"""
).fetchnumpy()
station_count = connection.execute("SELECT count(*) FROM stations").fetchone()[0]
source = result["source"].astype(np.int64)
target = result["target"].astype("<i4")
seconds = np.ceil(result["metres"] * detour_factor / metres_per_second - 1e-9)
assert seconds.max() < 65536
offsets = np.zeros(station_count + 1, dtype=np.int64)
np.add.at(offsets, source + 1, 1)
offsets = np.cumsum(offsets).astype("<u4")
streams = {"footpath_offsets": offsets, "footpath_targets": target, "footpath_seconds": seconds.astype("<u2")}
os.makedirs(output_folder, exist_ok=True)
packed_bytes = write_container(f"{output_folder}/footpaths.bin", "footpaths", streams, True, station_count=station_count)
raw_bytes = write_container(f"{output_folder}/footpaths.raw.bin", "footpaths", streams, False, station_count=station_count)
with open(f"{output_folder}/footpaths.info.json", "w", encoding="utf-8") as handle:
    json.dump({"method": "straight line times detour factor (stand-in until footpaths on real paths are built)",
               "real_paths": False, "path_limit_metres": path_limit_metres, "detour_factor": detour_factor,
               "walking_kilometres_per_hour": walking_kilometres_per_hour, "footpaths": int(len(target))}, handle, indent=1)
degree = np.diff(offsets.astype(np.int64))
print(f"stations {station_count:,} | footpaths (each direction counted) {len(target):,} | "
      f"mean neighbours {degree.mean():.2f} | most {degree.max()} | stations with none {(degree == 0).mean():.1%} | "
      f"longest {int(seconds.max())} s")
print(f"footpaths.bin {packed_bytes:,} bytes | footpaths.raw.bin {raw_bytes:,} bytes | {time.time() - started:.0f} s")
