"""Writes the uncompressed files that joining and its checks read, for a country that was delivered finished.

  python3 -I prep/unpack_built.py <delivered built folder> <data/<country>/built>

The delivery holds stations.bin, service-day-<kind>.bin and trip-facts-<kind>.tsv.gz; from them come stations.raw.bin,
service-day-<kind>.raw.bin, hops-<kind>.bin and trip-ids-<kind>.txt as build_stations.py and build_service_day.py write them.
In trip-ids the column "filled" is always 0: the delivery does not say it.
"""
import gzip
import os
import shutil
import struct
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from container import read_container, write_container

delivered, built = sys.argv[1:3]
os.makedirs(built, exist_ok=True)
for name in sorted(os.listdir(delivered)):
    if name.endswith((".bin", ".tsv.gz")) and not name.startswith("border-strip"):
        shutil.copy(f"{delivered}/{name}", built)
header, streams = read_container(f"{delivered}/stations.bin")
write_container(f"{built}/stations.raw.bin", "stations", streams, False, station_count=header["station_count"])
for kind in ("weekday", "friday", "saturday", "sunday"):
    header, day = read_container(f"{delivered}/service-day-{kind}.bin")
    counts = {name: header[name] for name in ("service_date", "fill_date", "train_date", "station_count", "trip_count", "hop_count")}
    write_container(f"{built}/service-day-{kind}.raw.bin", "service-day", day, False, **counts)
    lengths = day["trip_hops"].astype(np.int64)
    first = np.r_[0, np.cumsum(lengths)[:-1]]
    ride, dwell = day["hop_ride"].astype(np.int64), day["hop_dwell"].astype(np.int64)
    ride[day["long_ride_hop"]], dwell[day["long_dwell_hop"]] = day["long_ride_seconds"], day["long_dwell_seconds"]
    assert len(ride) == header["hop_count"] and not dwell[first].any()
    total = np.cumsum(ride + dwell)
    arrival = total - np.repeat(np.r_[0, total][first], lengths) + np.repeat(day["trip_start_time"].astype(np.int64), lengths)
    departed = np.r_[0, day["hop_arrival_station"][:-1]].astype(np.int64)
    departed[first] = day["trip_first_station"]
    departed[day["mismatch_hop"]] = day["mismatch_station"]
    records = np.column_stack([departed, day["hop_arrival_station"], arrival - ride, arrival, np.repeat(np.arange(len(lengths)), lengths), day["hop_flags"]]).astype("<i4")
    with open(f"{built}/hops-{kind}.bin", "wb") as handle:
        handle.write(struct.pack("<8sIIIIII", b"GTTHOPS1", header["service_date"], header["station_count"], header["trip_count"], header["hop_count"], 24, header["fill_date"]))
        records.tofile(handle)
    with gzip.open(f"{delivered}/trip-facts-{kind}.tsv.gz", "rt", encoding="utf-8") as facts, open(f"{built}/trip-ids-{kind}.txt", "w", encoding="utf-8") as out:
        rows = [line.rstrip("\n").split("\t") for line in facts][1:]
        assert len(rows) == header["trip_count"], (len(rows), header["trip_count"])
        out.write("trip_id,route_type,filled,deutschlandticket\n")
        out.writelines(f"{row[0]},{row[4]},0,{covered}\n" for row, covered in zip(rows, day["trip_deutschlandticket"].tolist()))
    print(f"{kind}: {len(rows):,} trips, {len(records):,} hops")
