"""Merge the many timetable files of one country into one database, for the scripts that expect one feed.

Usage: python3 -I countries/iberia/merge_feeds.py <country> <folder of zips> <database_file> <temporary_folder> <transfers.zip> [--cleared-only | --private]

countries/<country>-feeds.json lists the files, best source first. Every id gets the file's key in front ("key:id"), so every trip shows its source.
With --cleared-only only the files whose licence is marked as cleared go in: this is the package that may be published. Files with
"stands_in_for" are cleared copies of a part of a larger file that is not cleared; they count only where the larger file does not go in.
With --private also those whose terms allow copying and calculating but whose publication is not settled ("private_use" in the list).
Creates agency, routes, trips, stops, stop_times, active, dates and feed_info as load_feed.py does, with these rules:
  - Dates. For each operator of each file and each kind of day the first candidate date is taken on which it runs at least
    95 % of the trips of its best candidate date in January; where January holds under half of what December holds (files that end
    with the year, or thin out), the December candidates count. Files marked "fixed_dates" (trains) take the first candidate
    whenever they run then. The chosen trips are entered under the first candidate's date. Table feed_days keeps every choice.
  - A line without a trip on the chosen day can take those of another ordinary day ("other_days" in the list).
  - "first_dates" names the date to try first, "friday_holds_weekend" files with the weekend timetable in their Friday.
  - Trips given by interval (frequencies.txt) become single trips (not where "ignore_intervals"
    says that the file lists the single trips as well). Missing times inside a trip are spread by distance.
  - Extended route types become basic ones. All times are on Central European clocks (Portugal: one hour is added).
  - Times that cannot be true. A stop timed before the one ahead of it: up to two minutes, it is moved up; after midnight, a day is
    added (and taken off where one ride would last over 24 hours); otherwise the stop is left out of the trip. A stop reached and left faster than any vehicle drives (a wrong position)
    is left out; a single such ride cuts the trip in two there, as does one of over 12 hours that is no ship. A trip too fast as a whole is left out. Table repairs counts all of it.
  - Buses with a time only every few stops, repeated at the stops between: the minutes are shared out by distance (spread_times.py).
  - Trips that touch the islands in the Atlantic (west of 10 degrees west) are left out, as are operators named in the list.
"""
import csv
import glob
import io
import itertools
import json
import os
import re
import shutil
import sys
import time
import zipfile

import duckdb

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "prep"))
from spread_times import spread as share_out

JANUARY = {"weekday": ["20270107", "20270113", "20270114", "20270112", "20270120"], "friday": ["20270108", "20270115", "20270122"],
           "saturday": ["20270102", "20270116", "20270109", "20270123"], "sunday": ["20270103", "20270117", "20270110", "20270124"]}
DECEMBER = {"weekday": ["20261217", "20261215", "20261222", "20261229"], "friday": ["20261218", "20261211"],
            "saturday": ["20261219", "20261212", "20261226"], "sunday": ["20261220", "20261213", "20261227"]}
STAND_IN = {"friday": "weekday", "weekday": "friday"}       # where a file holds no Friday at all, or only a Friday
KINDS = list(JANUARY)
WEST_LIMIT = -10.0
COMPANY = r"(?i)\b(S\.?[AL]\.?(U\.?)?|SCCL|SCP|C\.?B\.?|UTE|bus|autobus\w*|autocar\w*|transport\w*|empresa|serveis|servicios|ajuntament|FGC|renfe\w*|hife|avanza)(?!\w)"
CLOCK_SHIFT = {"Europe/Lisbon": 3600, "Europe/London": 3600}
COLUMNS = {
    "agency": ["agency_id", "agency_name", "agency_timezone"], "routes": ["route_id", "agency_id", "route_short_name", "route_long_name", "route_type"],
    "trips": ["trip_id", "route_id", "service_id", "trip_short_name"], "stops": ["stop_id", "stop_name", "stop_lat", "stop_lon", "parent_station"],
    "stop_times": ["trip_id", "stop_id", "stop_sequence", "arrival_time", "departure_time", "pickup_type", "drop_off_type"],
    "calendar": ["service_id", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday", "start_date", "end_date"],
    "calendar_dates": ["service_id", "date", "exception_type"], "frequencies": ["trip_id", "start_time", "end_time", "headway_secs"]}
BASIC_TYPE = """CASE WHEN t BETWEEN 0 AND 7 OR t IN (11, 12) THEN CASE t WHEN 11 THEN 3 WHEN 12 THEN 1 ELSE t END
  WHEN t BETWEEN 100 AND 199 THEN 2 WHEN t BETWEEN 200 AND 299 THEN 3 WHEN t BETWEEN 400 AND 499 THEN 1 WHEN t BETWEEN 700 AND 899 THEN 3
  WHEN t BETWEEN 900 AND 999 THEN 0 WHEN t BETWEEN 1000 AND 1099 OR t BETWEEN 1200 AND 1299 THEN 4 WHEN t BETWEEN 1300 AND 1399 THEN 6
  WHEN t BETWEEN 1400 AND 1499 THEN 7 END"""

country, folder, database_file, temporary_folder, transfers_file = sys.argv[1:6]
choice = "".join(sys.argv[6:])
assert choice in ("", "--cleared-only", "--private"), sys.argv[6:]
here = os.path.dirname(os.path.abspath(__file__))
feed_list = json.load(open(f"{here}/../countries/{country}-feeds.json", encoding="utf-8"))
allowed = lambda licence: not choice or licence["cleared"] or choice == "--private" and licence["private_use"]
feeds = [feed for feed in feed_list["feeds"] if allowed(feed_list["licences"][feed["licence"]])]
taken = {feed["key"] for feed in feeds}
feeds = [feed for feed in feeds if feed.get("stands_in_for") not in taken]
all_dates = sorted({day for table in (JANUARY, DECEMBER) for days in table.values() for day in days} | {entry["date"] for feed in feeds for entry in feed.get("other_days", [])})
started = time.time()
if os.path.exists(database_file):
    os.remove(database_file)
connection = duckdb.connect(database_file)
run = connection.execute
run("PRAGMA memory_limit='7GB'")
run("PRAGMA threads=4")
run(f"PRAGMA temp_directory='{temporary_folder}'")
run("PRAGMA preserve_insertion_order=false")
run("""CREATE TABLE agency (agency_id VARCHAR, agency_name VARCHAR);
CREATE TABLE routes (route_id VARCHAR, agency_id VARCHAR, route_short_name VARCHAR, route_long_name VARCHAR, route_type VARCHAR, route_type_original VARCHAR);
CREATE TABLE trips (trip_id VARCHAR, route_id VARCHAR, service_id VARCHAR, trip_short_name VARCHAR);
CREATE TABLE stops (stop_id VARCHAR, stop_name VARCHAR, stop_lat VARCHAR, stop_lon VARCHAR, parent_station VARCHAR);
CREATE TABLE stop_times (trip_id VARCHAR, stop_id VARCHAR, stop_sequence INTEGER, arrival_seconds INTEGER, departure_seconds INTEGER, can_board BOOLEAN, can_alight BOOLEAN);
CREATE TABLE active (date VARCHAR, service_id VARCHAR);
CREATE TABLE feed_days (feed VARCHAR, agency_id VARCHAR, agency_name VARCHAR, kind VARCHAR, date VARCHAR, trips INTEGER, best_january INTEGER, best_december INTEGER);
CREATE TABLE feed_order (feed VARCHAR, priority INTEGER)""")
transfer_rows, notes = [], []


def seconds(column):
    parts = f"string_split({column}, ':')"
    return (f"CASE WHEN regexp_full_match({column}, '\\d+:\\d+(:\\d+)?') THEN {parts}[1]::INTEGER*3600 + {parts}[2]::INTEGER*60"
            f" + coalesce(try_cast({parts}[3] AS INTEGER), 0) END")


def choose(counts, fixed, kind, first=None):
    """The date for one operator on one kind of day, or None. counts: {date: trips}."""
    best_january, best_december = (max((counts.get(day, 0) for day in table[kind]), default=0) for table in (JANUARY, DECEMBER))
    if first and counts.get(first, 0) >= 0.95 * best_january:
        return first, best_january, best_december
    if fixed and counts.get(JANUARY[kind][0]):
        return JANUARY[kind][0], best_january, best_december
    days, best = (DECEMBER[kind], best_december) if best_january * 2 < best_december else (JANUARY[kind], best_january)
    return next((day for day in days if best and counts.get(day, 0) >= 0.95 * best), None), best_january, best_december


for priority, feed in enumerate(feeds):
    key = feed["key"]
    work = f"{temporary_folder}/feed"
    shutil.rmtree(work, ignore_errors=True)
    os.makedirs(work)
    with zipfile.ZipFile(f"{folder}/{key}.zip") as archive:
        inside = {os.path.basename(name): name for name in archive.namelist() if name.endswith(".txt")}
        for table in COLUMNS:
            if table + ".txt" in inside:
                with archive.open(inside[table + ".txt"]) as source, open(f"{work}/{table}.txt", "wb") as target:
                    shutil.copyfileobj(source, target, 1 << 22)
        if "transfers.txt" in inside and not feed.get("ignore_change_times"):     # an operator's own rule would hold for all trains
            for row in csv.DictReader(io.TextIOWrapper(archive.open(inside["transfers.txt"]), "utf-8-sig", errors="replace")):
                transfer_rows.append((key, {(name or "").strip(): (value or "").strip() for name, value in row.items() if isinstance(value, str)}))
    for table, wanted in COLUMNS.items():
        path = f"{work}/{table}.txt"
        run(f"DROP {'VIEW' if table == 'stop_times' else 'TABLE'} IF EXISTS in_{table}")
        if not os.path.exists(path) or os.path.getsize(path) < 5:
            run(f"CREATE OR REPLACE TEMP TABLE in_{table} ({', '.join(name + ' VARCHAR' for name in wanted)})")
            continue
        with open(path, encoding="utf-8-sig", errors="replace") as handle:
            header = [name.strip() for name in next(csv.reader(handle))]
            empty = not handle.readline()
        if empty:
            run(f"CREATE OR REPLACE TEMP TABLE in_{table} ({', '.join(name + ' VARCHAR' for name in wanted)})")
            continue
        source = (f"read_csv('{path}', header=false, skip=1, all_varchar=true, delim=',', quote='\"', escape='\"', null_padding=true, strict_mode=false, "
                  f"auto_detect=false, columns={{{', '.join(repr(f'c{i}') + ': ' + repr('VARCHAR') for i in range(len(header)))}}})")
        fields = ", ".join(f"nullif(trim(c{header.index(name)}), '') AS {name}" if name in header else f"NULL::VARCHAR AS {name}" for name in wanted)
        run(f"CREATE OR REPLACE TEMP {'VIEW' if table == 'stop_times' else 'TABLE'} in_{table} AS SELECT {fields} FROM {source}")
    only_agency = run("SELECT coalesce(any_value(agency_id), '') FROM in_agency").fetchone()[0]
    zones = {row[0] for row in run("SELECT DISTINCT agency_timezone FROM in_agency WHERE agency_timezone IS NOT NULL").fetchall()}
    shift = {CLOCK_SHIFT.get(zone, 0) for zone in zones} or {0}
    assert len(shift) == 1, (key, zones)
    shift = shift.pop()
    run("CREATE OR REPLACE TEMP TABLE r AS SELECT route_id, coalesce(agency_id, ?) AS agency_id, route_short_name, route_long_name, "
        f"(SELECT {BASIC_TYPE} FROM (SELECT try_cast(route_type AS INTEGER) AS t)) AS route_type, route_type AS route_type_original FROM in_routes", [only_agency])
    for agency in feed.get("leave_out_agencies", []):
        run("DELETE FROM r WHERE agency_id = ?", [agency])
    for pattern in feed.get("leave_out_agencies_like", []):
        run("DELETE FROM r WHERE agency_id LIKE ?", [pattern])
    run("DELETE FROM r WHERE route_type IS NULL")
    run("CREATE OR REPLACE TEMP TABLE d AS SELECT unnest(?) AS date", [all_dates])
    run("""CREATE OR REPLACE TEMP TABLE a AS
        WITH named AS (SELECT date, dayname(strptime(date, '%Y%m%d')) AS day FROM d),
        regular AS (SELECT n.date, c.service_id FROM named n JOIN in_calendar c ON n.date BETWEEN c.start_date AND c.end_date AND
          CASE n.day WHEN 'Monday' THEN c.monday WHEN 'Tuesday' THEN c.tuesday WHEN 'Wednesday' THEN c.wednesday WHEN 'Thursday' THEN c.thursday
                     WHEN 'Friday' THEN c.friday WHEN 'Saturday' THEN c.saturday ELSE c.sunday END = '1')
        SELECT * FROM regular ANTI JOIN (SELECT date, service_id FROM in_calendar_dates WHERE exception_type = '2') x USING (date, service_id)
        UNION SELECT date, service_id FROM in_calendar_dates WHERE exception_type = '1' AND date IN (SELECT date FROM d)""")
    counts = {}
    for agency, day, trips in run("SELECT agency_id, date, count(DISTINCT trip_id) FROM in_trips JOIN r USING (route_id) JOIN a USING (service_id) GROUP BY ALL").fetchall():
        counts.setdefault(agency, {})[day] = trips
    names = dict(run("SELECT coalesce(agency_id, ''), any_value(agency_name) FROM in_agency GROUP BY 1").fetchall())
    if feed.get("hide_personal_names"):             # sole traders: the repository is public
        for agency in [agency for agency, name in names.items() if not re.search(COMPANY, name or "")]:
            names[agency] = "local operator"
            run("UPDATE in_agency SET agency_name = 'local operator' WHERE coalesce(agency_id, '') = ?", [agency])
    chosen = []
    for agency, by_day in sorted(counts.items()):
        picks = {kind: choose(by_day, feed.get("fixed_dates"), kind, feed.get("first_dates", {}).get(kind)) for kind in KINDS}
        for kind in KINDS:
            day, january, december = picks[kind]
            if day is None and kind in STAND_IN:
                day = picks[STAND_IN[kind]][0]
            if day:
                chosen.append((agency, kind, day))
            run("INSERT INTO feed_days VALUES (?, ?, ?, ?, ?, ?, ?, ?)", [key, f"{key}:{agency}", names.get(agency, agency), kind, day, by_day.get(day, 0), january, december])
    run("INSERT INTO feed_order VALUES (?, ?)", [key, priority])
    if not chosen:
        notes.append(f"{key}: nothing runs on any candidate date")
        continue
    run("CREATE OR REPLACE TEMP TABLE choice (agency_id VARCHAR, nominal VARCHAR, date VARCHAR)")
    connection.executemany("INSERT INTO choice VALUES (?, ?, ?)", [(agency, JANUARY[kind][0], day) for agency, kind, day in chosen])
    run("""CREATE OR REPLACE TEMP TABLE t AS SELECT DISTINCT ON (trip_id) trip_id, route_id, agency_id, service_id, trip_short_name FROM in_trips JOIN r USING (route_id)
           WHERE (agency_id, service_id) IN (SELECT agency_id, service_id FROM choice JOIN a USING (date))""")
    # Lines without a trip on the chosen day that run on another ordinary day ("other_days" in the list): copies of their trips on that day which call at one of the
    # stops named (or, with "missing", at any stop) where no trip of the chosen day calls; or, with "routes", all trips of these lines, while they have none on the chosen day.
    # They end by themselves when the line has trips of its own.
    run("CREATE OR REPLACE TEMP TABLE extra (trip_id VARCHAR, source VARCHAR, route_id VARCHAR, agency_id VARCHAR, service_id VARCHAR, trip_short_name VARCHAR, nominal VARCHAR)")
    for entry in feed.get("other_days", []):
        for kind in entry["kinds"]:
            before = run("SELECT count(*) FROM extra").fetchone()[0]
            run("""INSERT INTO extra WITH served AS (SELECT DISTINCT stop_id FROM in_stop_times JOIN t USING (trip_id) JOIN choice USING (agency_id) JOIN a USING (date, service_id) WHERE nominal = $nominal),
                     there AS (SELECT DISTINCT ON (trip_id) trip_id, route_id, agency_id, trip_short_name FROM in_trips JOIN r USING (route_id) JOIN a USING (service_id) WHERE date = $date)
                   SELECT trip_id || '~' || $date || $kind, trip_id, route_id, agency_id, '~' || $date || $kind, trip_short_name, $nominal FROM there WHERE trip_id IN
                     (SELECT trip_id FROM in_stop_times WHERE $routes IS NOT NULL OR stop_id NOT IN (SELECT stop_id FROM served) AND ($stops IS NULL OR list_contains($stops, stop_id)))
                     AND ($routes IS NULL OR route_id IN (SELECT route_id FROM r WHERE list_contains($routes, route_short_name) AND route_id NOT IN
                       (SELECT t.route_id FROM t JOIN choice USING (agency_id) JOIN a USING (date, service_id) WHERE nominal = $nominal)))
                     AND trip_id NOT IN (SELECT source FROM extra WHERE nominal = $nominal)""",
                {"nominal": JANUARY[kind][0], "date": entry["date"], "kind": kind, "stops": None if entry.get("stops", "missing") == "missing" else entry["stops"], "routes": entry.get("routes")})
            added = run("SELECT count(*) FROM extra").fetchone()[0] - before
            notes.append(f"{key}: {added} trips of {entry['date']} added for {kind}: {entry['line']}" + ("" if added else " (this entry is no longer needed)"))
    run("INSERT INTO t SELECT trip_id, route_id, agency_id, service_id, trip_short_name FROM extra")
    # Files whose Friday calendar holds the weekend's daytime timetable on top of that of Monday to Friday ("friday_holds_weekend"): Friday trips from 6 to 22 h that the weekend
    # has to the minute and Monday to Thursday does not have are taken out. The night buses of Friday evening stay.
    if feed.get("friday_holds_weekend"):
        run(f"""CREATE OR REPLACE TEMP TABLE ways AS SELECT nominal, trip_id, route_id, min(dep) AS start, string_agg(stop_id || '@' || dep, '>' ORDER BY q) AS way FROM
                (SELECT trip_id, stop_id, try_cast(stop_sequence AS INTEGER) AS q, {seconds('departure_time')} AS dep FROM in_stop_times) JOIN t USING (trip_id) JOIN choice USING (agency_id) JOIN a USING (date, service_id) GROUP BY ALL""")
        kind_is = lambda *kinds: "nominal IN (" + ", ".join(f"'{JANUARY[kind][0]}'" for kind in kinds) + ")"
        run(f"""CREATE OR REPLACE TEMP TABLE too_many AS SELECT trip_id FROM ways WHERE {kind_is('friday')} AND start BETWEEN 21600 AND 79199
                AND (route_id, way) IN (SELECT route_id, way FROM ways WHERE {kind_is('saturday', 'sunday')}) AND (route_id, way) NOT IN (SELECT route_id, way FROM ways WHERE {kind_is('weekday')})
                AND trip_id NOT IN (SELECT trip_id FROM ways WHERE NOT {kind_is('friday')})""")
        notes.append(f"{key}: {run('SELECT count(*) FROM too_many').fetchone()[0]} weekend trips taken out of Friday")
        run("DELETE FROM t WHERE trip_id IN (SELECT trip_id FROM too_many)")
    run("CREATE OR REPLACE TEMP TABLE calls AS SELECT * FROM in_stop_times WHERE trip_id IN (SELECT trip_id FROM t) UNION ALL BY NAME SELECT i.* REPLACE (x.trip_id AS trip_id) FROM in_stop_times i JOIN extra x ON x.source = i.trip_id")
    run(f"""CREATE OR REPLACE TEMP TABLE s AS SELECT stop_id, any_value(coalesce(stop_name, '')) AS stop_name, any_value(try_cast(stop_lat AS DOUBLE)) AS lat,
            any_value(try_cast(stop_lon AS DOUBLE)) AS lon, any_value(parent_station) AS parent FROM in_stops GROUP BY stop_id""")
    run("DELETE FROM s WHERE lat IS NULL OR lon IS NULL OR (abs(lat) < 1 AND abs(lon) < 0.001)")
    for stop in feed.get("leave_out_stops", []):
        run("DELETE FROM s WHERE stop_id = ?", [stop])
    run(f"""CREATE OR REPLACE TEMP TABLE e AS SELECT i.trip_id, i.stop_id, try_cast(try_cast(i.stop_sequence AS DOUBLE) AS INTEGER) AS q, {seconds('i.arrival_time')} AS arr,
            {seconds('i.departure_time')} AS dep, coalesce(i.pickup_type, '0') <> '1' AS can_board, coalesce(i.drop_off_type, '0') <> '1' AS can_alight, s.lat, s.lon
            FROM calls i JOIN t USING (trip_id) JOIN s USING (stop_id)""")
    run("DELETE FROM e WHERE trip_id IN (SELECT trip_id FROM e WHERE lon < ?)", [WEST_LIMIT])
    for trip, stop, _ in feed.get("leave_out_calls", []):       # single wrong times, each with its reason
        run("DELETE FROM e WHERE trip_id = ? AND stop_id = ?", [trip, stop])
    run("UPDATE e SET arr = coalesce(arr, dep), dep = coalesce(dep, arr) WHERE arr IS NULL OR dep IS NULL")
    missing = run("SELECT count(*) FROM e WHERE arr IS NULL").fetchone()[0]
    if missing:
        run("""CREATE OR REPLACE TEMP TABLE e AS WITH way AS (
              SELECT *, coalesce(sqrt(pow((lat - lag(lat) OVER w) * 111.2, 2) + pow((lon - lag(lon) OVER w) * 111.2 * cos(radians(lat)), 2)), 0) + 0.01 AS km FROM e WINDOW w AS (PARTITION BY trip_id ORDER BY q)),
            sums AS (SELECT *, sum(km) OVER (PARTITION BY trip_id ORDER BY q ROWS UNBOUNDED PRECEDING) AS total FROM way),
            ends AS (SELECT *, last_value(CASE WHEN dep IS NOT NULL THEN dep END IGNORE NULLS) OVER before AS t0, last_value(CASE WHEN dep IS NOT NULL THEN total END IGNORE NULLS) OVER before AS k0,
                     first_value(CASE WHEN arr IS NOT NULL THEN arr END IGNORE NULLS) OVER after AS t1, first_value(CASE WHEN arr IS NOT NULL THEN total END IGNORE NULLS) OVER after AS k1 FROM sums
                     WINDOW before AS (PARTITION BY trip_id ORDER BY q ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW), after AS (PARTITION BY trip_id ORDER BY q ROWS BETWEEN CURRENT ROW AND UNBOUNDED FOLLOWING))
            SELECT trip_id, stop_id, q, coalesce(arr, (t0 + (t1 - t0) * (total - k0) / nullif(k1 - k0, 0))::INTEGER) AS arr, coalesce(dep, (t0 + (t1 - t0) * (total - k0) / nullif(k1 - k0, 0))::INTEGER) AS dep, can_board, can_alight, lat, lon FROM ends""")
        run("DELETE FROM e WHERE arr IS NULL OR dep IS NULL")
    if feed.get("ignore_intervals"):                # the trips are listed one by one as well
        run("DELETE FROM in_frequencies")
    spread = run("SELECT count(*) FROM in_frequencies WHERE trip_id IN (SELECT trip_id FROM t)").fetchone()[0]
    if spread:
        run(f"""CREATE OR REPLACE TEMP TABLE f AS WITH rows AS (SELECT DISTINCT trip_id, {seconds('start_time')} AS first, {seconds('end_time')} AS last, try_cast(headway_secs AS INTEGER) AS gap FROM in_frequencies)
               SELECT trip_id, unnest(generate_series(first, greatest(first, last - 1), gap)) AS start FROM rows WHERE gap > 0""")
        run("""CREATE OR REPLACE TEMP TABLE e2 AS WITH base AS (SELECT trip_id, min(dep) AS zero FROM e GROUP BY trip_id)
               SELECT e.trip_id || '#' || f.start AS trip_id, stop_id, q, arr - zero + f.start AS arr, dep - zero + f.start AS dep, can_board, can_alight FROM e JOIN base USING (trip_id) JOIN f USING (trip_id)
               UNION ALL SELECT trip_id, stop_id, q, arr, dep, can_board, can_alight FROM e WHERE trip_id NOT IN (SELECT trip_id FROM f)""")
        run("""CREATE OR REPLACE TEMP TABLE t2 AS SELECT DISTINCT t.trip_id || '#' || f.start AS trip_id, route_id, agency_id, service_id, trip_short_name FROM t JOIN f USING (trip_id)
               UNION ALL SELECT * FROM t WHERE trip_id NOT IN (SELECT trip_id FROM f)""")
    events, trips = ("e2", "t2") if spread else ("e", "t")
    prefix = f"'{key}:' || "
    run(f"INSERT INTO stop_times SELECT {prefix}trip_id, {prefix}stop_id, q, arr + {shift}, dep + {shift}, can_board, can_alight FROM {events}")
    run(f"INSERT INTO trips SELECT {prefix}trip_id, {prefix}route_id, {prefix}agency_id || '|' || service_id, trip_short_name FROM {trips} WHERE trip_id IN (SELECT trip_id FROM {events})")
    run(f"INSERT INTO routes SELECT DISTINCT ON (route_id) {prefix}route_id, {prefix}agency_id, route_short_name, route_long_name, route_type::VARCHAR, route_type_original FROM r WHERE route_id IN (SELECT route_id FROM t)")
    run(f"INSERT INTO agency SELECT DISTINCT {prefix}agency_id, coalesce((SELECT any_value(agency_name) FROM in_agency i WHERE i.agency_id = r.agency_id), (SELECT any_value(agency_name) FROM in_agency), '') FROM r")
    run(f"""INSERT INTO stops SELECT {prefix}stop_id, stop_name, lat::VARCHAR, lon::VARCHAR, CASE WHEN parent IN (SELECT stop_id FROM s) AND parent <> stop_id THEN {prefix}parent END FROM s
            WHERE stop_id IN (SELECT stop_id FROM {events}) OR stop_id IN (SELECT parent FROM s WHERE stop_id IN (SELECT stop_id FROM {events}))""")
    run(f"INSERT INTO active SELECT DISTINCT nominal, {prefix}agency_id || '|' || service_id FROM choice JOIN a USING (date) WHERE (agency_id, service_id) IN (SELECT agency_id, service_id FROM t)")
    run(f"INSERT INTO active SELECT DISTINCT nominal, {prefix}agency_id || '|' || service_id FROM extra")
    count = run(f"SELECT count(*) FROM {trips}").fetchone()[0]
    print(f"{key:<20} {count:>7,} trips  {'interval trips made single; ' if spread else ''}{f'{missing:,} times filled in; ' if missing else ''}{f'clock +{shift} s' if shift else ''} {time.time() - started:.0f} s", flush=True)
    shutil.rmtree(work)

# times and positions that cannot be true
KILOMETRES = "sqrt(pow((lat - lag(lat) OVER w) * 111.2, 2) + pow((lon - lag(lon) OVER w) * 111.2 * cos(radians(lat)), 2))"
run("CREATE TABLE repairs (feed VARCHAR, repair VARCHAR, stops INTEGER, trips INTEGER)")


def note(repair, condition, table):
    run(f"INSERT INTO repairs SELECT split_part(trip_id, ':', 1), ?, count(*), count(DISTINCT trip_id) FROM {table} WHERE {condition} GROUP BY 1", [repair])


run("""CREATE TEMP TABLE timed AS SELECT *, greatest(0, latest - arrival_seconds) AS behind FROM (SELECT *, max(departure_seconds) OVER
       (PARTITION BY trip_id ORDER BY stop_sequence ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING) AS latest FROM stop_times)""")
note("moved up to the time before", "behind BETWEEN 1 AND 120", "timed")
note("a day added after midnight", "behind > 72000", "timed")
note("stop timed before the one ahead left out", "behind > 120 AND behind <= 72000", "timed")
run("""CREATE TEMP TABLE clean AS SELECT t.* EXCLUDE (latest, behind) REPLACE (CASE WHEN behind > 72000 THEN arrival_seconds + 86400 WHEN behind > 0 THEN latest ELSE arrival_seconds END AS arrival_seconds,
         CASE WHEN behind > 72000 THEN departure_seconds + 86400 WHEN behind > 0 THEN greatest(latest, departure_seconds) ELSE departure_seconds END AS departure_seconds),
       s.stop_lat::DOUBLE AS lat, s.stop_lon::DOUBLE AS lon, CASE WHEN route_type = '2' THEN 330 ELSE 130 END AS top_speed, route_type = '4' AS ship
       FROM timed t JOIN stops s USING (stop_id) JOIN trips USING (trip_id) JOIN routes USING (route_id) WHERE NOT coalesce(behind > 120 AND behind <= 72000, false)""")
run("UPDATE clean SET departure_seconds = arrival_seconds WHERE departure_seconds < arrival_seconds")
run("""CREATE TEMP TABLE too_late AS SELECT trip_id, stop_sequence, sum(greatest(0, coalesce(s, 0) // 86400)) OVER (PARTITION BY trip_id ORDER BY stop_sequence ROWS UNBOUNDED PRECEDING) AS days
       FROM (SELECT trip_id, stop_sequence, arrival_seconds - lag(departure_seconds) OVER (PARTITION BY trip_id ORDER BY stop_sequence) AS s FROM clean)""")
note("a day taken off where one ride lasted over 24 hours", "days > 0", "too_late")
run("""UPDATE clean SET arrival_seconds = arrival_seconds - 86400 * days, departure_seconds = departure_seconds - 86400 * days FROM too_late l
       WHERE l.days > 0 AND l.trip_id = clean.trip_id AND l.stop_sequence = clean.stop_sequence""")
# Buses whose file has a time only every few stops and repeats it at the stops between: the minutes are shared out by distance (spread_times.py), before
# anything is judged by its speed. Done for the lines on which such a trip covers 3 km or more in no time; a trip that stands at one minute as a whole stays.
rows = run(f"""WITH rides AS (SELECT trip_id, stop_sequence, arrival_seconds, departure_seconds, route_id, coalesce({KILOMETRES}, 0) AS km, arrival_seconds = lag(departure_seconds) OVER w AS still
                   FROM clean JOIN trips USING (trip_id) JOIN routes USING (route_id) WHERE route_type = '3' WINDOW w AS (PARTITION BY trip_id ORDER BY stop_sequence)),
               coarse AS (SELECT trip_id, any_value(route_id) AS route_id FROM rides GROUP BY 1 HAVING count(*) > 3 AND count(*) FILTER (still) > (count(*) - 1) / 2.0 AND min(departure_seconds) < max(arrival_seconds)),
               stretches AS (SELECT trip_id, sum(km) AS km FROM (SELECT *, count(*) FILTER (NOT coalesce(still, false)) OVER (PARTITION BY trip_id ORDER BY stop_sequence) AS stretch FROM rides) WHERE still GROUP BY trip_id, stretch)
               SELECT trip_id, stop_sequence, arrival_seconds, departure_seconds, km FROM rides JOIN coarse USING (trip_id)
               WHERE coarse.route_id IN (SELECT route_id FROM coarse JOIN stretches USING (trip_id) WHERE stretches.km >= 3) ORDER BY 1, 2""").fetchall()
changed = []
for trip_id, calls in itertools.groupby(rows, key=lambda row: row[0]):
    calls = list(calls)
    try:
        times = share_out([call[2] for call in calls], [call[3] for call in calls], [call[4] for call in calls[1:]])
    except (ValueError, ZeroDivisionError):      # a wait inside a stretch, or all of them at one place
        continue
    changed += [(trip_id, call[1], arrival, departure) for call, arrival, departure in zip(calls, *times)]
run("CREATE TEMP TABLE spread_out (trip_id VARCHAR, stop_sequence INTEGER, arrives INTEGER, leaves INTEGER)")
if changed:
    run("INSERT INTO spread_out SELECT unnest(?), unnest(?), unnest(?), unnest(?)", [list(column) for column in zip(*changed)])
note("time only every few stops, minutes shared out by distance", "true", "spread_out")
run("""UPDATE clean SET arrival_seconds = arrives, departure_seconds = leaves FROM spread_out p WHERE p.trip_id = clean.trip_id AND p.stop_sequence = clean.stop_sequence""")
RIDES = f"""SELECT *, coalesce(km > 3 AND km / (greatest(s, 0) + 60) * 3600 > top_speed, false) AS too_fast FROM
            (SELECT *, {KILOMETRES} AS km, arrival_seconds - lag(departure_seconds) OVER w AS s FROM clean WINDOW w AS (PARTITION BY trip_id ORDER BY stop_sequence))"""
for _ in range(3):
    run(f"""CREATE OR REPLACE TEMP TABLE misplaced AS SELECT * FROM (SELECT *, coalesce(lead(too_fast) OVER o, km > 100) AS then_too_fast, lag(trip_id) OVER o IS NULL AS first,
            lead(km) OVER o > 100 AS far_ahead FROM ({RIDES}) WINDOW o AS (PARTITION BY trip_id ORDER BY stop_sequence)) WHERE then_too_fast AND (too_fast OR (first AND far_ahead))""")
    note("stop at an impossible place left out", "true", "misplaced")
    run("DELETE FROM clean WHERE (trip_id, stop_sequence) IN (SELECT trip_id, stop_sequence FROM misplaced)")
run(f"""CREATE TEMP TABLE parts AS SELECT *, sum((too_fast OR too_long)::INTEGER) OVER (PARTITION BY trip_id ORDER BY stop_sequence ROWS UNBOUNDED PRECEDING) AS part
        FROM (SELECT *, coalesce(s > 43200 AND NOT ship, false) AS too_long FROM ({RIDES}))""")
note("trip cut at a ride that is too fast", "too_fast", "parts")
note("trip cut at a ride of over 12 hours", "too_long AND NOT too_fast", "parts")
run("""CREATE TEMP TABLE bad AS SELECT trip_id, part FROM parts JOIN trips USING (trip_id) JOIN routes USING (route_id) GROUP BY trip_id, part, route_type
       HAVING sum(CASE WHEN too_fast OR too_long THEN 0 ELSE km END) > 2 AND sum(CASE WHEN too_fast OR too_long THEN 0 ELSE km END) / greatest(sum(CASE WHEN too_fast OR too_long THEN 0 ELSE s END), 1) * 3600 >
       CASE WHEN route_type = '2' THEN 280 WHEN route_type = '3' THEN 110 ELSE 100 END""")
note("trip too fast as a whole left out", "true", "bad")
run("DELETE FROM parts WHERE (trip_id, part) IN (SELECT trip_id, part FROM bad)")
run("DELETE FROM stop_times")
# the rest of a trip cut at a ride of over 12 hours starts on its own day again: the days before it came from the same wrong time
run("""CREATE OR REPLACE TEMP TABLE parts AS SELECT * EXCLUDE (days) REPLACE (arrival_seconds - days AS arrival_seconds, departure_seconds - days AS departure_seconds) FROM
       (SELECT *, CASE WHEN part > 0 AND bool_or(too_long) OVER p THEN min(arrival_seconds) OVER p // 86400 * 86400 ELSE 0 END AS days FROM parts WINDOW p AS (PARTITION BY trip_id, part))""")
run("""INSERT INTO stop_times SELECT CASE WHEN part > 0 THEN trip_id || '~' || part ELSE trip_id END, stop_id, stop_sequence, arrival_seconds, departure_seconds, can_board, can_alight FROM parts""")
run("INSERT INTO trips SELECT DISTINCT trip_id || '~' || part, route_id, service_id, trip_short_name FROM parts JOIN trips USING (trip_id) WHERE part > 0")
run("DELETE FROM trips WHERE trip_id NOT IN (SELECT trip_id FROM stop_times)")
for row in run("SELECT repair, feed, sum(stops)::INTEGER, sum(trips)::INTEGER FROM repairs GROUP BY ALL ORDER BY 1, 3 DESC").fetchall():
    print("  ", *row)

run("CREATE TABLE feed_info AS SELECT ? AS feed_version, ? AS feed_publisher_name", [time.strftime("%Y%m%d"), f"{len(feeds)} files, see countries/{country}-feeds.json"])
run("CREATE TABLE dates AS SELECT date, dayofweek(strptime(date, '%Y%m%d')) AS day_of_week FROM (SELECT DISTINCT date FROM active)")
fields = ["from_stop_id", "to_stop_id", "transfer_type", "min_transfer_time", "from_route_id", "to_route_id", "from_trip_id", "to_trip_id"]
with zipfile.ZipFile(transfers_file, "w", zipfile.ZIP_DEFLATED) as archive:
    text = io.StringIO()
    writer = csv.writer(text)
    writer.writerow(fields)
    for key, row in transfer_rows:
        wait = row.get("min_transfer_time", "")
        writer.writerow([f"{key}:{row[name]}" if name.endswith("_id") and row.get(name) else "" if name.endswith("_id") else
                         (str(min(int(float(wait)), 65534)) if wait else "") if name == "min_transfer_time" else row.get(name, "") for name in fields])
    archive.writestr("transfers.txt", text.getvalue())
print(*notes, sep="\n")
print("trips per kind of day:", run("SELECT date, count(*) FROM active JOIN trips USING (service_id) GROUP BY date ORDER BY date").fetchall())
print("changes given between stops:", len(transfer_rows), "| done in", round(time.time() - started), "s")
