"""Lines that run on the chosen date and on hardly any comparable one: match trams, fair shuttles, extra buses.
  python3 -I only_ours.py <database after select_service_days.py>
A line (operator, name, vehicle) is printed when it is not filled in, has at least LEAST trips, and runs on no other date of its kind of day
except at most one, while its operator runs on all of them. The list is a hint: a new line looks the same. Read it and look the lines up."""
import sys, duckdb
LEAST = 6
KINDS = {"weekday": (0, 1, 2, 3), "friday": (4,), "saturday": (5,), "sunday": (6,)}
c = duckdb.connect(sys.argv[1], read_only=True); c.execute("SET threads=4")
c.execute("""CREATE TEMP TABLE days AS SELECT agency_id, route_short_name line, route_type::INTEGER rt, date, isodow(strptime(date, '%Y%m%d')) - 1 wd, count(*) n
             FROM trips JOIN routes USING(route_id) JOIN active USING(service_id) GROUP BY ALL""")
for kind, week in KINDS.items():
    ours, train = c.execute("SELECT service_date, coalesce(train_date, service_date) FROM service_day_choice WHERE kind = ?", [kind]).fetchone()
    rows = c.execute("""WITH m AS (SELECT r.agency_id, route_short_name line, r.route_type::INTEGER rt, count(*) n FROM service_day_trips s JOIN trips USING(trip_id) JOIN routes r USING(route_id)
                                   WHERE kind = ? AND NOT filled GROUP BY ALL),
          d AS (SELECT agency_id, line, rt, count(*) FILTER (WHERE list_contains(?, wd) AND date NOT IN (?, ?)) others, count(*) FILTER (WHERE wd = ANY(?) AND date > ?) later,
                       string_agg(strftime(strptime(date, '%Y%m%d'), '%a %d') || ': ' || n, ', ' ORDER BY date) dates, count(*) total FROM days GROUP BY ALL)
        SELECT agency_name, m.line, m.rt, m.n, dates FROM m JOIN d USING(agency_id, line, rt) JOIN agency USING(agency_id) WHERE m.n >= ? AND others <= 1 AND total <= 4 ORDER BY m.n DESC""",
        [kind, list(week), ours, train, list(week), ours, LEAST]).fetchall()
    print(f"{kind} {ours}: {len(rows)} lines, {sum(row[3] for row in rows)} trips")
    for row in rows: print("  ", *row, sep=" | ")
