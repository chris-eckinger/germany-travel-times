"""Joins the French timetable files into one timetable without double trips, in the form the other scripts read.

  python3 -I prep/france_merge.py <loaded feeds folder> <index.json> <countries/france-sources.json> <work folder> <timetable.zip> <version> [<platforms.json>]

Written: <work>/feed.duckdb (the tables of load_feed.py), <work>/sources.json (what every file gave) and <timetable.zip>, the joined
timetable as GTFS, on the four dates of our days. Ids are "<file>:<the file's own id>", so every trip names its source.
<version> says which licences may be used (settings, "versions"): open, odbl or full. <platforms.json> comes from
walking/france_platforms.py: the numbers of the platforms on the map, for the size of the train stations; no French file has them.

 1. Days. Every file gives its trips of the four main days. A file that has no trips in that week, or far fewer than on the same
    weekday in the weeks around, gives those of another date instead (settings, "days"; listed in sources.json). A file with trips
    in the Christmas holidays only gives those (settings, "days", "holiday"; no Friday there is a working day, so a Wednesday stands in). Lines
    that stop at New Year are carried on ("carried_on"), some places get their Monday trips ("also"). The trains of SNCF
    are compared with the other files on the main days and then exchanged for those of other dates ("exchange").
 2. Double trips. The files stand in an order (settings, "first", then those with January dates, then by size). A trip goes if a file further up has a trip that calls
    near the same places (350 m) within a minute for at least 80% of its stops. If half the trips of a line go that way, or a file
    further up has a line of the same name with the same stops, it is the same line in another edition, and the rest goes too.
 3. Stations. Stops with the same name within 200 m (400 m between train stations) become one station, across files; platforms stay with
    the station their file gives, unless that lies far away. Two trips alike in every stop and time are one; so is a trip of which
    another company in the same file has at least 80% of the calls, within 200 m and a minute.
    The trip that stays may be boarded and left wherever one of the two allows it.
    Paris gives a time for every way from platform to platform; a station has one change time here, so it gets the middle one. Elsewhere
    values under five minutes at a train station come from a bus operator and are left out: the scheme in change_scheme.py holds there.
 4. Times that run backwards are set right: a jump of more than 12 hours is midnight, everything else waits for the time before.
"""
import collections
import json
import math
import os
import statistics
import sys
import time
import unicodedata
import zipfile

import duckdb
import numpy as np
import pandas
import shapely

loaded, index_path, settings_path, work, timetable, version = sys.argv[1:7]
platforms_path = sys.argv[7] if len(sys.argv) > 7 else None
started = time.time()
settings = json.load(open(settings_path, encoding="utf-8"))
index = {entry["resource"]: entry for entry in json.load(open(index_path))}
KINDS = ["weekday", "friday", "saturday", "sunday"]
MAIN, OTHER = settings["days"]["main"], settings["days"]["other"]
LICENCES, EXCHANGE = settings["versions"][version], settings["days"]["exchange"]


def say(*words):
    print(f"[{time.time() - started:4.0f} s]", *words, flush=True)


# 1. which file gives which date
chosen_dates, sizes, left_out = {}, {}, {}
for feed in sorted(os.listdir(loaded)):
    if not os.path.exists(f"{loaded}/{feed}/counts.json"):
        continue
    reason = settings["left_out"].get(feed)
    if not reason and LICENCES and index[feed]["licence"] not in LICENCES:
        reason = f"licence {index[feed]['licence']} is not part of the version \"{version}\""
    if reason:
        left_out[feed] = reason
        continue
    counts = json.load(open(f"{loaded}/{feed}/counts.json"))["trips_by_date"]
    dates, january = {}, any(number for date, number in counts.items() if "20270104" <= date)
    for kind in KINDS:
        main = counts.get(MAIN[kind], 0)
        of_year = [[counts[date] for date in OTHER[kind] if date[:4] == year and counts.get(date)] for year in ("2027", "2026")]
        usual = statistics.median(of_year[0] or of_year[1] or [0])           # January if the file has any, else December
        enough = [date for date in OTHER[kind] if counts.get(date) and counts[date] >= 0.7 * usual]
        if january:                                                          # buses on December Sundays only are Christmas shopping, no Sunday service
            enough = [date for date in enough if date[:4] == "2027"]
        if kind in settings["days"]["instead"].get(feed, {}):                    # chosen by hand: a line closed on the main day
            dates[kind] = settings["days"]["instead"][feed][kind]
        elif main and main >= 0.7 * usual:
            dates[kind] = MAIN[kind]
        elif enough:
            dates[kind] = enough[0]
    if not dates:                                            # the file holds nothing but the Christmas holidays: their timetable is better than none
        dates = {kind: date for kind in KINDS for date in [next((date for date in settings["days"]["holiday"][kind] if counts.get(date)), None)] if date}
    if dates:
        chosen_dates[feed], sizes[feed] = dates, max(counts.get(date, 0) for date in dates.values())
    else:
        left_out[feed] = "no trips on any of the days looked at (expired, not yet valid or demand services only)"
order = [feed for feed in settings["first"] if feed in chosen_dates] + sorted((feed for feed in chosen_dates if feed not in settings["first"]), key=lambda feed: (feed in settings["last"], any(date[:4] == "2026" for date in chosen_dates[feed].values()), -sizes[feed], feed))
say(f"{len(order)} files with trips, {len(left_out)} left out; {sum(any(dates.get(kind, MAIN[kind]) != MAIN[kind] for kind in KINDS) for dates in chosen_dates.values())} of them give another date for some kind of day")

target = f"{work}/feed.duckdb"
if os.path.exists(target):
    os.remove(target)
connection = duckdb.connect(target)
connection.execute(f"PRAGMA memory_limit='7GB'; PRAGMA threads=4; SET preserve_insertion_order=false; SET temp_directory='{work}/tmp'")
connection.execute("""CREATE TEMP TABLE runs (n BIGINT, place_in_order INTEGER, feed VARCHAR, trip VARCHAR, route VARCHAR, days UTINYINT, number VARCHAR);
    CREATE TEMP TABLE events (n BIGINT, place INTEGER, stop VARCHAR, arrival INTEGER, departure INTEGER, can_board BOOLEAN, can_alight BOOLEAN);
    CREATE TEMP TABLE all_stops (stop VARCHAR, name VARCHAR, latitude DOUBLE, longitude DOUBLE, parent VARCHAR);
    CREATE TEMP TABLE all_routes (route VARCHAR, operator VARCHAR, line VARCHAR, route_type INTEGER, original INTEGER);
    CREATE TEMP TABLE all_transfers (start VARCHAR, finish VARCHAR, kind VARCHAR, seconds INTEGER, from_route VARCHAR, to_route VARCHAR, from_trip VARCHAR, to_trip VARCHAR)""")
count = 0
for number, feed in enumerate(order):
    folder = f"{loaded}/{feed}"
    days = " UNION ALL ".join(f"SELECT service_id, {1 << KINDS.index(kind)} AS bit FROM '{folder}/active.parquet' WHERE date='{date}'" for kind, date in chosen_dates[feed].items())
    days += "".join(f" UNION ALL SELECT service_id, {16 << KINDS.index(kind)} FROM '{folder}/active.parquet' WHERE date='{date}'" for kind, date in EXCHANGE.get(feed, {}).items())
    without = " AND ".join(f"NOT regexp_matches(coalesce(r.operator,''), '{pattern}')" for pattern in settings["operators_left_out"]) or "true"
    connection.execute(f"""INSERT INTO runs SELECT {count} + row_number() OVER (ORDER BY t.trip_id), {number}, '{feed}', '{feed}:'||t.trip_id, '{feed}:'||t.route_id, d.days, coalesce({'t.trip_headsign' if feed in settings['number_is_headsign'] else 't.trip_short_name'}, '')
        FROM '{folder}/trips.parquet' t JOIN (SELECT service_id, bit_or(bit) AS days FROM ({days}) GROUP BY 1) d USING(service_id) JOIN '{folder}/routes.parquet' r USING(route_id)
        WHERE {without} AND r.route_type <> 1100""")
    connection.execute(f"""INSERT INTO events SELECT r.n, e.place, '{feed}:'||e.stop_id, e.arrival, e.departure, e.pickup<>'1', e.dropoff<>'1' FROM '{folder}/times.parquet' e JOIN runs r ON r.trip = '{feed}:'||e.trip_id WHERE r.place_in_order={number}""")
    connection.execute(f"""INSERT INTO all_stops SELECT '{feed}:'||s.stop_id, any_value(coalesce(s.stop_name, p.stop_name, '')), any_value(coalesce(try_cast(s.stop_lat AS DOUBLE), try_cast(p.stop_lat AS DOUBLE))), any_value(coalesce(try_cast(s.stop_lon AS DOUBLE), try_cast(p.stop_lon AS DOUBLE))),
        any_value(CASE WHEN p.stop_id IS NOT NULL AND p.stop_id<>s.stop_id THEN '{feed}:'||p.stop_id END) FROM '{folder}/stops.parquet' s LEFT JOIN '{folder}/stops.parquet' p ON p.stop_id=s.parent_station WHERE s.stop_id IS NOT NULL GROUP BY s.stop_id""")
    connection.execute(f"INSERT INTO all_routes SELECT '{feed}:'||route_id, any_value(operator), any_value(CASE WHEN line='' THEN line_name ELSE line END), any_value(route_type), any_value(route_type_original) FROM '{folder}/routes.parquet' GROUP BY route_id")
    p = lambda column: f"CASE WHEN {column} IS NOT NULL THEN '{feed}:'||{column} END"
    connection.execute(f"""INSERT INTO all_transfers SELECT DISTINCT {p('from_stop_id')}, {p('to_stop_id')}, coalesce(transfer_type,'0'), try_cast(try_cast(min_transfer_time AS DOUBLE) AS INTEGER), {p('from_route_id')}, {p('to_route_id')}, {p('from_trip_id')}, {p('to_trip_id')}
        FROM '{folder}/transfers.parquet' WHERE from_stop_id IS NOT NULL AND to_stop_id IS NOT NULL""")
    # single trips whose times cannot be right (settings, "trips_left_out")
    for trip in settings.get("trips_left_out", {}).get(feed, []):
        gone = connection.execute("DELETE FROM runs WHERE trip=? RETURNING n", [f"{feed}:{trip}"]).fetchall()
        assert gone, f"{feed}: no trip {trip} to leave out: has the file been loaded again? Then the entry can go"
        connection.execute("DELETE FROM events WHERE n=?", list(gone[0]))
        say(f"{feed}: {trip} left out")
    count = connection.execute("SELECT coalesce(max(n),0) FROM runs").fetchone()[0]
    # lines that stop at New Year while the file goes on, most likely because the company has not entered them yet: those of an ordinary December day (settings, "carried_on")
    for rule in settings["days"].get("carried_on", {}).get(feed, []):
        names = {key: ", ".join("'" + name.replace("'", "''") + "'" for name in rule.get(key, [])) for key in ("operators", "without")}
        connection.execute(f"""CREATE OR REPLACE TEMP TABLE more AS WITH dates(date, bit) AS (VALUES {", ".join(f"('{date}', {1 << KINDS.index(kind)})" for kind, date in rule["dates"].items())}),
              ended AS (SELECT t.route_id FROM '{folder}/trips.parquet' t JOIN '{folder}/active.parquet' USING(service_id) JOIN '{folder}/routes.parquet' r USING(route_id)
                WHERE r.operator IN ({names["operators"]}) {f"AND r.line NOT IN ({names['without']})" if names["without"] else ""} GROUP BY 1 HAVING max(date) < '20270104')
            SELECT '{feed}:'||t.trip_id AS trip, '{feed}:'||t.route_id AS route, bit_or(d.bit)::UTINYINT AS days FROM '{folder}/trips.parquet' t SEMI JOIN ended USING(route_id) JOIN '{folder}/active.parquet' USING(service_id) JOIN dates d USING(date) GROUP BY 1, 2""")
        connection.execute(f"INSERT INTO runs SELECT {count} + row_number() OVER (ORDER BY trip), {number}, '{feed}', trip, route, days, '' FROM more WHERE trip NOT IN (SELECT trip FROM runs)")
        connection.execute(f"INSERT INTO events SELECT r.n, e.place, '{feed}:'||e.stop_id, e.arrival, e.departure, e.pickup<>'1', e.dropoff<>'1' FROM '{folder}/times.parquet' e JOIN runs r ON r.trip='{feed}:'||e.trip_id WHERE r.n>{count}")
        for operator in rule["operators"]:
            found = connection.execute(f"SELECT count(*), count(*) FILTER (WHERE (days & 1)>0), count(DISTINCT route) FROM more JOIN '{folder}/routes.parquet' r ON '{feed}:'||r.route_id=route WHERE r.operator=?", [operator]).fetchone()
            assert found[0], f"{feed}: nothing of {operator} to carry on: has the file been loaded again? Then the rule can go"
            say(f"{feed}: {operator}: {found[2]} lines that end before 4 January are carried on, {found[1]} trips Monday to Thursday")
        count = connection.execute("SELECT coalesce(max(n),0) FROM runs").fetchone()[0]
    # places with buses on Friday, at the weekend and on a Monday or Tuesday, but none on our day: that day's trips to them come along (settings, "also")
    for kind, (date, lines) in settings["days"].get("also", {}).get(feed, {}).items():
        bit, listed = 1 << KINDS.index(kind), ", ".join(f"'{line}'" for line in lines)
        connection.execute(f"""CREATE OR REPLACE TEMP TABLE more AS WITH served AS (SELECT DISTINCT stop FROM events JOIN runs USING(n) WHERE place_in_order={number} AND (days & {bit}) > 0)
            SELECT DISTINCT '{feed}:'||t.trip_id AS trip, '{feed}:'||t.route_id AS route FROM '{folder}/trips.parquet' t JOIN '{folder}/routes.parquet' r USING(route_id) JOIN '{folder}/times.parquet' e USING(trip_id)
            WHERE r.line IN ({listed}) AND t.service_id IN (SELECT service_id FROM '{folder}/active.parquet' WHERE date='{date}') AND '{feed}:'||e.stop_id NOT IN (SELECT stop FROM served)""")
        connection.execute(f"UPDATE runs SET days=(days | {bit})::UTINYINT WHERE trip IN (SELECT trip FROM more)")
        connection.execute(f"INSERT INTO runs SELECT {count} + row_number() OVER (ORDER BY trip), {number}, '{feed}', trip, route, {bit}, '' FROM more WHERE trip NOT IN (SELECT trip FROM runs)")
        connection.execute(f"INSERT INTO events SELECT r.n, e.place, '{feed}:'||e.stop_id, e.arrival, e.departure, e.pickup<>'1', e.dropoff<>'1' FROM '{folder}/times.parquet' e JOIN runs r ON r.trip='{feed}:'||e.trip_id WHERE r.n>{count}")
        added = connection.execute("SELECT count(*) FROM more").fetchone()[0]
        assert added, f"{feed}: no trips of {date} on {lines} to places without any"
        say(f"{feed}: {kind} gets {added} trips of {date} on the lines {', '.join(lines)}, to places without any on the main day")
        count = connection.execute("SELECT coalesce(max(n),0) FROM runs").fetchone()[0]
one = lambda query: connection.execute(query).fetchone()[0]
say(f"{one('SELECT count(*) FROM runs'):,} trips and {one('SELECT count(*) FROM events'):,} stop events read")

# stops without a usable position, and trips in the overseas areas; trips that run only abroad (Eurostar) stay for the joining
connection.execute("CREATE TEMP TABLE odd AS SELECT stop FROM all_stops WHERE latitude IS NULL OR longitude IS NULL OR latitude NOT BETWEEN 34 AND 62 OR longitude NOT BETWEEN -11 AND 30")
say("stop events at stops without a usable position, left out:", one("SELECT count(*) FROM events SEMI JOIN odd USING(stop)"))
connection.execute("DELETE FROM events WHERE stop IN (SELECT stop FROM odd)")
say("trips with no stop left (overseas areas), left out:", one("SELECT count(*) FROM runs ANTI JOIN events USING(n)"))
connection.execute("DELETE FROM runs WHERE n NOT IN (SELECT n FROM events)")

# 4. times that run backwards
connection.execute("""CREATE TEMP TABLE fixed AS WITH a AS (SELECT *, lag(departure) OVER w AS before FROM events WINDOW w AS (PARTITION BY n ORDER BY place)),
    b AS (SELECT *, 86400*sum(CASE WHEN before-arrival > 43200 THEN 1 ELSE 0 END) OVER (PARTITION BY n ORDER BY place) AS plus FROM a),
    c AS (SELECT n, place, stop, arrival AS was_arrival, departure AS was_departure, arrival+plus AS arrival, departure+plus + CASE WHEN arrival-departure > 43200 THEN 86400 ELSE 0 END AS departure, can_board, can_alight FROM b),
    d AS (SELECT *, max(greatest(arrival,departure)) OVER (PARTITION BY n ORDER BY place ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING) AS latest FROM c)
    SELECT n, place, stop, greatest(arrival, coalesce(latest,arrival))::INTEGER AS arrival, greatest(arrival, departure, coalesce(latest,arrival))::INTEGER AS departure, can_board, can_alight, was_arrival, was_departure FROM d""")
say("stop events whose times were set right:", one("SELECT count(*) FROM fixed WHERE arrival<>was_arrival OR departure<>was_departure"), "in trips:", one("SELECT count(DISTINCT n) FROM fixed WHERE arrival<>was_arrival OR departure<>was_departure"))
connection.execute("DROP TABLE events; CREATE TEMP TABLE events AS SELECT n, row_number() OVER (PARTITION BY n ORDER BY place)::INTEGER AS place, stop, arrival, departure, can_board, can_alight FROM fixed; DROP TABLE fixed")

# 2. double trips
connection.execute("""CREATE TEMP TABLE points AS SELECT e.n, e.place, r.place_in_order AS f, r.days, (s.longitude*76500)::BIGINT AS x, (s.latitude*111195)::BIGINT AS y, e.departure//60 AS m
        FROM events e JOIN runs r USING(n) JOIN all_stops s USING(stop);
    CREATE TEMP TABLE lengths AS SELECT n, count(*) AS stops, any_value(f) AS f FROM points GROUP BY n;
    CREATE TEMP TABLE anchors AS SELECT p.*, stops FROM points p JOIN lengths l USING(n) WHERE place IN (1, stops, 1+stops//2)""")
connection.execute("""CREATE TEMP TABLE candidates AS SELECT n, other FROM (
      SELECT a.n, a.place, p.n AS other FROM (SELECT n, place, f, days, x, y, x//350+dx AS cx, y//350+dy AS cy, m+dm AS cm FROM anchors, (SELECT unnest([-1,0,1]) AS dx), (SELECT unnest([-1,0,1]) AS dy), (SELECT unnest([-1,0,1]) AS dm)) a
      JOIN (SELECT *, x//350 AS cx, y//350 AS cy FROM points) p ON p.cx=a.cx AND p.cy=a.cy AND p.m=a.cm
      WHERE p.f<a.f AND (p.days&a.days)>0 AND (p.x-a.x)*(p.x-a.x)+(p.y-a.y)*(p.y-a.y)<=122500) GROUP BY n, other HAVING count(DISTINCT place)>=2""")
say(f"{one('SELECT count(*) FROM candidates'):,} pairs of trips looked at closely")
connection.execute("""CREATE TEMP TABLE pairs AS SELECT c.n, c.other, count(DISTINCT a.place) AS found, coalesce(corr(a.place, b.place), 1) AS way FROM candidates c JOIN points a ON a.n=c.n JOIN points b ON b.n=c.other AND abs(a.m-b.m)<=1 AND (b.x-a.x)*(b.x-a.x)+(b.y-a.y)*(b.y-a.y)<=122500 GROUP BY 1,2;
    CREATE TEMP TABLE same AS SELECT p.n, p.other, (r.days & o.days) AS days FROM pairs p JOIN lengths l USING(n) JOIN runs r ON r.n=p.n JOIN runs o ON o.n=p.other WHERE found >= 0.8*stops AND way > 0;     -- the other way round at the same minute (a bus on request that lists its area) is no copy
    CREATE TEMP TABLE double AS SELECT n, bit_or(days) AS days FROM same GROUP BY n""")
say(f"{one('SELECT count(*) FROM double'):,} trips are in a file further up")
# lines of which at least half went, and lines of the same name with the same stops further up
connection.execute("""CREATE TEMP TABLE line_share AS SELECT r.route, count(*) AS trips, count(d.n) AS gone FROM runs r LEFT JOIN double d USING(n) GROUP BY 1;
    CREATE TEMP TABLE line_stops AS SELECT DISTINCT r.route, r.place_in_order AS f, regexp_replace(lower(coalesce(a.line,'')), '^(ligne|bus|tram|car)? *0*', '') AS line, a.route_type=2 AS train, p.x//200*200+100 AS x, p.y//200*200+100 AS y FROM points p JOIN runs r USING(n) JOIN all_routes a USING(route) WHERE NOT EXISTS (SELECT 1 FROM double d WHERE d.n=p.n AND d.days=r.days);
    CREATE TEMP TABLE twins AS WITH number AS (SELECT route, count(*) AS stops FROM line_stops GROUP BY 1),
      met AS (SELECT DISTINCT a.route, b.route AS other, a.x, a.y FROM line_stops a JOIN line_stops b ON a.line=b.line AND a.line<>'' AND NOT a.train AND NOT b.train AND b.f<a.f AND abs(a.x-b.x)<=200 AND abs(a.y-b.y)<=200)
      SELECT route, arg_max(other, met) AS other FROM (SELECT route, other, count(*) AS met FROM met GROUP BY 1,2) JOIN number USING(route) WHERE met>=0.8*stops AND stops>=4 GROUP BY 1""")
connection.execute("""CREATE TEMP TABLE other_edition AS SELECT route FROM line_share JOIN all_routes USING(route) WHERE gone>=0.5*trips AND trips>gone AND route_type<>2 UNION SELECT route FROM twins""")
rest = connection.execute("SELECT count(*) FROM runs r SEMI JOIN other_edition USING(route) WHERE NOT EXISTS (SELECT 1 FROM double d WHERE d.n=r.n AND d.days=r.days)").fetchone()[0]
say(f"{one('SELECT count(*) FROM other_edition'):,} lines are another edition of a line further up ({one('SELECT count(*) FROM twins'):,} by name and stops); their other {rest:,} trips go too")
connection.execute("""CREATE TEMP TABLE kept AS SELECT r.n, r.feed, r.trip, r.route, (r.days & ~coalesce(d.days,0)::UTINYINT)::UTINYINT AS days FROM runs r LEFT JOIN double d USING(n) WHERE r.route NOT IN (SELECT route FROM other_edition);
    DELETE FROM kept WHERE days=0""")
for feed, dates in EXCHANGE.items():                                 # the bits of the other dates take the place of the main ones
    bits = sum(1 << KINDS.index(kind) for kind in dates)
    for table in ("kept", "runs"):
        connection.execute(f"UPDATE {table} SET days = ((days & {15 & ~bits}) | ((days >> 4) & {bits}))::UTINYINT WHERE feed='{feed}'")
    if feed in chosen_dates:
        chosen_dates[feed].update(dates)
connection.execute("DELETE FROM kept WHERE days=0")

# 3. stations
used = connection.execute("""SELECT s.stop, any_value(s.name), any_value(s.latitude), any_value(s.longitude), any_value(s.parent), bool_or(a.route_type=2) FROM events e JOIN kept k USING(n) JOIN all_routes a USING(route) JOIN all_stops s USING(stop) GROUP BY s.stop""").fetchall()
parents = {row[0]: row[1:] for row in connection.execute("SELECT s.stop, s.name, s.latitude, s.longitude FROM all_stops s WHERE stop IN (SELECT parent FROM all_stops)").fetchall()}
metres = lambda a, b, c, d: math.hypot((a - c) * 111195, (b - d) * 111195 * math.cos(math.radians(a)))
root_of, roots, far = {}, {}, 0
for stop, name, latitude, longitude, parent, train in used:
    root, facts = stop, (name, latitude, longitude)
    if parent in parents and parents[parent][1] is not None:
        if metres(latitude, longitude, *parents[parent][1:]) <= (1000 if train else 400):
            root, facts = parent, parents[parent]
        else:
            far += 1
    root_of[stop] = root
    roots[root] = (*facts, train or (root in roots and roots[root][3]))
plain = lambda name: " ".join("".join(letter if letter.isalnum() else " " for letter in unicodedata.normalize("NFKD", name.lower().replace("œ", "oe")) if not unicodedata.combining(letter)).split())
leader = {root: root for root in roots}


def lead(root):
    while leader[root] != root:
        leader[root] = root = leader[leader[root]]
    return root


CELL = 0.0055                                                       # a little over 400 m, north to south; two cells are looked at to either side
squares = collections.defaultdict(list)
for root in sorted(roots):
    name, latitude, longitude, train = roots[root]
    key, row, column = plain(name), int(latitude // CELL), int(longitude // CELL)
    if not key:
        continue
    for up in (-1, 0, 1):
        for right in (-2, -1, 0, 1, 2):
            for other in squares.get((key, row + up, column + right), ()):
                if metres(latitude, longitude, *roots[other][1:3]) <= (400 if train and roots[other][3] else 200):
                    leader[lead(root)] = lead(other)
    squares[key, row, column].append(root)
members = collections.defaultdict(list)
for root in roots:
    members[lead(root)].append(root)
say(f"{len(used):,} stops in use, {far:,} too far from the station their file names, {len(roots):,} stations in the files, {len(members):,} after joining")
rows = []
for head, group in members.items():
    rows.append((head, roots[head][0], sum(roots[root][1] for root in group) / len(group), sum(roots[root][2] for root in group) / len(group), None))
rows += [(root, roots[root][0], roots[root][1], roots[root][2], lead(root)) for root in roots if lead(root) != root]
rows += [(stop, name, latitude, longitude, lead(root_of[stop])) for stop, name, latitude, longitude, _, _ in used if stop not in roots]
connection.register("rows_view", pandas.DataFrame(rows, columns=["stop_id", "stop_name", "lat", "lon", "parent_station"]))
connection.execute("CREATE TABLE stops AS SELECT stop_id, stop_name, lat::VARCHAR AS stop_lat, lon::VARCHAR AS stop_lon, nullif(parent_station,'')::VARCHAR AS parent_station FROM rows_view")
# trips alike in every station, time and permission: one stays
connection.execute("""CREATE TEMP TABLE alike AS SELECT k.n, k.days, hash(list((coalesce(s.parent_station, s.stop_id), e.arrival, e.departure) ORDER BY e.place)) AS signature FROM kept k JOIN events e USING(n) JOIN stops s ON s.stop_id=e.stop GROUP BY k.n, k.days;
    CREATE TEMP TABLE final AS SELECT n, sum(bit)::UTINYINT AS days FROM (SELECT min(n) AS n, bit FROM alike, (SELECT unnest([1,2,4,8]) AS bit) WHERE (days & bit)>0 GROUP BY signature, bit) GROUP BY n""")
# a bus that two companies list in the same regional file: at least 80% of its calls stand in a trip of the other one, within 200 m and a minute; the trip with fewer calls goes
connection.execute("""CREATE TEMP TABLE calls AS SELECT p.n, p.f, f.days, p.place, p.x, p.y, p.m, r.operator, count(*) OVER (PARTITION BY p.n) AS stops FROM points p JOIN final f USING(n) JOIN kept k USING(n) JOIN all_routes r USING(route) WHERE r.route_type<>2;
    CREATE TEMP TABLE near AS SELECT n, other FROM (SELECT a.n, a.place, p.n AS other FROM (SELECT *, x//200+dx AS cx, y//200+dy AS cy, m+dm AS cm FROM calls, (SELECT unnest([-1,0,1]) AS dx), (SELECT unnest([-1,0,1]) AS dy), (SELECT unnest([-1,0,1]) AS dm)
        WHERE stops>=4 AND place IN (1, 2, stops-1, stops, 1+stops//2)) a JOIN (SELECT *, x//200 AS cx, y//200 AS cy FROM calls) p ON p.cx=a.cx AND p.cy=a.cy AND p.m=a.cm AND p.f=a.f
        WHERE p.operator<>a.operator AND (p.days & a.days)>0 AND (p.stops>a.stops OR (p.stops=a.stops AND p.n<a.n)) AND (p.x-a.x)*(p.x-a.x)+(p.y-a.y)*(p.y-a.y)<=40000) GROUP BY n, other HAVING count(DISTINCT place)>=2;
    CREATE TABLE listed_twice AS SELECT n, other, k.trip, o.trip AS stands_in, any_value(a.days & b.days)::UTINYINT AS days, count(DISTINCT a.place)/any_value(a.stops) AS share, any_value(a.stops) AS calls
      FROM near JOIN calls a USING(n) JOIN calls b ON b.n=other AND abs(a.m-b.m)<=1 AND (b.x-a.x)*(b.x-a.x)+(b.y-a.y)*(b.y-a.y)<=40000 JOIN kept k USING(n) JOIN kept o ON o.n=other GROUP BY 1, 2, 3, 4 HAVING count(DISTINCT a.place)>=0.8*any_value(a.stops) AND coalesce(corr(a.place, b.place), 1) > 0""")
say(f"{one('SELECT count(DISTINCT n) FROM listed_twice'):,} trips stand in a trip of another company in the same file and go")
connection.execute("""UPDATE final SET days=(final.days & ~i.days)::UTINYINT FROM (SELECT n, bit_or(days) AS days FROM listed_twice GROUP BY n) i WHERE i.n=final.n;
    DELETE FROM final WHERE days=0""")
# the trip that stays may be boarded and left wherever one of its copies may (one company closes the stops inside the other's town); copies of the same calls and those from "same" and "listed_twice"
connection.execute("""CREATE TEMP TABLE copies AS SELECT DISTINCT n AS gone, other AS stays FROM (SELECT n, other FROM same UNION SELECT n, other FROM listed_twice
          UNION SELECT a.n, b.n FROM alike a JOIN alike b ON a.signature=b.signature AND a.n<>b.n AND (a.days & b.days)>0) WHERE other IN (SELECT n FROM final) AND n NOT IN (SELECT n FROM final);
    CREATE TEMP TABLE opened AS SELECT c.stays AS n, p.place, bool_or(a.can_board AND c.place<l.stops) AS can_board, bool_or(a.can_alight AND c.place>1) AS can_alight
      FROM (SELECT c.gone, c.stays, a.place, arg_min(b.place, (b.x-a.x)*(b.x-a.x)+(b.y-a.y)*(b.y-a.y)) AS there FROM copies c JOIN points a ON a.n=c.gone JOIN points b ON b.n=c.stays AND abs(a.m-b.m)<=1 AND (b.x-a.x)*(b.x-a.x)+(b.y-a.y)*(b.y-a.y)<=122500 GROUP BY 1, 2, 3) c
      JOIN events a ON a.n=c.gone AND a.place=c.place JOIN lengths l ON l.n=c.gone JOIN events p ON p.n=c.stays AND p.place=c.there GROUP BY 1, 2;
    CREATE TEMP TABLE changed AS SELECT o.n, o.place, o.can_board OR e.can_board AS can_board, o.can_alight OR e.can_alight AS can_alight FROM opened o JOIN events e USING(n, place) JOIN lengths l USING(n)
      WHERE (o.can_board AND NOT e.can_board AND place<l.stops) OR (o.can_alight AND NOT e.can_alight AND place>1)""")
say(f"{one('SELECT count(DISTINCT n) FROM changed'):,} trips may be boarded or left at {one('SELECT count(*) FROM changed'):,} more stops, as in their copies")
connection.execute("UPDATE events SET can_board=c.can_board, can_alight=c.can_alight FROM changed c WHERE c.n=events.n AND c.place=events.place")
connection.execute(f"""CREATE TABLE trips AS SELECT k.trip AS trip_id, k.route AS route_id, k.trip AS service_id, r.number AS trip_short_name FROM kept k JOIN runs r USING(n) SEMI JOIN final USING(n);
    CREATE TABLE active AS SELECT date, k.trip AS service_id FROM final f JOIN kept k USING(n) JOIN (SELECT unnest([1,2,4,8]) AS bit, unnest({[MAIN[kind] for kind in KINDS]}) AS date) b ON (f.days & b.bit)>0;
    CREATE TABLE stop_times AS SELECT k.trip AS trip_id, e.stop AS stop_id, e.place AS stop_sequence, e.arrival AS arrival_seconds, e.departure AS departure_seconds, e.can_board, e.can_alight FROM events e JOIN kept k USING(n) SEMI JOIN final USING(n) ORDER BY trip_id, stop_sequence;
    CREATE TABLE routes AS SELECT route AS route_id, 'a:'||operator AS agency_id, line AS route_short_name, route_type::VARCHAR AS route_type, original::VARCHAR AS route_type_original FROM all_routes WHERE route IN (SELECT route_id FROM trips);
    CREATE TABLE agency AS SELECT DISTINCT agency_id, substr(agency_id,3) AS agency_name FROM routes;
    CREATE TABLE feed_info AS SELECT '{max(entry.get('updated') or '' for entry in index.values())[:10]}' AS feed_version, 'joined from the files in countries/france.md' AS feed_publisher_name""")
say(f"{one('SELECT count(*) FROM trips'):,} trips stay,", {kind: one(f"SELECT count(*) FROM active WHERE date='{MAIN[kind]}'") for kind in KINDS})

# the size of the train stations: the numbers of the platforms on the map, each given to the train stations next to it
if platforms_path:
    numbers = json.load(open(platforms_path))
    stations = connection.execute("""SELECT coalesce(s.parent_station, s.stop_id), any_value(h.stop_lat)::DOUBLE, any_value(h.stop_lon)::DOUBLE FROM stop_times e JOIN trips USING(trip_id) JOIN routes r USING(route_id)
        JOIN stops s USING(stop_id) JOIN stops h ON h.stop_id=coalesce(s.parent_station, s.stop_id) WHERE r.route_type='2' GROUP BY 1""").fetchall()
    flat = lambda latitude, longitude: shapely.points(np.asarray(longitude) * 76500, np.asarray(latitude) * 111195)
    tree = shapely.STRtree(flat([row[1] for row in stations], [row[2] for row in stations]))
    marks = flat([row[0] for row in numbers], [row[1] for row in numbers])
    which, near = tree.query(marks, predicate="dwithin", distance=600)
    metres_away = shapely.distance(marks[which], tree.geometries[near])
    closest = np.full(len(marks), np.inf)
    np.minimum.at(closest, which, metres_away)
    found = collections.defaultdict(set)
    for number, station, distance in zip(which.tolist(), near.tolist(), metres_away.tolist()):
        if distance <= closest[number] + 300:                         # a large station can stand in two files under two names
            found[stations[station][0]].add(numbers[number][2])
    connection.register("platform_view", pandas.DataFrame([(station, len(names)) for station, names in found.items()], columns=["station_id", "platforms"]))
    # those of 8 and more stand in countries.json as platform_counts, which prep/set_change_times.py reads: compare after a new build
    connection.execute("CREATE TABLE platform_counts AS SELECT station_id, platforms::INTEGER AS platforms FROM platform_view")
    say(f"platforms on the map at {len(found):,} of {len(stations):,} train stations")

# the joined timetable, with the change times
connection.execute("""CREATE TEMP TABLE changes AS SELECT t.*, coalesce(a.parent_station, a.stop_id) AS station, coalesce(a.parent_station, a.stop_id) = coalesce(b.parent_station, b.stop_id) AS inside FROM all_transfers t JOIN stops a ON a.stop_id=start JOIN stops b ON b.stop_id=finish;
    CREATE TEMP TABLE middle AS SELECT station, median(seconds)::INTEGER AS seconds FROM changes WHERE inside AND split_part(start, ':', 1) IN ('80921', '67595') AND kind='2' GROUP BY 1;
    CREATE TEMP TABLE by_train AS SELECT DISTINCT coalesce(s.parent_station, s.stop_id) AS station FROM stop_times e JOIN trips USING(trip_id) JOIN routes r USING(route_id) JOIN stops s USING(stop_id) WHERE r.route_type='2';
    DELETE FROM changes WHERE inside AND kind='2' AND seconds < 300 AND station IN (SELECT station FROM by_train) AND station NOT IN (SELECT station FROM middle)""")
clock = lambda column: f"printf('%02d:%02d:%02d', {column}//3600, {column}%3600//60, {column}%60)"
tables = {
    "agency": "SELECT agency_id, agency_name, 'https://transport.data.gouv.fr' AS agency_url, 'Europe/Paris' AS agency_timezone FROM agency ORDER BY 1",
    "stops": "SELECT stop_id, stop_name, stop_lat, stop_lon, CASE WHEN stop_id IN (SELECT parent_station FROM stops) THEN 1 ELSE 0 END AS location_type, parent_station FROM stops ORDER BY 1",
    "routes": "SELECT route_id, agency_id, route_short_name, route_type, route_type_original FROM routes ORDER BY 1",
    "trips": "SELECT trip_id, route_id, service_id, trip_short_name FROM trips ORDER BY 1",
    "calendar_dates": "SELECT service_id, date, 1 AS exception_type FROM active ORDER BY 1, 2",
    "stop_times": f"SELECT trip_id, stop_id, stop_sequence, {clock('arrival_seconds')} AS arrival_time, {clock('departure_seconds')} AS departure_time, CASE WHEN can_board THEN 0 ELSE 1 END AS pickup_type, CASE WHEN can_alight THEN 0 ELSE 1 END AS drop_off_type FROM stop_times ORDER BY trip_id, stop_sequence",
    "transfers": """SELECT DISTINCT start AS from_stop_id, finish AS to_stop_id, kind AS transfer_type, CASE WHEN inside AND m.seconds IS NOT NULL AND kind='2' THEN m.seconds WHEN c.seconds BETWEEN 0 AND 65534 THEN c.seconds END AS min_transfer_time,
        from_route AS from_route_id, to_route AS to_route_id, from_trip AS from_trip_id, to_trip AS to_trip_id FROM changes c LEFT JOIN middle m USING(station) ORDER BY ALL"""}
with zipfile.ZipFile(timetable, "w", zipfile.ZIP_BZIP2, compresslevel=9) as archive:
    for name, query in tables.items():
        connection.execute(f"COPY ({query}) TO '{work}/{name}.txt' (HEADER, DELIMITER ',', FORCE_QUOTE *)")     # quoted throughout: some ids hold commas
        archive.write(f"{work}/{name}.txt", f"{name}.txt")
        os.remove(f"{work}/{name}.txt")
say(f"timetable written, {os.path.getsize(timetable):,} bytes")

given = {row[0]: row[1:] for row in connection.execute("SELECT feed, count(*), " + ", ".join(f"count(*) FILTER (WHERE (days & {1 << i})>0)" for i in range(4)) + " FROM runs GROUP BY feed").fetchall()}
stayed = {row[0]: row[1:] for row in connection.execute("SELECT k.feed, count(*), " + ", ".join(f"count(*) FILTER (WHERE (f.days & {1 << i})>0)" for i in range(4)) + " FROM final f JOIN kept k USING(n) GROUP BY k.feed").fetchall()}
report = {"version": version, "left_out": {feed: {"reason": why, **{key: index.get(feed, {}).get(key) for key in ("dataset_title", "publisher", "licence", "page", "area", "title")}} for feed, why in left_out.items()}, "files": []}
for feed in order:
    entry = index.get(feed, {})
    report["files"].append({"file": feed, **{key: entry.get(key) for key in ("dataset_title", "title", "publisher", "licence", "page", "area", "updated", "start", "end")},
                            "dates": chosen_dates[feed], "trips": dict(zip(KINDS, given.get(feed, (0,) * 5)[1:])), "used": dict(zip(KINDS, stayed.get(feed, (0,) * 5)[1:]))})
json.dump(report, open(f"{work}/sources.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
say(f"{sum(any(entry['used'].values()) for entry in report['files'])} files are used")
