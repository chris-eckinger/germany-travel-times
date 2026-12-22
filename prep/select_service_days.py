"""Choose the trips of the four kinds of day and cut them into hops.

Usage:
  python3 -I prep/select_service_days.py <database_file> <temporary_folder> \
      weekday=<date>[/<other_date>][+<fill_date>] friday=… saturday=… sunday=… [--leave-out-contained-trips]

Dates are written YYYYMMDD. A kind of day takes every trip that starts on <date>.
With +<fill_date>, the trips of <fill_date> are added for every route that has no trip at all
on <date> (the feed loses whole routes and operators towards its end, and a few are missing at
its start). A filled trip that repeats a trip of <date> hop for hop is left out.

With <date>/<other_date> (neighbouring countries), the trains come from <date> and everything else from <other_date>:
for a day on which trains run normally but buses still keep to the school holidays. Buses of operators that mostly run
trains stand in for trains, so they come from <date> too. With --leave-out-contained-trips, a trip whose every hop is also
in another trip of the day, at the same times and with at least the same rights to board and alight, is left out.

Creates in the database:
  service_day_choice(kind, service_date, fill_date)
  service_day_trips(kind, trip_id, route_type, agency_id, filled)
  service_day_hops(kind, trip_id, stop_sequence, departure_station_id, arrival_station_id,
                   departure_seconds, arrival_seconds, flags, route_type)

A hop is one ride of one trip from a station to the next station it serves. A station is a stop's
parent station, or the stop itself if it has none. Rules, as in the starter:
  - flags bit 0 (value 1): boarding allowed at the departure (pickup_type is not 1);
    flags bit 1 (value 2): alighting allowed at the arrival (drop_off_type is not 1);
  - hops between two platforms of the same station are dropped;
  - hops that arrive before they leave are dropped;
  - hops leaving at 72:00:00 or later are dropped.
"""
import sys
import time

import duckdb

KINDS = ["weekday", "friday", "saturday", "sunday"]
LATEST_DEPARTURE_SECONDS = 72 * 3600

database_file, temporary_folder = sys.argv[1:3]
choices, other_dates = {}, {}
leave_out_contained = "--leave-out-contained-trips" in sys.argv
for argument in sys.argv[3:]:
    if argument.startswith("--"):
        continue
    kind, dates = argument.split("=")
    dates, _, fill_date = dates.partition("+")
    service_date, _, other_date = dates.partition("/")
    choices[kind] = (service_date, fill_date or None)
    other_dates[kind] = other_date or service_date
assert sorted(choices) == sorted(KINDS), f"give exactly these kinds: {KINDS}"

started = time.time()
connection = duckdb.connect(database_file)
connection.execute("PRAGMA memory_limit='5GB'")
connection.execute("PRAGMA threads=2")
connection.execute(f"PRAGMA temp_directory='{temporary_folder}'")
connection.execute("PRAGMA preserve_insertion_order=false")

connection.execute("CREATE OR REPLACE TABLE service_day_choice (kind VARCHAR, service_date VARCHAR, fill_date VARCHAR)")
connection.execute(
    """CREATE OR REPLACE TABLE service_day_trips
       (kind VARCHAR, trip_id VARCHAR, route_type INTEGER, agency_id VARCHAR, filled BOOLEAN)"""
)
connection.execute(
    """CREATE OR REPLACE TEMP TABLE date_trips AS
       SELECT a.date, t.trip_id, t.route_id, r.route_type::INTEGER AS route_type, r.agency_id
       FROM active a JOIN trips t USING(service_id) JOIN routes r USING(route_id)"""
)
connection.execute(
    """CREATE OR REPLACE TEMP TABLE train_operators AS SELECT agency_id FROM trips JOIN routes USING(route_id)
       GROUP BY agency_id HAVING count(*) FILTER (WHERE route_type = '2') > 0.5 * count(*)"""
)
for kind in KINDS:
    service_date, fill_date = choices[kind]
    goes_by_trains = "(route_type = 2 OR coalesce(agency_id IN (SELECT agency_id FROM train_operators), false))"
    connection.execute("INSERT INTO service_day_choice VALUES (?, ?, ?)", [kind, service_date, fill_date])
    connection.execute(
        f"""INSERT INTO service_day_trips
            SELECT '{kind}', trip_id, route_type, agency_id, false FROM date_trips
            WHERE date = CASE WHEN {goes_by_trains} THEN '{service_date}' ELSE '{other_dates[kind]}' END"""
    )
    assert not (fill_date and other_dates[kind] != service_date), "a fill date and another date for the buses do not go together"
    if fill_date:
        connection.execute(
            f"""INSERT INTO service_day_trips
                SELECT '{kind}', trip_id, route_type, agency_id, true FROM date_trips
                WHERE date = '{fill_date}'
                  AND route_id NOT IN (SELECT route_id FROM date_trips WHERE date = '{service_date}')"""
        )

connection.execute(
    "CREATE OR REPLACE TABLE stop_station AS "
    "SELECT stop_id, coalesce(nullif(parent_station,''), stop_id) AS station_id FROM stops"
)
connection.execute(
    f"""
CREATE OR REPLACE TABLE service_day_hops AS
WITH events AS (
  SELECT d.kind, d.trip_id, d.route_type, st.stop_sequence, ss.station_id,
         st.arrival_seconds, st.departure_seconds, st.can_board, st.can_alight
  FROM stop_times st JOIN service_day_trips d USING(trip_id) JOIN stop_station ss USING(stop_id)),
pairs AS (
  SELECT kind, trip_id, route_type, stop_sequence, station_id AS departure_station_id, departure_seconds, can_board,
         lead(station_id) OVER trip_order AS arrival_station_id,
         lead(arrival_seconds) OVER trip_order AS arrival_seconds,
         lead(can_alight) OVER trip_order AS can_alight
  FROM events WINDOW trip_order AS (PARTITION BY kind, trip_id ORDER BY stop_sequence))
SELECT kind, trip_id, stop_sequence, departure_station_id, arrival_station_id, departure_seconds, arrival_seconds,
       (can_board::INTEGER + 2*can_alight::INTEGER)::TINYINT AS flags, route_type
FROM pairs
WHERE arrival_station_id IS NOT NULL AND arrival_seconds >= departure_seconds
  AND departure_station_id <> arrival_station_id
  AND departure_seconds >= 0 AND departure_seconds < {LATEST_DEPARTURE_SECONDS}
"""
)
print("hops cut,", round(time.time() - started), "s", flush=True)

# filled trips that repeat a trip of the service date hop for hop are left out
connection.execute(
    """
CREATE OR REPLACE TEMP TABLE trip_signature AS
SELECT h.kind, h.trip_id, any_value(d.filled) AS filled,
       hash(list((departure_station_id, arrival_station_id, departure_seconds, arrival_seconds) ORDER BY stop_sequence)) AS signature
FROM service_day_hops h JOIN service_day_trips d USING(kind, trip_id) GROUP BY h.kind, h.trip_id
"""
)
connection.execute(
    """
CREATE OR REPLACE TEMP TABLE repeated AS
SELECT f.kind, f.trip_id FROM trip_signature f
WHERE f.filled AND EXISTS (SELECT 1 FROM trip_signature b WHERE b.kind = f.kind AND NOT b.filled AND b.signature = f.signature)
"""
)
repeated_per_kind = dict(connection.execute("SELECT kind, count(*) FROM repeated GROUP BY kind").fetchall())
connection.execute("DELETE FROM service_day_hops WHERE (kind, trip_id) IN (SELECT kind, trip_id FROM repeated)")
connection.execute("DELETE FROM service_day_trips WHERE (kind, trip_id) IN (SELECT kind, trip_id FROM repeated)")

if leave_out_contained:
    # A candidate shares its first hop with the other trip. The longer trip stays; of equal ones the one with the lower trip id.
    # A trip only counts as contained in one that stays itself, so nothing is lost when three trips repeat each other.
    connection.execute(
        """
CREATE OR REPLACE TEMP TABLE contained AS
WITH numbered AS (SELECT *, count(*) OVER (PARTITION BY kind, trip_id) AS hops,
                         row_number() OVER (PARTITION BY kind, trip_id ORDER BY stop_sequence) AS place FROM service_day_hops),
candidates AS (
  SELECT a.kind, a.trip_id, b.trip_id AS other_id, a.hops, b.hops AS other_hops FROM numbered a JOIN numbered b
    ON a.place = 1 AND a.kind = b.kind AND a.trip_id <> b.trip_id AND a.departure_station_id = b.departure_station_id
   AND a.arrival_station_id = b.arrival_station_id AND a.departure_seconds = b.departure_seconds AND a.arrival_seconds = b.arrival_seconds
  WHERE a.hops < b.hops OR a.hops = b.hops),
shared AS (
  SELECT c.kind, c.trip_id, c.other_id, c.hops, c.other_hops FROM candidates c
    JOIN service_day_hops a ON a.kind = c.kind AND a.trip_id = c.trip_id
    JOIN service_day_hops b ON b.kind = c.kind AND b.trip_id = c.other_id AND a.departure_station_id = b.departure_station_id
     AND a.arrival_station_id = b.arrival_station_id AND a.departure_seconds = b.departure_seconds
     AND a.arrival_seconds = b.arrival_seconds AND (a.flags & b.flags) = a.flags
  GROUP BY ALL HAVING count(DISTINCT a.stop_sequence) = c.hops)
SELECT DISTINCT kind, trip_id FROM shared s
WHERE other_hops > hops OR other_id < trip_id
   OR NOT EXISTS (SELECT 1 FROM shared r WHERE r.kind = s.kind AND r.trip_id = s.other_id AND r.other_id = s.trip_id)
""")
    print("trips contained in another one, left out:", connection.execute(
        "SELECT kind, route_type, count(*) FROM contained JOIN service_day_trips USING(kind, trip_id) GROUP BY ALL ORDER BY 1, 2").fetchall())
    connection.execute("DELETE FROM service_day_hops WHERE (kind, trip_id) IN (SELECT kind, trip_id FROM contained)")
    connection.execute("DELETE FROM service_day_trips WHERE (kind, trip_id) IN (SELECT kind, trip_id FROM contained)")

print(f"{'kind':<9} {'date':<9} {'fill':<9} {'trips':>9} {'of which filled':>16} {'hops':>11} {'filled hops':>12} "
      f"{'trips with hops':>16} {'repeats left out':>17}")
for kind in KINDS:
    service_date, fill_date = choices[kind]
    trips, filled_trips = connection.execute(
        f"SELECT count(*), count(*) FILTER (WHERE filled) FROM service_day_trips WHERE kind = '{kind}'").fetchone()
    hops, filled_hops, trips_with_hops = connection.execute(
        f"""SELECT count(*), count(*) FILTER (WHERE d.filled), count(DISTINCT h.trip_id)
            FROM service_day_hops h JOIN service_day_trips d USING(kind, trip_id) WHERE h.kind = '{kind}'""").fetchone()
    print(f"{kind:<9} {service_date:<9} {fill_date or '-':<9} {trips:>9,} {filled_trips:>16,} {hops:>11,} {filled_hops:>12,} "
          f"{trips_with_hops:>16,} {repeated_per_kind.get(kind, 0):>17,}")
dropped_late = connection.execute(
    f"""SELECT d.kind, count(*) FROM stop_times st JOIN service_day_trips d USING(trip_id)
        WHERE st.departure_seconds >= {LATEST_DEPARTURE_SECONDS} GROUP BY d.kind ORDER BY 1""").fetchall()
print("stop events at 72:00 or later (their hops are dropped):", dropped_late)
print("done in", round(time.time() - started), "s")
