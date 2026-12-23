"""Takes out trips that several files or operators publish more than once. Run after prep/prepare_country.py (it needs the merged stations).

  python3 -I countries/british-isles/remove_copies.py <feed.duckdb>

Two trips count as one when they run on the same day and
  1. call at the same stations at the same departure times (whatever the line is called: travel times are the same), or
  2. have the same line name, first station, last station and departure, and at least 80% of the stations of the shorter one
     stand in the other with at most three minutes' difference. The one with more stations stays.
A trip loses only the days on which the other one runs.
"""
import sys

import duckdb

connection = duckdb.connect(sys.argv[1])
connection.execute("SET memory_limit='9GB'; SET threads=4; SET preserve_insertion_order=false")
connection.execute(f"SET temp_directory='{sys.argv[1]}.tmp'")
count = lambda: [connection.execute(f"SELECT count(*) FROM trip_source WHERE bits & {bit} > 0").fetchone()[0] for bit in (1, 2, 4, 8)]
before = count()
connection.execute("""CREATE TEMP TABLE calls AS SELECT trip_id::INTEGER AS t, stop_sequence AS s, coalesce(parent_station, stop_id) AS station, arrival_seconds AS a, departure_seconds AS d, can_board AS cb, can_alight AS ca
                      FROM stop_times JOIN stops USING (stop_id)""")
connection.execute("""CREATE TEMP TABLE shape AS SELECT t, count(*) AS calls, min(d) AS start, max(a) AS finish, arg_min(station, s) AS origin, arg_max(station, s) AS target,
                      sum(hash(station, d, cb, ca)::HUGEINT) AS print FROM calls GROUP BY t""")


def take_out(pairs):
    """pairs: a query giving (gone, stays, bits). Each pair is ordered, so a trip never goes because of one that goes for it."""
    connection.execute(f"CREATE OR REPLACE TEMP TABLE gone AS SELECT gone AS t, bit_or(bits) AS bits FROM ({pairs}) GROUP BY 1")
    connection.execute("UPDATE trip_source SET bits = trip_source.bits & ~gone.bits FROM gone WHERE gone.t = trip_source.t")


# a trip goes on every day on which an earlier numbered copy of it runs
take_out("""SELECT b.t AS gone, a.t AS stays, a.bits & b.bits AS bits
            FROM (SELECT * FROM shape JOIN trip_source USING (t)) a JOIN (SELECT * FROM shape JOIN trip_source USING (t)) b
            ON a.print = b.print AND a.calls = b.calls AND a.start = b.start AND a.origin = b.origin AND a.t < b.t WHERE a.bits & b.bits > 0""")
exact = count()
connection.execute("""CREATE TEMP TABLE named AS SELECT shape.*, bits, upper(trim(route_short_name)) AS line FROM shape JOIN trip_source USING (t) JOIN routes USING (route_id) WHERE bits > 0""")
connection.execute("""CREATE TEMP TABLE candidates AS SELECT a.t AS stays, b.t AS gone, a.bits & b.bits AS bits, b.calls AS calls
            FROM named a JOIN named b ON a.line = b.line AND a.origin = b.origin AND a.target = b.target AND a.start = b.start
            AND (a.calls > b.calls OR (a.calls = b.calls AND a.t < b.t)) AND a.bits & b.bits > 0 WHERE a.line <> ''""")
take_out("""SELECT gone, stays, any_value(bits) AS bits FROM (
              SELECT c.gone, c.stays, any_value(c.bits) AS bits, any_value(c.calls) AS calls, count(DISTINCT y.s) AS found
              FROM candidates c JOIN calls y ON y.t = c.gone JOIN calls x ON x.t = c.stays AND x.station = y.station AND abs(x.d - y.d) <= 180 GROUP BY 1, 2)
            WHERE found >= 0.8 * calls GROUP BY 1, 2""")
after = count()
connection.execute("""DELETE FROM trip_source WHERE bits = 0;
DELETE FROM stop_times WHERE trip_id::INTEGER NOT IN (SELECT t FROM trip_source);
CREATE OR REPLACE TABLE trips AS SELECT t::VARCHAR AS trip_id, route_id, 'days' || bits AS service_id, headsign AS trip_headsign, short_name AS trip_short_name FROM trip_source""")
for name, *numbers in zip(("weekday", "friday", "saturday", "sunday"), before, exact, after):
    print(f"{name}: {numbers[0]:,} trips, {numbers[0] - numbers[1]:,} exact copies and {numbers[1] - numbers[2]:,} near copies taken out, {numbers[2]:,} left")
print("stop events left per kind of day:", [connection.execute(f"SELECT count(*) FROM stop_times JOIN trip_source ON t = trip_id::INTEGER WHERE bits & {bit} > 0").fetchone()[0] for bit in (1, 2, 4, 8)])
