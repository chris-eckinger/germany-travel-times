"""The files the joining reads, out of the packed ones: for a country that was delivered finished (country-data/<country>).

  python3 -I prep/unpack_built.py <delivery>/built <data/<country>/built>

Copies the delivery and writes stations.raw.bin, service-day-<kind>.raw.bin, hops-<kind>.bin and trip-ids-<kind>.txt beside it, as build_stations.py and
build_service_day.py do ("filled" in trip-ids is not known here: 0; its ticket column follows the country's own rule). Station and trip numbers stay as delivered. Its walks: walking/unpack_country.py.
"""
import glob
import gzip
import os
import shutil
import struct
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from container import read_container, write_container

delivered, output = sys.argv[1:3]
os.makedirs(output, exist_ok=True)
for path in glob.glob(f"{delivered}/*"):
    shutil.copy(path, output)


def raw_copy(name):
    header, streams = read_container(f"{delivered}/{name}.bin")
    counts = {key: value for key, value in header.items() if key not in ("content", "compression", "streams", "format")}
    write_container(f"{output}/{name}.raw.bin", header["content"], streams, False, **counts)
    return header, streams


stations, _ = raw_copy("stations")
for kind in ("weekday", "friday", "saturday", "sunday"):
    header, streams = raw_copy(f"service-day-{kind}")
    trip_hops = streams["trip_hops"].astype(np.int64)
    first_hop, count = np.r_[0, np.cumsum(trip_hops)[:-1]], int(trip_hops.sum())
    ride, dwell = streams["hop_ride"].astype(np.int64), streams["hop_dwell"].astype(np.int64)
    ride[streams["long_ride_hop"]], dwell[streams["long_dwell_hop"]] = streams["long_ride_seconds"], streams["long_dwell_seconds"]
    arrival = streams["hop_arrival_station"].astype(np.int64)
    departure = np.r_[0, arrival[:-1]]
    departure[first_hop] = streams["trip_first_station"]
    departure[streams["mismatch_hop"]] = streams["mismatch_station"]
    before = np.cumsum(dwell + ride) - (dwell + ride)
    leaves = np.repeat(streams["trip_start_time"].astype(np.int64) - before[first_hop], trip_hops) + before + dwell
    records = np.column_stack([departure, arrival, leaves, leaves + ride, np.repeat(np.arange(len(trip_hops)), trip_hops), streams["hop_flags"].astype(np.int64)]).astype("<i4")
    assert (count, len(trip_hops), stations["station_count"]) == (header["hop_count"], header["trip_count"], header["station_count"]), kind
    assert records[:, :2].min() >= 0 and records[:, :2].max() < header["station_count"] and 0 <= records[:, 2].min() and records[:, 3].max() < 4 * 86400, kind
    with open(f"{output}/hops-{kind}.bin", "wb") as handle:
        handle.write(struct.pack("<8sIIIIII", b"GTTHOPS1", header["service_date"], header["station_count"], header["trip_count"], count, 24, header["fill_date"]))
        records.tofile(handle)
    with gzip.open(f"{delivered}/trip-facts-{kind}.tsv.gz", "rt", encoding="utf-8") as facts, open(f"{output}/trip-ids-{kind}.txt", "w", encoding="utf-8") as listed:
        next(facts)
        listed.write("trip_id,route_type,filled,deutschlandticket\n")
        rows = [line.rstrip("\n").split("\t") for line in facts]
        assert len(rows) == len(trip_hops), kind
        listed.writelines(f"{row[0]},{row[4]},0,{covered}\n" for row, covered in zip(rows, streams["trip_deutschlandticket"].tolist()))
    print(f"{kind}: {len(trip_hops):,} trips, {count:,} hops")
