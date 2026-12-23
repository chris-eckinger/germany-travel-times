"""Prepares the timetable of a country that was delivered finished, so that it can be joined without its original files.

  python3 -I prep/unpack_built.py <country-data/<country>/built> <data/<country>/built>

link_countries.py, link_groups.py and checks/countries_lost.py read files that a delivery leaves out because they only repeat it: stations.raw.bin,
service-day-<kind>.raw.bin (the same streams, not compressed), hops-<kind>.bin and trip-ids-<kind>.txt. They are written here from the delivery,
whose own files are copied beside them. For the walks: walking/unpack_country.py.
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
COUNTS = ("service_date", "fill_date", "train_date", "station_count", "trip_count", "hop_count")


def whole(header, name):
    return int(header.get(name) or 0)


header, streams = read_container(f"{delivered}/stations.bin")
write_container(f"{built}/stations.raw.bin", "stations", streams, False, station_count=header["station_count"])
for name in sorted(os.listdir(delivered)):
    shutil.copyfile(f"{delivered}/{name}", f"{built}/{name}")
for kind in ("weekday", "friday", "saturday", "sunday"):
    header, day = read_container(f"{delivered}/service-day-{kind}.bin")
    write_container(f"{built}/service-day-{kind}.raw.bin", "service-day", day, False, **{name: whole(header, name) for name in COUNTS})
    lengths = day["trip_hops"].astype(np.int64)
    count, starts = int(lengths.sum()), np.r_[0, np.cumsum(lengths)[:-1]]
    trip = np.repeat(np.arange(len(lengths)), lengths)
    ride, dwell = day["hop_ride"].astype(np.int64), day["hop_dwell"].astype(np.int64)
    ride[day["long_ride_hop"]], dwell[day["long_dwell_hop"]] = day["long_ride_seconds"], day["long_dwell_seconds"]
    passed = np.cumsum(ride + dwell)
    arrival = passed - np.repeat(passed[starts] - ride[starts] - dwell[starts], lengths) + np.repeat(day["trip_start_time"].astype(np.int64), lengths)
    origin = np.r_[0, day["hop_arrival_station"][:-1]].astype("<i4")
    origin[starts] = day["trip_first_station"]
    origin[day["mismatch_hop"]] = day["mismatch_station"]
    hops = np.column_stack([origin, day["hop_arrival_station"], arrival - ride, arrival, trip, day["hop_flags"]]).astype("<i4")
    with open(f"{built}/hops-{kind}.bin", "wb") as out:
        out.write(struct.pack("<8sIIIIII", b"GTTHOPS1", whole(header, "service_date"), whole(header, "station_count"), len(lengths), count, 24, whole(header, "fill_date")))
        hops.tofile(out)
    with gzip.open(f"{delivered}/trip-facts-{kind}.tsv.gz", "rt", encoding="utf-8") as facts, open(f"{built}/trip-ids-{kind}.txt", "w", encoding="utf-8") as out:
        rows = [line.rstrip("\n").split("\t") for line in facts][1:]
        assert len(rows) == len(lengths), kind
        out.write("trip_id,route_type,filled,deutschlandticket\n")          # which trips came from a fill date is not delivered: 0
        out.writelines(f"{row[0]},{row[4]},0,{covered}\n" for row, covered in zip(rows, day["trip_deutschlandticket"].tolist()))
    print(f"{kind}: {len(lengths):,} trips, {count:,} hops")
