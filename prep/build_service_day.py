"""Pack one kind of day: all trips chosen for it, with their own clock times (which can run past 24:00).

Usage: python3 -I prep/build_service_day.py <database_file> <temporary_folder> <kind> <output_folder> [<country> <outlines>]

With <country> (an entry of countries.json) the ticket marker is kept per hop instead of per trip (country_ticket.py);
<outlines> names the outline of every country the trips may touch: germany=<geojson>,luxembourg=<geojson>. A hop inside a
country named there counts by that country's rule too.

<kind> is weekday, friday, saturday or sunday. Needs the tables made by select_service_days.py
and build_stations.py. Writes into <output_folder>:
  service-day-<kind>.bin      for the website: streams of small differences, deflated
  service-day-<kind>.raw.bin  the same streams, not compressed
  hops-<kind>.bin             every hop written out in full, for native programs
  trip-ids-<kind>.txt         the feed's trip id, route type and D-Ticket marker of every trip, in trip order, for debugging
  trip-facts-<kind>.tsv.gz    per trip, in trip order: trip_id, line, train number, operator, route type (0 to 7), route type in the feed.
                              All that link_countries.py has to know about a trip besides its times
The byte layouts are documented in prep/README.md.

Trips with the same sequence of stations sit next to each other, which is what makes the streams
pack well. Hops are stored trip by trip, in travel order.
"""
import gzip
import os
import struct
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import duckdb
import numpy as np

from change_scheme import mode_sql
from container import write_container
from ticket_coverage import TRIP_COVERAGE

database_file, temporary_folder, kind, output_folder = sys.argv[1:5]
country, outlines = sys.argv[5:7] if len(sys.argv) > 5 else (None, None)
started = time.time()
connection = duckdb.connect(database_file, read_only=True)
connection.execute(f"PRAGMA memory_limit='{os.environ.get('PREP_MEMORY', '5GB')}'")
connection.execute("PRAGMA threads=2")
connection.execute(f"PRAGMA temp_directory='{temporary_folder}'")

service_date, fill_date, train_date = connection.execute(
    "SELECT service_date, fill_date, train_date FROM service_day_choice WHERE kind = ?", [kind]).fetchone()
station_count = connection.execute("SELECT count(*) FROM stations").fetchone()[0]
connection.execute(
    f"""CREATE TEMP TABLE numbered_trips AS
        SELECT trip_id, route_type, filled, row_number() OVER (ORDER BY trip_id) - 1 AS feed_order
        FROM service_day_trips WHERE kind = '{kind}' AND trip_id IN (SELECT trip_id FROM service_day_hops WHERE kind = '{kind}')"""
)
result = connection.execute(
    f"""
SELECT t.feed_order, a.station_index AS departure_station, b.station_index AS arrival_station,
       h.departure_seconds, h.arrival_seconds, h.flags
FROM service_day_hops h JOIN numbered_trips t USING(trip_id)
JOIN stations a ON a.station_id = h.departure_station_id JOIN stations b ON b.station_id = h.arrival_station_id
WHERE h.kind = '{kind}'
ORDER BY t.feed_order, h.stop_sequence
"""
).fetchnumpy()
feed_order = result["feed_order"].astype(np.int64)
departure_station = result["departure_station"].astype(np.int32)
arrival_station = result["arrival_station"].astype(np.int32)
departure_seconds = result["departure_seconds"].astype(np.int32)
arrival_seconds = result["arrival_seconds"].astype(np.int32)
flags = result["flags"].astype(np.uint8)
del result
hop_count = len(feed_order)
starts = np.flatnonzero(np.r_[True, feed_order[1:] != feed_order[:-1]])
lengths = np.diff(np.r_[starts, hop_count])
trip_count = len(starts)

# trips with the same sequence of stations next to each other
position = np.arange(hop_count) - np.repeat(starts, lengths)
sequence_key = np.add.reduceat(
    arrival_station.astype(np.uint64) * (position.astype(np.uint64) * np.uint64(2654435761) + np.uint64(97)), starts)
trip_order = np.lexsort((feed_order[starts], departure_seconds[starts], sequence_key, lengths, departure_station[starts]))
new_starts = np.r_[0, np.cumsum(lengths[trip_order])[:-1]]
row_order = np.repeat(starts[trip_order] - new_starts, lengths[trip_order]) + np.arange(hop_count)
departure_station, arrival_station, departure_seconds, arrival_seconds, flags, position = (
    values[row_order] for values in (departure_station, arrival_station, departure_seconds, arrival_seconds, flags, position))
trip_hops = lengths[trip_order]
trip_index = np.repeat(np.arange(trip_count, dtype=np.int32), trip_hops)

first = position == 0
previous_arrival_station = np.r_[0, arrival_station[:-1]]
previous_arrival_seconds = np.r_[0, arrival_seconds[:-1]]
dwell = np.where(first, 0, departure_seconds - previous_arrival_seconds)
ride = arrival_seconds - departure_seconds
mismatch = np.flatnonzero((~first) & (departure_station != previous_arrival_station))
assert ride.min() >= 0 and dwell.min() >= 0
# rides and dwells of 65,535 s or more do not fit 16 bits: the stream holds 65535 and the true value is listed apart
long_ride = np.flatnonzero(ride >= 65535)
long_dwell = np.flatnonzero(dwell >= 65535)
assert trip_hops.max() < 65536 and departure_seconds.min() >= 0 and departure_seconds.max() < 72 * 3600

# per trip: 1 if the Deutschlandticket covers it (the rule is in ticket_coverage.py)
trip_rows = connection.execute(
    f"""SELECT n.trip_id, n.route_type, n.filled, c.covered FROM numbered_trips n JOIN ({TRIP_COVERAGE}) c USING(trip_id)
        ORDER BY n.feed_order""").fetchall()
assert len(trip_rows) == trip_count
feed_order_of_trip = feed_order[starts][trip_order]
trip_covered = np.array([row[3] for row in trip_rows], dtype=bool)[feed_order_of_trip]

# per trip: the kind of vehicle, which decides how long a change takes (change_scheme.py)
trip_mode = np.array([row[0] for row in connection.execute(
    f"SELECT {mode_sql(country or 'germany')} FROM numbered_trips n JOIN trips t USING(trip_id) JOIN routes r USING(route_id) ORDER BY n.feed_order").fetchall()], dtype=np.uint8)
assert len(trip_mode) == trip_count

streams = {
    "trip_first_station": departure_station[first].astype("<i4"),
    "trip_start_time": departure_seconds[first].astype("<i4"),
    "trip_hops": trip_hops.astype("<u2"),
    "hop_arrival_station": arrival_station.astype("<i4"),
    "hop_ride": np.minimum(ride, 65535).astype("<u2"),
    "hop_dwell": np.minimum(dwell, 65535).astype("<u2"),
    "hop_flags": flags.astype("<u1"),
    "trip_deutschlandticket": trip_covered.astype("<u1"),
    "trip_mode": trip_mode[feed_order_of_trip],
    "mismatch_hop": mismatch.astype("<i4"),
    "mismatch_station": departure_station[mismatch].astype("<i4"),
    "long_ride_hop": long_ride.astype("<i4"),
    "long_ride_seconds": ride[long_ride].astype("<i4"),
    "long_dwell_hop": long_dwell.astype("<i4"),
    "long_dwell_seconds": dwell[long_dwell].astype("<i4"),
}
if country:
    from country_outlines import mark_countries
    from country_ticket import covered_where_it_runs
    from country_settings import country_settings

    rule = country_settings(country)["ticket_rule"]
    rule_of = {name: country_settings(name)["ticket_rule"] for name in (entry.split("=", 1)[0] for entry in outlines.split(",")) if name != "germany"}
    if rule == "nowhere" and all(other == "nowhere" for other in rule_of.values()) and "germany=" not in outlines:
        hop_covered = np.zeros(hop_count, dtype=np.uint8)      # nothing is covered, so where the stations lie does not matter
    else:
        rows = connection.execute("SELECT stop_name, latitude, longitude FROM stations ORDER BY station_index").fetchall()
        station_countries = mark_countries(outlines, np.array([row[1] for row in rows]), np.array([row[2] for row in rows]))
        stations = [{"name": row[0] or "", "country": where} for row, where in zip(rows, station_countries)]
        trip_facts = connection.execute(
            """SELECT coalesce(r.route_short_name, ''), coalesce(a.agency_name, ''), n.route_type FROM numbered_trips n
               JOIN trips t USING(trip_id) JOIN routes r USING(route_id) LEFT JOIN agency a USING(agency_id) ORDER BY n.feed_order""").fetchall()
        known = {}

        in_germany = np.array([where == "germany" for where in station_countries])
        trip_of_hop = np.repeat(feed_order_of_trip, trip_hops)
        touching = set(trip_of_hop[in_germany[departure_station] | in_germany[arrival_station]].tolist())

        def covered(trip, departure, arrival):
            key = ((*trip_facts[trip], trip in touching), departure, arrival)
            if key not in known:
                facts = dict(zip(("line", "operator", "route_type", "touches_germany"), key[0]))
                known[key] = covered_where_it_runs(rule, rule_of, facts, stations[departure], stations[arrival])
            return known[key]

        hop_covered = np.fromiter((covered(*hop) for hop in zip(trip_of_hop.tolist(), departure_station.tolist(), arrival_station.tolist())), dtype=np.uint8, count=hop_count)
    trip_covered = np.maximum.reduceat(hop_covered, new_starts).astype(bool)
    streams["trip_deutschlandticket"] = trip_covered.astype("<u1")
    streams["hop_deutschlandticket"] = hop_covered
os.makedirs(output_folder, exist_ok=True)
counts = dict(service_date=int(service_date), fill_date=int(fill_date or 0), train_date=int(train_date or 0), station_count=station_count,
              trip_count=trip_count, hop_count=hop_count)
packed_bytes = write_container(f"{output_folder}/service-day-{kind}.bin", "service-day", streams, True, **counts)
raw_bytes = write_container(f"{output_folder}/service-day-{kind}.raw.bin", "service-day", streams, False, **counts)

records = np.empty((hop_count, 6), dtype="<i4")
for column, values in enumerate((departure_station, arrival_station, departure_seconds, arrival_seconds, trip_index, flags)):
    records[:, column] = values
with open(f"{output_folder}/hops-{kind}.bin", "wb") as handle:
    handle.write(struct.pack("<8sIIIIII", b"GTTHOPS1", int(service_date), station_count, trip_count, hop_count, 24,
                             int(fill_date or 0)))
    records.tofile(handle)

with open(f"{output_folder}/trip-ids-{kind}.txt", "w", encoding="utf-8") as handle:
    handle.write("trip_id,route_type,filled,deutschlandticket\n")
    for row_number in feed_order_of_trip:
        trip_id, route_type, filled, covered = trip_rows[row_number]
        handle.write(f"{trip_id},{route_type},{1 if filled else 0},{1 if covered else 0}\n")

present = {table: {row[0] for row in connection.execute(f"DESCRIBE {table}").fetchall()} for table in ("trips", "routes")}
number = "t.trip_short_name" if "trip_short_name" in present["trips"] else "''"
original = "r.route_type_original" if "route_type_original" in present["routes"] else "r.route_type"
facts = connection.execute(
    f"""SELECT n.trip_id, coalesce(r.route_short_name, ''), coalesce({number}, ''), coalesce(a.agency_name, ''), r.route_type, {original}
        FROM numbered_trips n JOIN trips t USING(trip_id) JOIN routes r USING(route_id) LEFT JOIN agency a ON a.agency_id = r.agency_id ORDER BY n.feed_order""").fetchall()
assert len(facts) == trip_count
with open(f"{output_folder}/trip-facts-{kind}.tsv.gz", "wb") as target, gzip.GzipFile(fileobj=target, mode="wb", mtime=0, filename="") as handle:
    lines = ["trip_id\tline\ttrain_number\toperator\troute_type_basic\troute_type_original"]
    lines += ["\t".join(" ".join(str(value).split()) for value in facts[row_number]) for row_number in feed_order_of_trip]
    handle.write(("\n".join(lines) + "\n").encode())

print(f"{kind} {service_date}{'+' + fill_date if fill_date else ''}{'/' + train_date if train_date else ''}: {hop_count:,} hops in {trip_count:,} trips | "
      f"stations {station_count:,} | latest departure {departure_seconds.max() / 3600:.1f} h | "
      f"longest ride {ride.max() / 3600:.1f} h | longest dwell {dwell.max() / 3600:.1f} h | "
      f"most hops in a trip {trip_hops.max()} | hops whose departure station is not the previous arrival {len(mismatch):,} | "
      f"rides of 65,535 s or more {len(long_ride)} | dwells of 65,535 s or more {len(long_dwell)} | "
      f"hops no one may board {(flags & 1 == 0).sum():,} | hops no one may alight from {(flags & 2 == 0).sum():,}")
hops_not_covered = int((hop_covered == 0).sum()) if country else int(trip_hops[~trip_covered].sum())
print(f"  not covered by the Deutschlandticket: {int((~trip_covered).sum()):,} trips ({(~trip_covered).mean():.2%}), "
      f"{hops_not_covered:,} hops ({hops_not_covered / hop_count:.2%})")
print(f"  service-day-{kind}.bin {packed_bytes:,} bytes | service-day-{kind}.raw.bin {raw_bytes:,} bytes | "
      f"hops-{kind}.bin {32 + records.nbytes:,} bytes | {time.time() - started:.0f} s")
