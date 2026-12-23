"""Show how much service the feed has on every date, to choose the dates for the four kinds of day.

Usage: python3 -I prep/inspect_dates.py <database_file> [<reference_date> <compare_date> ...]

Prints trips, stop events and operators per date. With dates given, it also lists the operators
that have more than 50 trips on the reference date and none on a compare date (the feed thins
out towards its end), and the route types in use.
"""
import sys

import duckdb

database_file = sys.argv[1]
check_dates = sys.argv[2:]
connection = duckdb.connect(database_file, read_only=True)
connection.execute(f"PRAGMA memory_limit='{os.environ.get('PREP_MEMORY', '5GB')}'")
connection.execute("PRAGMA threads=2")

connection.execute(
    """CREATE TEMP TABLE trip_size AS
       SELECT trip_id, count(*) - 1 AS hops FROM stop_times GROUP BY trip_id"""
)
connection.execute(
    """CREATE TEMP TABLE date_trip AS
       SELECT a.date, t.trip_id, r.agency_id, r.route_type, s.hops
       FROM active a JOIN trips t USING(service_id) JOIN routes r USING(route_id) JOIN trip_size s USING(trip_id)"""
)
day_names = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]
print("date      day  trips    stop-to-stop hops  operators  rail trips (type 2)")
for date, day_of_week, trips, hops, operators, rail in connection.execute(
    """SELECT date, any_value(day_of_week), count(*), sum(hops), count(DISTINCT agency_id),
              count(*) FILTER (WHERE route_type = '2')
       FROM date_trip JOIN dates USING(date) GROUP BY date ORDER BY date"""
).fetchall():
    print(f"{date}  {day_names[day_of_week]}  {trips:>8,}  {hops:>12,}  {operators:>5}  {rail:>8,}")

print("\nroute types (routes, trips):", connection.execute(
    """SELECT r.route_type, count(DISTINCT r.route_id), count(t.trip_id)
       FROM routes r LEFT JOIN trips t USING(route_id) GROUP BY 1 ORDER BY 3 DESC"""
).fetchall())

if len(check_dates) >= 2:
    reference_date = check_dates[0]
    for compare_date in check_dates[1:]:
        rows = connection.execute(
            f"""WITH per AS (SELECT agency_id, count(*) FILTER (WHERE date = '{reference_date}') AS reference_trips,
                                    count(*) FILTER (WHERE date = '{compare_date}') AS compare_trips
                             FROM date_trip GROUP BY agency_id)
                SELECT a.agency_name, reference_trips, compare_trips FROM per JOIN agency a USING(agency_id)
                WHERE (reference_trips > 50 AND compare_trips = 0) OR (compare_trips > 50 AND reference_trips = 0)
                   OR (greatest(reference_trips, compare_trips) > 200
                       AND least(reference_trips, compare_trips) < 0.8 * greatest(reference_trips, compare_trips))
                ORDER BY greatest(reference_trips, compare_trips) DESC"""
        ).fetchall()
        print(f"\noperators that differ strongly between {reference_date} and {compare_date} "
              f"(one side empty with more than 50 on the other, or more than 20% apart with more than 200): {len(rows)}")
        for name, reference_trips, compare_trips in rows:
            print(f"  {reference_trips:>7,} {compare_trips:>7,}  {name}")
