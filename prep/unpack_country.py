"""Puts country-data/<country>/ back into data/<country>/, so that the joining and the checks find what a build leaves there.

Usage: python3 -I prep/unpack_country.py <country>

Restores built/ (packed and raw containers, hops-<kind>.bin, id lists), tiles/, work/tiles_on_land/ and work/land.geojson (simplified),
and work/feed.duckdb with only the tables trips, routes, agency and stations, which prep/link_countries.py reads. Not restored: the walking
graph (extract_walk_graph on the OpenStreetMap file, addresses in countries.json).
"""
import glob
import gzip
import os
import shutil
import struct
import sys
import tarfile

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import duckdb
import numpy as np

from container import read_container, write_container

country = sys.argv[1]
source, target = f"country-data/{country}", f"data/{country}"
assert not os.path.exists(f"{target}/work/feed.duckdb"), f"{target} holds a build already; move it away first"
for folder in ("built", "tiles", "work/tiles_on_land"):
    os.makedirs(f"{target}/{folder}", exist_ok=True)
for folder in ("built", "tiles"):
    for path in glob.glob(f"{source}/{folder}/*"):
        shutil.copyfile(path, f"{target}/{folder}/{os.path.basename(path)}")
for path in glob.glob(f"{source}/facts/*.txt.gz"):
    open(f"{target}/built/{os.path.basename(path)[:-3]}", "wb").write(gzip.open(path).read())
open(f"{target}/work/land.geojson", "wb").write(gzip.open(f"{source}/facts/land.geojson.gz").read())
with tarfile.open(f"{source}/facts/tiles_on_land.tgz") as archive:
    archive.extractall(f"{target}/work/tiles_on_land", filter="data")

header, stations = read_container(f"{target}/built/stations.bin")
write_container(f"{target}/built/stations.raw.bin", "stations", stations, False, station_count=header["station_count"])
for kind in ("weekday", "friday", "saturday", "sunday"):
    header, streams = read_container(f"{target}/built/service-day-{kind}.bin")
    numbers = {name: header[name] for name in ("service_date", "fill_date", "station_count", "trip_count", "hop_count")}
    write_container(f"{target}/built/service-day-{kind}.raw.bin", "service-day", streams, False, **numbers)
    lengths = streams["trip_hops"].astype(np.int64)
    trip = np.repeat(np.arange(len(lengths), dtype=np.int64), lengths)
    starts = np.r_[0, np.cumsum(lengths)[:-1]]
    ride, dwell = streams["hop_ride"].astype(np.int64), streams["hop_dwell"].astype(np.int64)
    ride[streams["long_ride_hop"]], dwell[streams["long_dwell_hop"]] = streams["long_ride_seconds"], streams["long_dwell_seconds"]
    passed = np.cumsum(ride + dwell)
    before = np.r_[0, passed][starts]
    arrival = passed - before[trip] + streams["trip_start_time"].astype(np.int64)[trip]
    departure_station = np.r_[0, streams["hop_arrival_station"][:-1]]
    departure_station[starts] = streams["trip_first_station"]
    departure_station[streams["mismatch_hop"]] = streams["mismatch_station"]
    records = np.column_stack([departure_station, streams["hop_arrival_station"], arrival - ride, arrival, trip, streams["hop_flags"]]).astype("<i4")
    with open(f"{target}/built/hops-{kind}.bin", "wb") as handle:
        handle.write(struct.pack("<8sIIIIII", b"GTTHOPS1", header["service_date"], header["station_count"], header["trip_count"], header["hop_count"], 24, header["fill_date"]))
        records.tofile(handle)
connection = duckdb.connect(f"{target}/work/feed.duckdb")
for name in ("trips", "routes", "agency"):
    connection.execute(f"CREATE TABLE {name} AS SELECT * FROM '{source}/facts/{name}.parquet'")
offsets, names = stations["name_offsets"], stations["names_utf8"].tobytes()
identifiers = open(f"{target}/built/station-ids.txt", encoding="utf-8").read().split("\n")[:-1]
columns = [list(range(len(identifiers))), identifiers, [names[first:end].decode() for first, end in zip(offsets[:-1], offsets[1:])],
           (stations["latitude_e7"] / 1e7).tolist(), (stations["longitude_e7"] / 1e7).tolist(), (stations["train_station"] > 0).tolist(), stations["served_days"].tolist()]
connection.execute("""CREATE TABLE stations AS SELECT unnest(?)::INTEGER AS station_index, unnest(?) AS station_id, unnest(?) AS stop_name, unnest(?)::DOUBLE AS latitude,
    unnest(?)::DOUBLE AS longitude, unnest(?) AS train_station, unnest(?)::INTEGER AS served_days""", columns)
print(f"{country}: {len(identifiers):,} stations and four kinds of day restored into {target}")
