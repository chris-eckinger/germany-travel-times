"""Writes the files the joining needs for a country that was delivered finished: hops-<kind>.bin and the unpacked containers.

  python3 -I prep/unpack_days.py <country-data/<country>/built> <data/<country>/built>

The same bytes as build_service_day.py and build_stations.py write (checked with Spain); trip-facts-<kind>.tsv.gz and the packed files are copied.
"""
import glob
import os
import shutil
import struct
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from container import read_container, write_container

source, target = sys.argv[1:3]
os.makedirs(target, exist_ok=True)
for path in (path for path in glob.glob(f"{source}/*") if ".raw." not in path and "hops-" not in path and "-ids" not in path):
    shutil.copy(path, target)
HEADER = ("format", "version", "compression", "kind", "streams")
for name in ["stations"] + [f"service-day-{kind}" for kind in ("weekday", "friday", "saturday", "sunday")]:
    header, streams = read_container(f"{source}/{name}.bin")
    counts = {key: value for key, value in header.items() if isinstance(value, int) and key not in HEADER}
    write_container(f"{target}/{name}.raw.bin", "stations" if name == "stations" else "service-day", streams, False, **counts)
    if name == "stations":
        continue
    hops = streams["trip_hops"].astype(np.int64)
    first = np.r_[0, np.cumsum(hops)[:-1]]
    ride, dwell = streams["hop_ride"].astype(np.int64), streams["hop_dwell"].astype(np.int64)
    ride[streams["long_ride_hop"]], dwell[streams["long_dwell_hop"]] = streams["long_ride_seconds"], streams["long_dwell_seconds"]
    starts = np.zeros(len(ride), dtype=bool)
    starts[first] = True
    # time since the start of the trip: the stand before a hop belongs to that hop (0 at the first one)
    dwell[starts] = 0
    running = np.cumsum(dwell + ride)
    before = np.repeat(np.r_[0, running[first[1:] - 1]], hops)
    arrival = running - before + np.repeat(streams["trip_start_time"].astype(np.int64), hops)
    departure_station = np.r_[0, streams["hop_arrival_station"][:-1]].astype("<i4")
    departure_station[first] = streams["trip_first_station"]
    departure_station[streams["mismatch_hop"]] = streams["mismatch_station"]
    records = np.column_stack([departure_station, streams["hop_arrival_station"], arrival - ride, arrival, np.repeat(np.arange(len(hops)), hops), streams["hop_flags"]]).astype("<i4")
    with open(f"{target}/hops-{name[12:]}.bin", "wb") as handle:
        handle.write(struct.pack("<8sIIIIII", b"GTTHOPS1", header["service_date"], header["station_count"], len(hops), len(records), 24, header["fill_date"]))
        records.tofile(handle)
    print(f"{name}: {len(hops):,} trips, {len(records):,} rides")
