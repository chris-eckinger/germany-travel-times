"""Choose the trips of the four kinds of day and cut them into hops.

Usage:
  python3 -I prep/select_service_days.py <database_file> <temporary_folder> \
      weekday=<days> friday=<days> saturday=<days> sunday=<days> [line_days=<country>]      with <days> = <date>[+<fill_date>[:<operator>]][+<other_date>:<operator>][/<train_date>]

Dates are written YYYYMMDD. A kind of day takes every trip that starts on <date>.
With +<fill_date>, a route that has no trip or only a few leftovers on <date> takes the trips of <fill_date> instead,
unless its stops are still served about as often: then the network changed (thinned_lines.py; the feed loses whole routes
and operators towards its end). A filled trip that repeats a trip of <date> hop for hop is left out.
With :<operator>, a name as in agency.txt, only the routes of that operator are filled: a Saturday can then stand in for a
working day of an operator that runs the same on both, without the night buses of others. Filled are all routes of the operator without
any trip on <date>; the comparison of thinned_lines.py is left out, because it needs a fill date of the same kind of day.
With line_days=<country>, single lines take trips of another date: "line_days" of that country in countries.json, {"weekday": {"<route_id>": "20270112"}}.
For places without any way out on <date>; line_days.py has the rule and all forms of the list, checks/other_days.py finds such lines for countries with a
source list. Trains included. A new timetable may give a line another route_id: then this stops with an error.

Creates in the database:
  service_day_choice(kind, service_date, fill_date, train_date)
  replacement_routes(route_id)
  service_day_trips(kind, trip_id, route_type, agency_id, filled)
  service_day_hops(kind, trip_id, stop_sequence, departure_station_id, arrival_station_id,
                   departure_seconds, arrival_seconds, flags, route_type)

With a second +<other_date>:<operator> this one operator is filled from a date of its own, in the same way, after the first fill (Sylt's buses are in the
file of 19 December 2026 only from 21 December to 3 January, so neither its Saturday nor the fill Saturday has any).

With /<train_date>, everything that belongs with the trains is taken from <train_date> instead, and only from there
(never filled): works and closures hit the railway on other dates than school holidays hit the buses. To the trains
belong all routes of type rail and the buses that stand in for a train (table replacement_routes): a bus route with
the name of a railway line of which at least 30% of the stops lie within about 700 metres of that line's stations.
prep/check_closures.py shows which dates are good for trains.

A hop is one ride of one trip from a station to the next station it serves. A station is a stop's
parent station, or the stop itself if it has none. Rules, as in the starter:
  - flags bit 0 (value 1): boarding allowed at the departure (pickup_type is not 1);
    flags bit 1 (value 2): alighting allowed at the arrival (drop_off_type is not 1);
  - two trips that are one vehicle, cut where nobody gets on or off, become one (cut_trips.py);
  - a stop that the feed puts in a wrong place counts where it belongs, or is left out (wrong_places.py);
  - hops between two platforms of the same station are dropped;
  - hops that arrive before they leave are dropped;
  - hops leaving at 72:00:00 or later are dropped.
"""
import json
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import duckdb

from cut_trips import join
from line_days import calls_of, choose, entries, twins
from thinned_lines import fill
from wrong_places import correct

KINDS = ["weekday", "friday", "saturday", "sunday"]
LATEST_DEPARTURE_SECONDS = 72 * 3600
RAIL, BUS = 2, 3
RAIL_LINE_NAME = "^(S|RE|RB|RS|IRE|MEX|R|RT|IC|ICE|FEX)[0-9]+[A-Z]?$"

database_file, temporary_folder = sys.argv[1:3]
choices, fill_operators, other_fills, line_days = {}, {}, {}, {}
for argument in sys.argv[3:]:
    kind, dates = argument.split("=")
    if kind == "line_days":
        settings = json.load(open("countries.json", encoding="utf-8"))
        line_days = (settings["germany"] if dates == "germany" else settings["neighbours"][dates]).get("line_days", {})
        assert set(line_days) <= set(KINDS), f"line_days of {dates}: unknown kind of day in {sorted(line_days)}"
        continue
    local_dates, _, train_date = dates.partition("/")
    service_date, _, fill_dates = local_dates.partition("+")
    fill_date, _, other_fill = fill_dates.partition("+")
    fill_date, _, fill_operator = fill_date.partition(":")
    choices[kind] = (service_date, fill_date or None, train_date or None)
    fill_operators[kind] = fill_operator
    if other_fill:
        other_fills[kind] = other_fill.split(":", 1)           # [date, operator]
        assert len(other_fills[kind]) == 2, f"{kind}: the second fill date needs an operator"
assert sorted(choices) == sorted(KINDS), f"give exactly these kinds: {KINDS}"

started = time.time()
connection = duckdb.connect(database_file)
connection.execute(f"PRAGMA memory_limit='{os.environ.get('PREP_MEMORY', '5GB')}'")
connection.execute("PRAGMA threads=2")
connection.execute(f"PRAGMA temp_directory='{temporary_folder}'")
connection.execute("PRAGMA preserve_insertion_order=false")

connection.execute("CREATE OR REPLACE TABLE service_day_choice (kind VARCHAR, service_date VARCHAR, fill_date VARCHAR, train_date VARCHAR)")
connection.execute(
    """CREATE OR REPLACE TABLE service_day_trips
       (kind VARCHAR, trip_id VARCHAR, route_type INTEGER, agency_id VARCHAR, filled BOOLEAN)"""
)

# buses that stand in for a train: the same line name (without "SEV", "EV", "E"), and stops at that line's stations
connection.execute(
    f"""CREATE OR REPLACE TEMP TABLE line_stops AS
        WITH named AS (
          SELECT route_id, route_type::INTEGER AS route_type,
                 regexp_replace(regexp_replace(upper(route_short_name), '[^A-Z0-9]', '', 'g'), '^(SEV|EV)|(SEV|EV|E)$', '', 'g') AS line
          FROM routes)
        SELECT DISTINCT n.route_id, n.route_type, n.line, s.stop_id, s.stop_lat::DOUBLE AS latitude, s.stop_lon::DOUBLE AS longitude
        FROM named n JOIN trips t USING(route_id) JOIN stop_times st USING(trip_id) JOIN stops p ON p.stop_id = st.stop_id
             JOIN stops s ON s.stop_id = coalesce(nullif(p.parent_station,''), p.stop_id)
        WHERE regexp_matches(n.line, '{RAIL_LINE_NAME}') AND n.route_type IN ({RAIL}, {BUS})"""
)
connection.execute(
    f"""CREATE OR REPLACE TABLE replacement_routes AS
        SELECT b.route_id
        FROM (SELECT * FROM line_stops WHERE route_type = {BUS}) b
        LEFT JOIN (SELECT DISTINCT line, stop_id, latitude, longitude FROM line_stops WHERE route_type = {RAIL}) r
          ON r.line = b.line AND abs(r.latitude - b.latitude) < 0.0065 AND abs(r.longitude - b.longitude) < 0.0105
        GROUP BY b.route_id
        HAVING count(DISTINCT b.stop_id) FILTER (WHERE r.stop_id IS NOT NULL) >= 0.3 * count(DISTINCT b.stop_id)"""
)
print("bus routes that stand in for a train:", connection.execute("SELECT count(*) FROM replacement_routes").fetchone()[0])
connection.execute("DELETE FROM trips WHERE contains(trip_id, '#') AND trip_id NOT IN (SELECT trip_id FROM stop_times)")      # trips split by an earlier run (wrong_places.py)
connection.execute(
    f"""CREATE OR REPLACE TEMP TABLE date_trips AS
       SELECT a.date, t.trip_id, t.route_id, r.route_type::INTEGER AS route_type, r.agency_id,
              r.route_type::INTEGER = {RAIL} OR t.route_id IN (SELECT route_id FROM replacement_routes) AS with_trains
       FROM active a JOIN trips t USING(service_id) JOIN routes r USING(route_id)"""
)
for kind in KINDS:
    service_date, fill_date, train_date = choices[kind]
    connection.execute("INSERT INTO service_day_choice VALUES (?, ?, ?, ?)", [kind, service_date, fill_date, train_date])
    local = "AND NOT with_trains" if train_date else ""
    connection.execute(
        f"""INSERT INTO service_day_trips
            SELECT '{kind}', trip_id, route_type, agency_id, false FROM date_trips WHERE date = '{service_date}' {local}"""
    )
    if train_date:
        connection.execute(
            f"""INSERT INTO service_day_trips
                SELECT '{kind}', trip_id, route_type, agency_id, false FROM date_trips WHERE date = '{train_date}' AND with_trains"""
        )

connection.execute(
    "CREATE OR REPLACE TABLE stop_station AS "
    "SELECT stop_id, coalesce(nullif(parent_station,''), stop_id) AS station_id FROM stops"
)
fill(connection, choices, fill_operators, other_fills)                   # lines that the feed loses although nothing replaces them take the fill day's trips
for kind, lines in line_days.items():       # single lines with trips of another date; after filling, so that nothing is added to them
    for route, what in sorted(lines.items()):
        name = connection.execute("SELECT coalesce(nullif(route_short_name, ''), route_long_name, '') FROM routes WHERE route_id = ?", [route]).fetchone()
        assert name, f"line_days, {kind}: the timetable has no line {route}"
        calls = lambda trips, values: calls_of(connection.execute(
            f"SELECT trip_id, station_id, arrival_seconds, departure_seconds FROM stop_times JOIN stop_station USING(stop_id) WHERE trip_id IN ({trips})", values).fetchall())
        here = "SELECT trip_id FROM service_day_trips JOIN trips USING(trip_id) WHERE kind = ? AND route_id = ?"
        elsewhere = dict(connection.execute("""SELECT station_id, count(DISTINCT trip_id) FROM service_day_trips JOIN trips USING(trip_id) JOIN stop_times USING(trip_id) JOIN stop_station USING(stop_id)
                                               WHERE kind = ? AND route_id <> ? GROUP BY 1""", [kind, route]).fetchall())
        station_of = lambda stop: (connection.execute("SELECT station_id FROM stop_station WHERE stop_id = ?", [stop]).fetchone() or (stop,))[0]
        on_stations = [date if stops is None else {"date": date, "stops": [station_of(stop) for stop in stops]} for date, stops in entries(what)]
        away, more, said = choose(f"{name[0]} ({route})", on_stations, calls(here, [kind, route]), lambda date: calls("SELECT trip_id FROM date_trips WHERE route_id = ? AND date = ?", [route, date]), elsewhere)
        connection.execute("DELETE FROM service_day_trips WHERE kind = ? AND list_contains(?::VARCHAR[], trip_id)", [kind, list(away)])
        connection.execute("""INSERT INTO service_day_trips SELECT DISTINCT ?, trip_id, route_type, agency_id, true FROM date_trips WHERE list_contains(?::VARCHAR[], trip_id)""", [kind, list(more)])
        print(f"{kind}: line {name[0]} ({route}): {said}")
        others = calls("""SELECT trip_id FROM service_day_trips JOIN trips USING(trip_id) WHERE kind = ? AND route_id <> ? AND trip_id NOT IN (SELECT trip_id FROM date_trips WHERE list_contains(?::VARCHAR[], date))
            AND trip_id IN (SELECT trip_id FROM stop_times JOIN stop_station USING(stop_id) WHERE station_id IN (SELECT station_id FROM stop_times JOIN stop_station USING(stop_id) WHERE list_contains(?::VARCHAR[], trip_id)))""",
            [kind, route, [date for date, _ in entries(what)], list(more)])
        route_of = dict(connection.execute("SELECT trip_id, route_id FROM trips WHERE list_contains(?::VARCHAR[], trip_id)", [list(others)]).fetchall())
        for warning in twins(route, calls("SELECT unnest(?::VARCHAR[])", [list(more)]), others, route_of.get):
            print(warning)
if line_days:
    print("AFTER the walks: compare them with the earlier build; stops with their first trips push better ones out of the tiles' lists. walking/keep_earlier_walks.py puts them back")
join(connection)                            # trips cut in two where nobody gets on or off: table joined_trips
correct(connection)                         # stops in a wrong place: table visit_corrections, and corrected rows of stop_station
connection.execute(
    f"""
CREATE OR REPLACE TABLE service_day_hops AS
WITH events AS (
  SELECT d.kind, coalesce(c.new_trip_id, j.into_trip_id, d.trip_id) AS trip_id, d.route_type, st.stop_sequence + coalesce(j.later, 0) AS stop_sequence, coalesce(c.station_id, ss.station_id) AS station_id,
         coalesce(c.arrival_seconds, st.arrival_seconds) AS arrival_seconds, coalesce(c.departure_seconds, st.departure_seconds) AS departure_seconds,
         coalesce(c.can_board, st.can_board) AS can_board, coalesce(c.can_alight, st.can_alight) AS can_alight
  FROM stop_times st JOIN service_day_trips d USING(trip_id) JOIN stop_station ss USING(stop_id)
       LEFT JOIN visit_corrections c ON c.kind = d.kind AND c.trip_id = d.trip_id AND c.stop_sequence = st.stop_sequence
       LEFT JOIN joined_trips j ON j.kind = d.kind AND j.trip_id = d.trip_id
  WHERE c.trip_id IS NULL OR c.station_id IS NOT NULL),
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
connection.execute("DELETE FROM service_day_trips WHERE (kind, trip_id) IN (SELECT kind, trip_id FROM joined_trips)")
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

print(f"{'kind':<9} {'date':<9} {'fill':<9} {'trips':>9} {'of which filled':>16} {'hops':>11} {'filled hops':>12} "
      f"{'trips with hops':>16} {'repeats left out':>17}")
for kind in KINDS:
    service_date, fill_date, train_date = choices[kind]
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
