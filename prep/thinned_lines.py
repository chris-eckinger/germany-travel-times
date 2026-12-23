"""Decides which lines take their trips from the fill day. Used by select_service_days.py, for every country.

A feed loses trips towards its end or at New Year: the calendars of a line end and nothing follows, or a few leftovers stay (line 235
Unna - Kamen: 67 trips a day until 7 January, 5 afterwards). Such a line needs the fill day. But a line can also vanish or shrink because the
network changed (Ulm on 1 January 2027: new lines on the same streets), and then the fill day would put the old network beside the new one.
The line's name does not tell the two apart; its stops do. The rule:

  - A line is what hangs together: some feeds give one route to the lines "1" of ten towns, and nine of them hide that the tenth is gone. Trips of a
    route that share no station, not even through other trips of it, count as lines of their own (<route_id>/<number>).
  - A line comes into question when it has at most MOST_LEFT of its fill-day trips on the service date (or none), and no more than that on the other
    days of that week with the same timetable (a school bus of every second day is not missing).
  - A line with leftovers needs an ordinary fill day: one more such day within a week has at least LIKE_FILL_DAY of its trips. A line without any
    trip left does not (it may run on Tuesdays only). On a weekend before Christmas both must also run on some day from 21 December on,
    or it was a special service.
  - Its stop pairs decide: how often are two neighbouring stops of the line served on the service date, by all lines together, compared with the fill
    day? Averaged over the line's rides. More than STILL_SERVED: the service is there, whatever it is called, and nothing is filled. Otherwise the
    line takes its trips from the fill day INSTEAD of its leftovers.
  - Buses in place of a train (lines named like a railway line) are never filled: their works are over.
  - On Fridays only lines that are filled from Monday to Thursday too, if both have the same fill day: night buses differ on Fridays for good reason.
  - A filled trip that another line runs anyway on the service date (same start, middle and end within TWICE_SECONDS) is left out.
"""
import collections
import datetime

MOST_LEFT, LIKE_FILL_DAY, STILL_SERVED, TWICE_SECONDS = 0.5, 0.8, 0.5, 3 * 60
RAIL_NAME = "^(S|RE|RB|RS|IRE|MEX|IC|ICE|FEX|EV|SEV)[ -]?[0-9]+"
SAME_TIMETABLE = {**{day: (0, 1, 2, 3) for day in range(4)}, 4: (0, 1, 2, 3, 4), 5: (5,), 6: (6,)}


def day_of(text):
    return datetime.datetime.strptime(text.replace("-", ""), "%Y%m%d").date()


def split_routes(connection):
    """Creates line_of(trip_id, route_id) and line_trips (date_trips with it): route_id is the part of the route that hangs together."""
    connection.execute("CREATE OR REPLACE TEMP TABLE all_trips AS SELECT DISTINCT trip_id, route_id FROM date_trips")
    connection.execute("""CREATE OR REPLACE TEMP TABLE first_stations AS SELECT trip_id, any_value(route_id) AS route_id, arg_min(station_id, stop_sequence) AS first
                          FROM stop_times JOIN all_trips USING(trip_id) JOIN stop_station USING(stop_id) GROUP BY trip_id""")
    above = {}

    def top(key):
        while above.setdefault(key, key) != key:
            above[key] = above[above[key]]
            key = above[key]
        return key

    for route, first, station in connection.execute("SELECT DISTINCT route_id, first, station_id FROM stop_times JOIN first_stations USING(trip_id) JOIN stop_station USING(stop_id)").fetchall():
        above[top((route, station))] = top((route, first))
    parts = collections.defaultdict(set)
    for key in above:
        parts[key[0]].add(top(key))
    number = {one: f"{route}/{index}" if len(tops) > 1 else route for route, tops in parts.items() for index, one in enumerate(sorted(tops), 1)}
    rows = [(*key, number[top(key)]) for key in above]
    connection.execute("CREATE OR REPLACE TEMP TABLE part_of AS SELECT unnest(?::VARCHAR[]) AS route_id, unnest(?::VARCHAR[]) AS first, unnest(?::VARCHAR[]) AS part", [list(column) for column in zip(*rows)])
    connection.execute("CREATE OR REPLACE TEMP TABLE line_of AS SELECT trip_id, part AS route_id FROM first_stations JOIN part_of USING(route_id, first)")
    connection.execute("CREATE OR REPLACE TEMP TABLE line_trips AS SELECT d.* REPLACE (l.route_id AS route_id) FROM date_trips d JOIN line_of l USING(trip_id)")
    print(f"routes that are several lines: {sum(len(tops) > 1 for tops in parts.values())}, lines in them: {sum(len(tops) for tops in parts.values() if len(tops) > 1)}")


def candidates(connection, counts, service_date, fill_date):
    """{route: (trips on the service date, trips on the fill day)} for the lines that come into question."""
    known = {date for days in counts.values() for date in days}
    service, fill = day_of(service_date), day_of(fill_date)

    def near(day, most):
        days = [day + datetime.timedelta(step) for step in range(-most, most + 1) if step]
        return [one for one in days if one in known and one.weekday() in SAME_TIMETABLE[day.weekday()]]

    same_week, around_fill = near(service, 4), near(fill, 7)
    after_christmas = [day for day in known if day >= datetime.date(fill.year, 12, 21)] if fill.weekday() >= 5 and fill.month == 12 and fill.day < 25 else []
    excluded = {row[0] for row in connection.execute(f"SELECT route_id FROM routes WHERE route_type::INTEGER = 3 AND regexp_matches(upper(coalesce(route_short_name, '')), '{RAIL_NAME}')").fetchall()}
    found = {}
    for route, days in counts.items():
        left, full = days.get(service, 0), days.get(fill, 0)
        if (full and left <= MOST_LEFT * full and route.split('/')[0] not in excluded
                and max((days.get(day, 0) for day in same_week), default=0) <= MOST_LEFT * full
                and (not left and not any(days.get(day, 0) for day in same_week) or not around_fill or max(days.get(day, 0) for day in around_fill) >= LIKE_FILL_DAY * full)
                and (not after_christmas or any(day in days for day in after_christmas))):
            found[route] = (left, full)
    return found


def still_served(connection, kind, service_date, fill_date, found):
    """{route: how much of the service at its stop pairs on the fill day is there on the service date, 0 to 1}."""
    connection.execute("CREATE OR REPLACE TEMP TABLE questioned (route_id VARCHAR)")
    connection.execute("INSERT INTO questioned SELECT unnest(?::VARCHAR[])", [list(found)])
    rides = """SELECT x.route_id, trip_id, ss.station_id AS a, lead(ss.station_id) OVER (PARTITION BY trip_id ORDER BY stop_sequence) AS b
               FROM stop_times JOIN stop_station ss USING(stop_id) JOIN ({trips}) x USING(trip_id)"""
    pairs = "SELECT route_id, least(a, b) AS a, greatest(a, b) AS b, count(*) AS rides FROM ({rides}) WHERE b IS NOT NULL AND a <> b GROUP BY ALL"
    # on the service date: what the day has so far (the trains can come from a date of their own); on the fill day: all that ran
    now = f"SELECT d.trip_id, t.route_id FROM service_day_trips d JOIN line_of t USING(trip_id) WHERE d.kind = '{kind}'"
    then = f"SELECT trip_id, route_id FROM line_trips WHERE date::VARCHAR = '{fill_date}'"
    for table, trips in (("pairs_now", now), ("pairs_then", then)):
        connection.execute(f"CREATE OR REPLACE TEMP TABLE {table} AS {pairs.format(rides=rides.format(trips=trips))}")
    return dict(connection.execute("""
        WITH whole_now AS (SELECT a, b, sum(rides) AS rides FROM pairs_now GROUP BY ALL), whole_then AS (SELECT a, b, sum(rides) AS rides FROM pairs_then GROUP BY ALL)
        SELECT p.route_id, sum(p.rides * least(1, coalesce(n.rides, 0) / t.rides)) / sum(p.rides)
        FROM pairs_then p JOIN questioned USING(route_id) JOIN whole_then t USING(a, b) LEFT JOIN whole_now n USING(a, b) GROUP BY p.route_id""").fetchall())


def run_anyway(connection, kind, fill_date, routes):
    """The fill-day trips of these routes that another line runs on the service date."""
    if not routes:
        return []
    connection.execute("CREATE OR REPLACE TEMP TABLE questioned (route_id VARCHAR)")
    connection.execute("INSERT INTO questioned SELECT unnest(?::VARCHAR[])", [list(routes)])
    lost = collections.defaultdict(list)
    for route, trip, station, arrives, leaves in connection.execute(
            f"""SELECT x.route_id, trip_id, ss.station_id, st.arrival_seconds, st.departure_seconds FROM stop_times st JOIN stop_station ss USING(stop_id)
                JOIN (SELECT trip_id, route_id FROM line_trips WHERE date::VARCHAR = '{fill_date}' AND route_id IN (SELECT route_id FROM questioned)) x USING(trip_id)
                ORDER BY trip_id, st.stop_sequence""").fetchall():
        lost[route, trip].append((station, arrives, leaves))
    ends = {key: (stops[0], stops[len(stops) // 2], stops[-1]) for key, stops in lost.items()}
    connection.execute("CREATE OR REPLACE TEMP TABLE end_places (station_id VARCHAR)")
    connection.execute("INSERT INTO end_places SELECT unnest(?::VARCHAR[])", [list({stop[0] for three in ends.values() for stop in three})])
    calls, at = collections.defaultdict(list), collections.defaultdict(dict)
    for route, trip, station, arrives, leaves in connection.execute(
            f"""SELECT t.route_id, trip_id, ss.station_id, st.arrival_seconds, st.departure_seconds FROM stop_times st JOIN stop_station ss USING(stop_id)
                JOIN service_day_trips d USING(trip_id) JOIN line_of t USING(trip_id)
                WHERE d.kind = '{kind}' AND ss.station_id IN (SELECT station_id FROM end_places)""").fetchall():
        calls[station].append((leaves, trip, route))
        at[station][trip] = max(arrives, at[station].get(trip, 0))

    def carried(start, end, own):
        there = at.get(end[0], {})
        return start[0] == end[0] or any(abs(leaves - start[2]) <= TWICE_SECONDS and route != own and abs(there.get(trip, -86400) - end[1]) <= TWICE_SECONDS
                                         for leaves, trip, route in calls.get(start[0], ()))

    return [(route, trip) for (route, trip), (start, middle, end) in ends.items() if carried(start, middle, route) and carried(middle, end, route)]


def fill(connection, choices, operators={}):
    """Fills service_day_trips. choices is {kind: (service date, fill date or None, train date or None)}, operators {kind: name}: only its lines, and all without a trip. Needs date_trips, stop_station, and
    service_day_trips with the trips of the service dates."""
    split_routes(connection)
    names = {row[0]: f"{row[1]} ({row[2]})" for row in connection.execute(
        "SELECT route_id, coalesce(route_short_name, '?'), coalesce(agency_name, '?') FROM routes LEFT JOIN agency USING(agency_id)").fetchall()}
    all_counts = {True: collections.defaultdict(dict), False: collections.defaultdict(dict)}     # with the trains, without them
    for route, date, with_trains, trips in connection.execute("SELECT route_id, date::VARCHAR, with_trains, count(*) FROM line_trips GROUP BY ALL").fetchall():
        for trains_too in ((True,) if with_trains else (True, False)):
            all_counts[trains_too][route][day_of(date)] = trips
    filled = {}
    for kind in ("weekday", "friday", "saturday", "sunday"):
        service_date, fill_date, train_date = choices[kind]            # with a date of their own the trains are never filled
        if not fill_date:
            continue
        if operators.get(kind):
            found = {route: (0, trips) for route, trips in connection.execute("""SELECT route_id, count(DISTINCT trip_id) FROM line_trips JOIN agency USING(agency_id)
                         WHERE agency_name = ? AND date::VARCHAR = ? AND route_id NOT IN (SELECT route_id FROM line_trips WHERE date::VARCHAR = ?) GROUP BY ALL""",
                         [operators[kind], fill_date, service_date]).fetchall()}
            assert found, f"{kind}: {operators[kind]} has no line to fill from {fill_date}"
            served = {}
        else:
            found = candidates(connection, all_counts[not train_date], service_date, fill_date)
            served = still_served(connection, kind, service_date, fill_date, found) if found else {}
        filled[kind] = {route for route in found if served.get(route, 0) <= STILL_SERVED}
        if kind == "friday" and choices["weekday"][1] == fill_date:
            filled[kind] &= filled["weekday"]
        twice = run_anyway(connection, kind, fill_date, filled[kind])
        connection.execute("CREATE OR REPLACE TEMP TABLE filled_routes (route_id VARCHAR)")
        connection.execute("INSERT INTO filled_routes SELECT unnest(?::VARCHAR[])", [list(filled[kind])])
        connection.execute("CREATE OR REPLACE TEMP TABLE run_twice (trip_id VARCHAR)")
        connection.execute("INSERT INTO run_twice SELECT unnest(?::VARCHAR[])", [[trip for _, trip in twice]])
        connection.execute("DELETE FROM service_day_trips WHERE kind = ? AND trip_id IN (SELECT trip_id FROM line_of JOIN filled_routes USING(route_id))", [kind])
        connection.execute("""INSERT INTO service_day_trips SELECT ?, trip_id, route_type, agency_id, true FROM line_trips JOIN filled_routes USING(route_id)
                              WHERE date::VARCHAR = ? AND trip_id NOT IN (SELECT trip_id FROM run_twice)""", [kind, fill_date])
        left_out = collections.Counter(route for route, _ in twice)
        for route in sorted(found, key=lambda route: (route not in filled[kind], found[route][0] - found[route][1], route)):
            left, full = found[route]
            print(f"{kind} {'filled' if route in filled[kind] else 'not filled'}: line {names[route.split('/')[0]]} {route}, {left} trips instead of {full}, its stop pairs still have {served.get(route, 0):.0%} of the rides"
                  + (f", {left_out[route]} trips left out because another line runs them" if left_out[route] else ""))
        for label, chosen in (("filled", filled[kind]), ("not filled, their stops are still served", set(found) - filled[kind])):
            print(f"{kind} {label}: {len(chosen)} lines, {sum(found[route][1] for route in chosen):,} trips on {fill_date}; {sum(not found[route][0] for route in chosen)} of them had none left on {service_date}")
