"""Gives back what the joining needs from a country's finished files: hops-<kind>.bin, service-day-<kind>.raw.bin and stations.raw.bin.

  python3 -I countries/british-isles/unpack_days.py <country-data/<country>/built> <output folder>

Great Britain's timetable.zip has 334 MB, too much for the repository. The service days hold every trip in full, so nothing is lost
for joining: the files written here are byte for byte those of prep/build_service_day.py.
"""
import os
import struct
import sys

import numpy as np

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "prep"))
from container import read_container, write_container

built, output = sys.argv[1:3]
os.makedirs(output, exist_ok=True)


def raw(name):
    header, streams = read_container(f"{built}/{name}.bin")
    write_container(f"{output}/{name}.raw.bin", streams=streams, compressed=False, **{key: value for key, value in header.items() if key != "compression"})
    return header, streams


raw("stations")
for kind in ("weekday", "friday", "saturday", "sunday"):
    header, day = raw(f"service-day-{kind}")
    lengths = day["trip_hops"].astype(np.int64)
    first = np.r_[0, np.cumsum(lengths)[:-1]]
    ride, dwell = day["hop_ride"].astype(np.int64), day["hop_dwell"].astype(np.int64)
    ride[day["long_ride_hop"]], dwell[day["long_dwell_hop"]] = day["long_ride_seconds"], day["long_dwell_seconds"]
    source = np.empty(len(ride), dtype=np.int64)
    source[1:] = day["hop_arrival_station"][:-1]
    source[first] = day["trip_first_station"]
    source[day["mismatch_hop"]] = day["mismatch_station"]
    dwell[first] = 0
    passed = np.cumsum(ride + dwell)                                  # seconds up to every arrival, over all trips
    start = np.repeat(day["trip_start_time"] - (passed[first] - ride[first]), lengths)
    records = np.column_stack([source, day["hop_arrival_station"], start + passed - ride, start + passed, np.repeat(np.arange(len(lengths)), lengths), day["hop_flags"]]).astype("<i4")
    with open(f"{output}/hops-{kind}.bin", "wb") as out:
        out.write(struct.pack("<8sIIIIII", b"GTTHOPS1", header["service_date"], header["station_count"], header["trip_count"], header["hop_count"], 24, 0))
        records.tofile(out)
    print(f"{kind}: {len(records):,} rides of {len(lengths):,} trips")
