"""Writes the station list that build_walking_tables reads: per station f64 latitude, f64 longitude, u64 flags
(bit 0 = train station; bits 1 to 4 = served on Monday–Thursday, Friday, Saturday, Sunday: `served_days` of prep/README.md × 2).

  python3 -I walking/make_station_input.py stations <stations.raw.bin or stations.bin from prep/> <stations_input.bin>
      The stations of the project, in their numbering (prep/README.md).
  python3 -I walking/make_station_input.py platforms <stops.txt of the feed> <stations_input.bin>
      Every boarding point of the feed (platforms not merged), as the old Frankfurt pipeline used them. For checks only.
"""
import os
import sys

import numpy as np

RECORD = np.dtype([("latitude", "<f8"), ("longitude", "<f8"), ("flag", "<u8")])
mode, source_path, output_path = sys.argv[1:4]
if mode == "stations":
    sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "prep"))
    from container import read_container

    header, streams = read_container(source_path)
    records = np.zeros(header["station_count"], dtype=RECORD)
    records["latitude"] = streams["latitude_e7"] / 1e7
    records["longitude"] = streams["longitude_e7"] / 1e7
    records["flag"] = streams["train_station"].astype(np.uint64) | (streams["served_days"].astype(np.uint64) << np.uint64(1))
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
records.tofile(output_path)
print(f"{len(records):,} stations written to {output_path}, {int((records['flag'] & 1).sum()):,} of them train stations")
