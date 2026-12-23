"""Number the stations once for all four kinds of day and write the stations file.

Usage: python3 -I prep/build_stations.py <database_file> <temporary_folder> <output_folder> [<station-ids.txt of the version before>]

A station gets a number if at least one hop of any of the four kinds of day leaves from it or
arrives at it. Numbers follow a space-filling curve (Morton order of longitude and latitude),
so that stations close on the map are close in memory; ties go by the feed's stop id.
With the station-ids.txt of an earlier build from the same feed every station keeps its number, also one that nothing serves
any more (served_days 0), and new stations follow at the end, so that walks and links can be kept.
Repairs (repair_stops.py) change no number: a station whose last call a repair took away stays, with
served_days 0, and a station that a repair moved is numbered by the place it had before.

Creates the table stations(station_index, station_id, stop_name, latitude, longitude,
train_station, served_days) in the database and writes into <output_folder>:
  stations.bin      for the website (deflated streams)
  stations.raw.bin  the same streams, not compressed
  station-ids.txt   the feed's stop id of every station, one per line, for debugging only
The stream layout is documented in prep/README.md.
"""
import csv
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import duckdb
import numpy as np

from container import write_container

RAIL_ROUTE_TYPE = 2
KIND_BITS = {"weekday": 1, "friday": 2, "saturday": 4, "sunday": 8}

database_file, temporary_folder, output_folder = sys.argv[1:4]
kept_ids = open(sys.argv[4], encoding="utf-8").read().rstrip("\n").split("\n") if len(sys.argv) > 4 else []
started = time.time()
connection = duckdb.connect(database_file)
connection.execute(f"PRAGMA memory_limit='{os.environ.get('PREP_MEMORY', '5GB')}'")
connection.execute("PRAGMA threads=2")
connection.execute(f"PRAGMA temp_directory='{temporary_folder}'")

kind_bit_case = "CASE kind " + " ".join(f"WHEN '{kind}' THEN {bit}" for kind, bit in KIND_BITS.items()) + " END"
connection.execute("CREATE TABLE IF NOT EXISTS repaired_calls (trip_id VARCHAR, stop_id VARCHAR)")
connection.execute("CREATE TABLE IF NOT EXISTS repaired_positions (stop_id VARCHAR, latitude DOUBLE, longitude DOUBLE)")
rows = connection.execute(
    f"""
WITH touched AS (
  SELECT departure_station_id AS station_id, {kind_bit_case} AS kind_bit, route_type FROM service_day_hops
  UNION ALL
  SELECT arrival_station_id, {kind_bit_case}, route_type FROM service_day_hops
  UNION ALL
  SELECT p.station_id, 0, d.route_type FROM repaired_calls c JOIN service_day_trips d USING(trip_id) JOIN stop_station p USING(stop_id)),
used AS (
  SELECT station_id, bit_or(kind_bit) AS served_days, bool_or(route_type = {RAIL_ROUTE_TYPE}) AS train_station
  FROM touched GROUP BY station_id)
SELECT u.station_id, s.stop_name, s.stop_lat::DOUBLE, s.stop_lon::DOUBLE, u.train_station, u.served_days,
  coalesce(r.latitude, s.stop_lat::DOUBLE), coalesce(r.longitude, s.stop_lon::DOUBLE)
FROM used u JOIN stops s ON s.stop_id = u.station_id LEFT JOIN repaired_positions r ON r.stop_id = u.station_id
"""
).fetchall()
if kept_ids:
    served = {row[0] for row in rows}
    connection.execute("CREATE OR REPLACE TEMP TABLE kept_stations (stop_id VARCHAR)")
    connection.execute("INSERT INTO kept_stations SELECT unnest(?)", [[station for station in kept_ids if station not in served]])
    unserved = connection.execute("SELECT stop_id, stop_name, stop_lat::DOUBLE, stop_lon::DOUBLE, false, 0, stop_lat::DOUBLE, stop_lon::DOUBLE FROM stops JOIN kept_stations USING(stop_id)").fetchall()
    assert len(served & set(kept_ids)) + len(unserved) == len(kept_ids), "the earlier build used another feed: some of its stations are not in this one"
    rows += unserved
station_ids = np.array([row[0] for row in rows])
names = [(row[1] or "").replace("\n", " ").replace("\r", " ").strip() for row in rows]
latitude = np.array([row[2] for row in rows], dtype=np.float64)
longitude = np.array([row[3] for row in rows], dtype=np.float64)
train_station = np.array([row[4] for row in rows], dtype=np.uint8)
served_days = np.array([row[5] for row in rows], dtype=np.uint8)
numbered_latitude, numbered_longitude = (np.array([row[column] for row in rows], dtype=np.float64) for column in (6, 7))


def spread_bits(values):
    """Put a zero bit between the lower 16 bits of every value."""
    values = values.astype(np.uint64) & np.uint64(0xFFFF)
    for shift, mask in ((8, 0x00FF00FF), (4, 0x0F0F0F0F), (2, 0x33333333), (1, 0x55555555)):
        values = (values | (values << np.uint64(shift))) & np.uint64(mask)
    return values


def to_grid(values):
    low, high = values.min(), values.max()
    return np.minimum(((values - low) / (high - low) * 65536.0).astype(np.int64), 65535)


curve_position = spread_bits(to_grid(numbered_longitude)) | (spread_bits(to_grid(numbered_latitude)) << np.uint64(1))
order = np.lexsort((station_ids, curve_position))
if kept_ids:
    number = {station: index for index, station in enumerate(kept_ids)}
    order = np.array(sorted(order.tolist(), key=lambda position: number.get(station_ids[position], len(kept_ids))))   # sorted() keeps the curve order of the new ones
    print(f"{len(kept_ids):,} stations keep their number ({len(unserved):,} of them no longer served), {len(rows) - len(kept_ids):,} new ones follow")
station_ids, latitude, longitude = station_ids[order], latitude[order], longitude[order]
train_station, served_days = train_station[order], served_days[order]
names = [names[position] for position in order]
station_count = len(station_ids)

# the numbered stations go into the database through a temporary file, which is much faster than row by row
os.makedirs(output_folder, exist_ok=True)
table_file = f"{temporary_folder}/stations_table.csv"
with open(table_file, "w", encoding="utf-8", newline="") as handle:
    writer = csv.writer(handle)
    writer.writerow(["station_index", "station_id", "stop_name", "latitude", "longitude", "train_station", "served_days"])
    for index in range(station_count):
        writer.writerow([index, station_ids[index], names[index], repr(float(latitude[index])), repr(float(longitude[index])),
                         "true" if train_station[index] else "false", int(served_days[index])])
connection.execute(
    f"""CREATE OR REPLACE TABLE stations AS SELECT * FROM read_csv('{table_file}', header=true, delim=',', quote='"', escape='"',
        columns={{'station_index': 'INTEGER', 'station_id': 'VARCHAR', 'stop_name': 'VARCHAR', 'latitude': 'DOUBLE',
                 'longitude': 'DOUBLE', 'train_station': 'BOOLEAN', 'served_days': 'INTEGER'}})"""
)
os.remove(table_file)
assert connection.execute("SELECT count(*) FROM stations").fetchone()[0] == station_count

encoded_names = [name.encode("utf-8") for name in names]
name_offsets = np.zeros(station_count + 1, dtype="<u4")
name_offsets[1:] = np.cumsum([len(name) for name in encoded_names])
streams = {
    "latitude_e7": np.round(latitude * 1e7).astype("<i4"),
    "longitude_e7": np.round(longitude * 1e7).astype("<i4"),
    "train_station": train_station.astype("<u1"),
    "served_days": served_days.astype("<u1"),
    "name_offsets": name_offsets,
    "names_utf8": np.frombuffer(b"".join(encoded_names), dtype="<u1"),
}
packed_bytes = write_container(f"{output_folder}/stations.bin", "stations", streams, True, station_count=station_count)
raw_bytes = write_container(f"{output_folder}/stations.raw.bin", "stations", streams, False, station_count=station_count)
with open(f"{output_folder}/station-ids.txt", "w", encoding="utf-8") as handle:
    handle.write("\n".join(str(station_id) for station_id in station_ids) + "\n")

print(f"stations {station_count:,} | train stations {int(train_station.sum()):,} | "
      f"served on weekday {int((served_days & 1 > 0).sum()):,}, friday {int((served_days & 2 > 0).sum()):,}, "
      f"saturday {int((served_days & 4 > 0).sum()):,}, sunday {int((served_days & 8 > 0).sum()):,}")
print(f"latitude {latitude.min():.4f} .. {latitude.max():.4f} | longitude {longitude.min():.4f} .. {longitude.max():.4f}")
print(f"stations.bin {packed_bytes:,} bytes | stations.raw.bin {raw_bytes:,} bytes | {time.time() - started:.0f} s")
