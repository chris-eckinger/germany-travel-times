"""Writes the station list that build_walking_tables reads: per station f64 latitude, f64 longitude, u64 flags
(bit 0 = train station; bits 1 to 4 = somebody may get on or off there on Monday–Thursday, Friday, Saturday, Sunday).

  python3 -I walking/make_station_input.py stations <stations.raw.bin or stations.bin from prep/> <stations_input.bin>
      The stations of the project, in their numbering (prep/README.md). Needs the four service-day files beside them, and also writes
      <stations_input.bin>.lines: which lines call at each station (station_lines.rs). build_walking_tables chooses farther stops by them.
      Takes the positions of stations.walk.bin (station_points.py) if that file lies beside the stations.
  python3 -I walking/make_station_input.py platforms <stops.txt of the feed> <stations_input.bin>
      Every boarding point of the feed (platforms not merged), as the old Frankfurt pipeline used them. For checks only.
"""
import os
import subprocess
import sys

import numpy as np

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "prep"))
from container import read_container

RECORD = np.dtype([("latitude", "<f8"), ("longitude", "<f8"), ("flag", "<u8")])
mode, source_path, output_path = sys.argv[1:4]
if mode == "stations":
    program = os.path.join(os.path.dirname(os.path.abspath(__file__)), "target", "release", "station_lines")
    subprocess.run([program, os.path.dirname(os.path.abspath(source_path)), output_path], check=True)
    records = np.fromfile(output_path, dtype=RECORD)
    walking_points = os.path.join(os.path.dirname(os.path.abspath(source_path)), "stations.walk.bin")
    if os.path.exists(walking_points):       # station_points.py: train stations at the point that suits their platforms
        if os.path.getmtime(walking_points) < os.path.getmtime(source_path):
            sys.exit(f"{walking_points} is older than the stations: run station_points.py again")
        moved = read_container(walking_points)[1]
        assert len(moved["latitude_e7"]) == len(records), "stations.walk.bin belongs to other stations"
        records["latitude"], records["longitude"] = moved["latitude_e7"] / 1e7, moved["longitude_e7"] / 1e7
        records.tofile(output_path)
elif mode == "platforms":
    import duckdb

    rows = duckdb.execute(
        "SELECT stop_lat::DOUBLE, stop_lon::DOUBLE FROM read_csv(?, header=true, all_varchar=true) "
        "WHERE coalesce(location_type, '') IN ('', '0') ORDER BY stop_id", [source_path]).fetchnumpy()
    records = np.zeros(len(rows["CAST(stop_lat AS DOUBLE)"]), dtype=RECORD)
    records["latitude"] = rows["CAST(stop_lat AS DOUBLE)"]
    records["longitude"] = rows["CAST(stop_lon AS DOUBLE)"]
else:
    sys.exit(__doc__)
if mode == "platforms":
    records.tofile(output_path)
print(f"{len(records):,} stations written to {output_path}, {int((records['flag'] & 1).sum()):,} of them train stations")
