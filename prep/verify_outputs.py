"""Check the built files against each other and against the database.

Usage: python3 -I prep/verify_outputs.py <database_file> <native_folder>

For every kind of day: unpacks service-day-<kind>.bin with the rules of prep/README.md, compares the
result hop by hop with hops-<kind>.bin and with the raw (not compressed) container, and compares the
counts with the database. Also checks the stations and footpaths files. Prints one checksum per day
that the C and JavaScript examples in prep/examples print too.
"""
import os
import struct
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import duckdb
import numpy as np

from container import read_container
from ticket_coverage import TRIP_COVERAGE

database_file, native_folder = sys.argv[1:3]
connection = duckdb.connect(database_file, read_only=True)
connection.execute(f"PRAGMA memory_limit='{os.environ.get('PREP_MEMORY', '5GB')}'")
connection.execute("PRAGMA threads=2")
station_count = connection.execute("SELECT count(*) FROM stations").fetchone()[0]


def unpack_service_day(streams):
    """Returns departure_station, arrival_station, departure_seconds, arrival_seconds, trip_index, flags per hop."""
    trip_hops = streams["trip_hops"].astype(np.int64)
    hop_count = int(trip_hops.sum())
    trip_index = np.repeat(np.arange(len(trip_hops)), trip_hops)
    first_hop = np.r_[0, np.cumsum(trip_hops)[:-1]]
    ride = streams["hop_ride"].astype(np.int64)
    ride[streams["long_ride_hop"]] = streams["long_ride_seconds"]
    dwell = streams["hop_dwell"].astype(np.int64)
    dwell[streams["long_dwell_hop"]] = streams["long_dwell_seconds"]
    arrival_station = streams["hop_arrival_station"].astype(np.int64)
    departure_station = np.r_[0, arrival_station[:-1]]
    departure_station[first_hop] = streams["trip_first_station"]
    departure_station[streams["mismatch_hop"]] = streams["mismatch_station"]
    # clock time: start of the trip plus all dwells and rides before the hop
    step = dwell + ride
    elapsed = np.cumsum(step) - step                      # seconds before each hop, over the whole table
    elapsed_in_trip = elapsed - np.repeat(elapsed[first_hop], trip_hops)
    departure_seconds = np.repeat(streams["trip_start_time"].astype(np.int64), trip_hops) + elapsed_in_trip + dwell
    arrival_seconds = departure_seconds + ride
    assert hop_count == len(arrival_station)
    return departure_station, arrival_station, departure_seconds, arrival_seconds, trip_index, streams["hop_flags"].astype(np.int64)


for kind in ["weekday", "friday", "saturday", "sunday"]:
    header, streams = read_container(f"{native_folder}/service-day-{kind}.bin")
    raw_header, raw_streams = read_container(f"{native_folder}/service-day-{kind}.raw.bin")
    assert header["compression"] == 1 and raw_header["compression"] == 0
    assert list(streams) == list(raw_streams) and all(np.array_equal(streams[name], raw_streams[name]) for name in streams)
    unpacked = unpack_service_day(streams)
    with open(f"{native_folder}/hops-{kind}.bin", "rb") as handle:
        magic, service_date, stations_in_file, trip_count, hop_count, record_bytes, fill_date = struct.unpack("<8sIIIIII", handle.read(32))
        records = np.fromfile(handle, dtype="<i4").reshape(-1, 6)
    assert magic == b"GTTHOPS1" and record_bytes == 24 and len(records) == hop_count
    assert (header["service_date"], header["fill_date"], header["station_count"], header["trip_count"], header["hop_count"]) == (
        service_date, fill_date, stations_in_file, trip_count, hop_count)
    for column, values in enumerate(unpacked):
        assert np.array_equal(values, records[:, column]), f"{kind}: column {column} differs"
    assert stations_in_file == station_count and records[:, :2].min() >= 0 and records[:, :2].max() < station_count
    assert (records[:, 0] != records[:, 1]).all() and (records[:, 3] >= records[:, 2]).all()
    assert records[:, 2].min() >= 0 and records[:, 2].max() < 72 * 3600 and set(np.unique(records[:, 5])) <= {0, 1, 2, 3}
    same_trip = records[1:, 4] == records[:-1, 4]
    assert (records[1:, 2][same_trip] >= records[:-1, 3][same_trip]).all(), "a hop leaves before the previous one arrives"
    database_hops, database_trips, database_sum = connection.execute(
        f"""SELECT count(*), count(DISTINCT trip_id), sum(departure_seconds::BIGINT + arrival_seconds + flags)
            FROM service_day_hops WHERE kind = '{kind}'""").fetchone()
    assert (database_hops, database_trips) == (hop_count, trip_count)
    assert database_sum == int(records[:, 2].sum(dtype=np.int64) + records[:, 3].sum(dtype=np.int64) + records[:, 5].sum(dtype=np.int64))
    # the Deutschlandticket marker: one value per trip, the same trips as the rule gives in the database
    covered = streams["trip_deutschlandticket"]
    assert len(covered) == trip_count and set(np.unique(covered)) <= {0, 1}
    trips_not_covered = int((covered == 0).sum())
    hops_not_covered = int(streams["trip_hops"].astype(np.int64)[covered == 0].sum())
    assert (trips_not_covered, hops_not_covered) == connection.execute(
        f"""SELECT count(DISTINCT h.trip_id), count(*) FROM service_day_hops h JOIN ({TRIP_COVERAGE}) c USING(trip_id)
            WHERE h.kind = '{kind}' AND NOT c.covered""").fetchone()
    with open(f"{native_folder}/trip-ids-{kind}.txt", encoding="utf-8") as handle:
        listed = np.array([int(line.rsplit(",", 1)[1]) for line in handle.read().splitlines()[1:]])
    assert np.array_equal(listed, covered), f"{kind}: trip-ids file and marker stream differ"
    checksum = int(records[:, :4].sum(dtype=np.int64) % (1 << 32))
    departures_on_the_day = int((records[:, 2] < 86400).sum())
    print(f"{kind}: date {service_date} fill {fill_date} | {hop_count:,} hops, {trip_count:,} trips | "
          f"leaving before 24:00 {departures_on_the_day:,} | "
          f"not covered by the Deutschlandticket {trips_not_covered:,} trips, {hops_not_covered:,} hops | packed and full tables agree | checksum {checksum}")

header, stations = read_container(f"{native_folder}/stations.bin")
assert header["station_count"] == station_count == len(stations["latitude_e7"]) == len(stations["name_offsets"]) - 1
names = bytes(stations["names_utf8"]).decode("utf-8")
assert stations["name_offsets"][-1] == len(stations["names_utf8"])
database_rows = connection.execute("SELECT stop_name, latitude, longitude, train_station FROM stations ORDER BY station_index").fetchall()
name_bytes = bytes(stations["names_utf8"])
for index in (0, 1, station_count // 2, station_count - 1):
    name = name_bytes[stations["name_offsets"][index]:stations["name_offsets"][index + 1]].decode("utf-8")
    assert name == database_rows[index][0] and abs(stations["latitude_e7"][index] / 1e7 - database_rows[index][1]) < 1e-7
assert int(stations["train_station"].sum()) == sum(1 for row in database_rows if row[3])
header, footpaths = read_container(f"{native_folder}/footpaths.bin")
offsets = footpaths["footpath_offsets"].astype(np.int64)
assert header["station_count"] == station_count == len(offsets) - 1 and offsets[-1] == len(footpaths["footpath_targets"]) == len(footpaths["footpath_seconds"])
source = np.repeat(np.arange(station_count), np.diff(offsets))
forward = set(zip(source.tolist(), footpaths["footpath_targets"].tolist(), footpaths["footpath_seconds"].tolist()))
assert all((target, origin, seconds) in forward for origin, target, seconds in forward), "footpaths are not symmetric"
print(f"stations: {station_count:,}, train stations {int(stations['train_station'].sum()):,} | "
      f"footpaths {len(source):,}, symmetric, longest {int(footpaths['footpath_seconds'].max())} s | all checks passed")
