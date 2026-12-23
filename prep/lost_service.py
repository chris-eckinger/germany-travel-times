"""Finds places that lose their buses because of the dates chosen: the finished kinds of day against all days of the same kind in the feed.

  python3 -I prep/lost_service.py <database of prep/select_service_days.py>       (any country; run it after select_service_days.py)

For every spot of about 1 km: minutes of the day with a departure on the finished kind of day, and on every such day of the feed. The second-best
day of the feed counts as ordinary, so one special day does not. Listed is what has less than half of it, put together to areas of about 10 km.
Left out: trains and what replaces them (closures are left out on purpose) and spots with over 600 such minutes (on-demand lists with every
combination). Read the list: works, summer lines and on-demand areas are in it too. Marked and exit code 1: an area that lost LARGE minutes, or SMALL minutes and
nearly everything it had (a town or an island without buses).
"""
import sys

import duckdb

LARGE, SMALL = 1000, 300
KINDS = {"weekday": (0, 1, 2, 3), "friday": (4,), "saturday": (5,), "sunday": (6,)}
connection = duckdb.connect(sys.argv[1], read_only=True)
connection.execute("SET memory_limit='5GB'; SET threads=2; SET preserve_insertion_order=false")          # small whole numbers instead of texts below: a fifth of the memory
BUS = "r.route_type::INTEGER <> 2 AND r.route_id NOT IN (SELECT route_id FROM replacement_routes)"
connection.execute("""CREATE TEMP TABLE place AS SELECT coalesce(nullif(parent_station, ''), stop_id) AS station, mode(stop_name) AS name, avg(stop_lat::DOUBLE) AS latitude,
                      avg(stop_lon::DOUBLE) AS longitude, round(avg(stop_lat::DOUBLE) / 0.009)::SMALLINT AS y, round(avg(stop_lon::DOUBLE) / 0.014)::SMALLINT AS x FROM stops GROUP BY 1""")
connection.execute("CREATE TEMP TABLE stop_place AS SELECT s.stop_id, p.y, p.x FROM stops s JOIN place p ON p.station = coalesce(nullif(s.parent_station, ''), s.stop_id)")
connection.execute("CREATE TEMP TABLE service AS SELECT service_id, row_number() OVER ()::INTEGER AS service FROM (SELECT DISTINCT service_id FROM trips)")
connection.execute("CREATE TEMP TABLE company AS SELECT agency_id, row_number() OVER ()::SMALLINT AS company FROM agency")
connection.execute("CREATE TEMP TABLE bus AS SELECT t.trip_id, s.service, c.company FROM trips t JOIN service s USING(service_id) JOIN routes r USING(route_id) JOIN company c USING(agency_id) WHERE " + BUS)
connection.execute("CREATE TEMP TABLE day AS SELECT service, replace(date::VARCHAR, '-', '') AS date FROM active JOIN service USING(service_id)")
connection.execute("""CREATE TEMP TABLE departure AS SELECT DISTINCT y, x, ((departure_seconds // 60) % 1440)::SMALLINT AS minute, service, company
                      FROM stop_times JOIN stop_place USING(stop_id) JOIN bus USING(trip_id) WHERE can_board""")
connection.execute(f"""CREATE TEMP TABLE finished AS SELECT h.kind, p.y, p.x, count(DISTINCT (h.departure_seconds // 60) % 1440) AS minutes
                       FROM service_day_hops h JOIN trips t USING(trip_id) JOIN routes r USING(route_id) JOIN place p ON p.station = h.departure_station_id
                       WHERE h.flags & 1 = 1 AND {BUS} GROUP BY ALL""")
marked = 0
for kind, weekdays in KINDS.items():
    connection.execute(f"""CREATE OR REPLACE TEMP TABLE lost AS
        WITH counted AS (SELECT y, x, date, count(DISTINCT minute) AS minutes FROM departure JOIN day USING(service)
                         WHERE isodow(strptime(date, '%Y%m%d')) - 1 IN ({', '.join(map(str, weekdays))}) GROUP BY ALL),
             ranked AS (SELECT *, row_number() OVER (PARTITION BY y, x ORDER BY minutes DESC, date) AS rank FROM counted)
        SELECT r.y, r.x, r.date, r.minutes AS ordinary, coalesce(f.minutes, 0) AS finished FROM ranked r
        LEFT JOIN (SELECT * FROM finished WHERE kind = '{kind}') f USING(y, x)
        WHERE rank = 2 AND r.minutes BETWEEN 15 AND 600 AND coalesce(f.minutes, 0) < 0.5 * r.minutes""")
    spots, minutes = connection.execute("SELECT count(*), coalesce(sum(ordinary - finished), 0) FROM lost").fetchall()[0]
    print(f"{kind}: {spots} spots with less than half of an ordinary day, {int(minutes)} minutes with a departure lost")
    for name, latitude, longitude, count, ordinary, finished, date, operators in connection.execute("""
            SELECT (SELECT mode(name) FROM place p WHERE p.y = arg_max(l.y, l.ordinary) AND p.x = arg_max(l.x, l.ordinary)), avg(y) * 0.009, avg(x) * 0.014, count(*), sum(ordinary), sum(finished), mode(l.date),
                   (SELECT string_agg(DISTINCT agency_name, ', ') FROM departure d JOIN day a USING(service) JOIN company USING(company) JOIN agency g USING(agency_id) WHERE d.y = arg_max(l.y, l.ordinary) AND d.x = arg_max(l.x, l.ordinary) AND a.date = mode(l.date))
            FROM lost l GROUP BY round(y / 11), round(x / 10) ORDER BY sum(ordinary - finished) DESC LIMIT 12""").fetchall():
        lost = ordinary - finished
        is_marked = lost >= LARGE or (lost >= SMALL and finished < 0.1 * ordinary)
        marked += is_marked
        print(f"  {'>> ' if is_marked else '   '}{latitude:.2f},{longitude:.2f} {name}: {count} spots, {int(finished)} instead of {int(ordinary)} minutes ({date}) | {operators}")
print(f"{marked} areas marked")
sys.exit(1 if marked else 0)
