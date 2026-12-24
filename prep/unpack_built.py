"""Unpacks the timetable of a country that was delivered finished, for prep/link_countries.py, walking/link_walking.py and the checks.

  python3 -I prep/unpack_built.py <country-data/<country>/built> <data/<country>/built>

Copies the packed files and writes beside them stations.raw.bin, service-day-<kind>.raw.bin and hops-<kind>.bin as build_stations.py and
build_service_day.py do. Trips and stations keep their numbers. The trip-facts-<kind>.tsv.gz have to be in the delivery.
"""
import glob
import os
import shutil
import struct
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from container import read_container, write_container

delivered, built = sys.argv[1:3]
os.makedirs(built, exist_ok=True)
for path in sorted(glob.glob(f"{delivered}/*")):
    shutil.copyfile(path, f"{built}/{os.path.basename(path)}")


def raw(name):
    header, streams = read_container(f"{delivered}/{name}.bin")
    kept = {key: value for key, value in header.items() if key not in ("content", "compression")}
    write_container(f"{built}/{name}.raw.bin", header["content"], streams, False, **kept)
    return header, streams


raw("stations")
if os.path.exists(f"{built}/stations.walk.bin"):          # where the walks lead to (walking/station_points.py); must not look older than the stations
    os.utime(f"{built}/stations.walk.bin")
for kind in ("weekday", "friday", "saturday", "sunday"):
    header, day = raw(f"service-day-{kind}")
    assert os.path.exists(f"{delivered}/trip-facts-{kind}.tsv.gz"), "the delivery has no trip facts"
    hops_of, count = day["trip_hops"].astype(np.int64), header["hop_count"]
    starts = np.r_[0, np.cumsum(hops_of)[:-1]]
    ride, dwell = day["hop_ride"].astype(np.int64), day["hop_dwell"].astype(np.int64)
    ride[day["long_ride_hop"]], dwell[day["long_dwell_hop"]] = day["long_ride_seconds"], day["long_dwell_seconds"]
    dwell[starts] = 0
    moments = np.cumsum(ride + dwell)                       # since the first departure of the file's first trip
    before = np.repeat((moments - ride - dwell)[starts], hops_of)
    arrival = moments - before + np.repeat(day["trip_start_time"].astype(np.int64), hops_of)
    station = np.r_[0, day["hop_arrival_station"][:-1]].astype(np.int64)
    station[starts] = day["trip_first_station"]
    station[day["mismatch_hop"]] = day["mismatch_station"]
    records = np.column_stack([station, day["hop_arrival_station"], arrival - ride, arrival, np.repeat(np.arange(len(starts)), hops_of), day["hop_flags"]]).astype("<i4")
    assert len(records) == count
    with open(f"{built}/hops-{kind}.bin", "wb") as handle:
        handle.write(struct.pack("<8sIIIIII", b"GTTHOPS1", header["service_date"], header["station_count"], header["trip_count"], count, 24, header["fill_date"]))
        records.tofile(handle)
    print(f"{kind}: {header['trip_count']:,} trips, {count:,} hops, latest arrival {arrival.max() / 3600:.1f} h")
