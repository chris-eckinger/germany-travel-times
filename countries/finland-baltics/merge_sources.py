"""Puts the timetable files of one country into one database, in the form the scripts of prep/ read (instead of prep/load_feed.py).

  python3 -I countries/finland-baltics/merge_sources.py <country> <folder with the source files> <database file> [--cleared-only]

sources.json lists the files of each country and, per kind of day, the date each file is read for. A file, or some lines of
it, can use another date than the rest of the country: every chosen trip is filed under the country's own four dates
(`days` in countries.json), so the later scripts need to know nothing about it. The same for single lines under "line_days" in countries.json,
as prep/line_days.py describes: they are followed here, so prep/select_service_days.py must not be given line_days=<country> as well.

  - Air routes are left out. The many route types of the files become the few the project uses (2 = rail).
  - Ids get the file's key in front when a country has several files.
  - Times are the published local times, unchanged. Places without a time (none at present) stop the run.
  - Everything chosen is also written as one timetable file (GTFS) beside the database, timetable.zip: only the trips of the
    four kinds of day, filed under the country's four dates, with the published local times. It includes transfers.txt,
    for prep/build_change_times.py.
  - Trips whose calendar ends at New Year with nothing after it, although they run on, are added from year_end/<country>.tsv
    (year_end.py) on the kinds of day named there. Table year_end(trip_id, kinds) keeps which.
  - Table trip_source(trip_id, source) keeps which file a trip comes from.
  - --cleared-only leaves out the files whose licence is not settled ("cleared": false).
"""
import csv
import datetime
import io
import json
import os
import shutil
import sys
import zipfile

import duckdb

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, f"{HERE}/../../prep")
from line_days import calls_of, choose, entries, twins  # noqa: E402

KINDS = ["weekday", "friday", "saturday", "sunday"]
WEEKDAYS = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"]
FILES = ["agency", "routes", "trips", "stops", "calendar", "calendar_dates", "stop_times", "transfers", "frequencies"]
country, folder, database_file = sys.argv[1:4]
settings = json.load(open(f"{HERE}/sources.json", encoding="utf-8"))[country]
own_settings = json.load(open(f"{HERE}/../../countries.json", encoding="utf-8"))["neighbours"][country]
nominal, line_days, lines_found = own_settings["days"], own_settings.get("line_days", {}), set()
assert set(line_days) <= set(KINDS), f"line_days: unknown kind of day in {sorted(line_days)}"
sources = [source for source in settings["sources"] if source["cleared"] or "--cleared-only" not in sys.argv]
work = os.path.dirname(database_file)
if os.path.exists(database_file):
    os.remove(database_file)
db = duckdb.connect(database_file)
db.execute("PRAGMA memory_limit='6GB'")
db.execute("PRAGMA threads=3")
db.execute(f"PRAGMA temp_directory='{work}/tmp'")
db.execute("PRAGMA preserve_insertion_order=false")
db.execute("CREATE TABLE agency (agency_id VARCHAR, agency_name VARCHAR)")
db.execute("CREATE TABLE routes (route_id VARCHAR, agency_id VARCHAR, route_short_name VARCHAR, route_long_name VARCHAR, route_type VARCHAR, route_type_original VARCHAR)")
db.execute("CREATE TABLE trips (route_id VARCHAR, service_id VARCHAR, trip_id VARCHAR, trip_short_name VARCHAR)")
db.execute("CREATE TABLE stops (stop_id VARCHAR, stop_name VARCHAR, stop_lat VARCHAR, stop_lon VARCHAR, parent_station VARCHAR)")
db.execute("CREATE TABLE stop_times (trip_id VARCHAR, stop_id VARCHAR, stop_sequence INTEGER, arrival_seconds INTEGER, departure_seconds INTEGER, can_board BOOLEAN, can_alight BOOLEAN)")
db.execute("CREATE TABLE trip_source (trip_id VARCHAR, source VARCHAR)")
db.execute("CREATE TABLE feed_info (feed_version VARCHAR, feed_publisher_name VARCHAR)")
db.execute("CREATE TABLE year_end (trip_id VARCHAR, kinds INTEGER)")
db.execute("CREATE TEMP TABLE kept_stops (stop_id VARCHAR)")
year_end = {}
if os.path.exists(f"{HERE}/year_end/{country}.tsv") and "--without-year-end" not in sys.argv:
    for row in csv.DictReader(open(f"{HERE}/year_end/{country}.tsv", encoding="utf-8"), delimiter="\t"):
        year_end.setdefault(row["source"], []).append((row["trip_id"], int(row["kinds"])))
transfers = []

for source in sources:
    key, prefix = source["key"], f"{source['key']}:" if len(settings["sources"]) > 1 else ""
    unpacked = f"{work}/unpacked-{key}"
    shutil.rmtree(unpacked, ignore_errors=True)
    os.makedirs(unpacked)
    have = set()
    if source.get("folder"):
        for name in FILES:
            if os.path.exists(f"{folder}/{source['file']}/{name}.txt"):
                shutil.copy(f"{folder}/{source['file']}/{name}.txt", f"{unpacked}/{name}.txt")
                have.add(name)
    else:
        with zipfile.ZipFile(f"{folder}/{source['file']}") as archive:
            for entry in archive.namelist():
                name = os.path.basename(entry)[:-4]
                if entry.endswith(".txt") and name in FILES:
                    with archive.open(entry) as data, open(f"{unpacked}/{name}.txt", "wb") as output:
                        shutil.copyfileobj(data, output)
                    have.add(name)

    def table(name, columns):
        """The file as a query with exactly these columns; what the file does not have is empty."""
        path = f"{unpacked}/{name}.txt"
        there = set(next(csv.reader(open(path, encoding="utf-8-sig"))))
        listed = ", ".join(f"nullif(trim({column}), '') AS {column}" if column in there else f"NULL::VARCHAR AS {column}" for column in columns)
        return f"(SELECT {listed} FROM read_csv('{path}', header=true, all_varchar=true, delim=',', quote='\"', escape='\"'))"

    if "frequencies" in have:
        rows = db.execute(f"SELECT count(*) FROM {table('frequencies', ['trip_id'])}").fetchone()[0]
        assert rows == 0, f"{key}: trips given by frequency are not handled"
    if "calendar" in have:
        db.execute(f"CREATE OR REPLACE TEMP TABLE regular AS SELECT * FROM {table('calendar', ['service_id', *WEEKDAYS, 'start_date', 'end_date'])}")
    if "calendar_dates" in have:
        db.execute(f"CREATE OR REPLACE TEMP TABLE exceptions AS SELECT * FROM {table('calendar_dates', ['service_id', 'date', 'exception_type'])}")
    else:
        db.execute("CREATE OR REPLACE TEMP TABLE exceptions (service_id VARCHAR, date VARCHAR, exception_type VARCHAR)")
    # rules: number 0 is the file's own days, then each entry of "other_days"; the first that fits a line counts
    rules = [source.get("days", nominal)] + [dict(source.get("days", nominal), **rule["days"]) for rule in source.get("other_days", [])]
    db.execute("CREATE OR REPLACE TEMP TABLE running (rule INTEGER, bit INTEGER, service_id VARCHAR)")

    def note_running(number, days):
        for position, kind in enumerate(KINDS):
            if kind not in days:
                continue
            date = days[kind]
            weekday = WEEKDAYS[datetime.datetime.strptime(date, "%Y%m%d").weekday()]
            db.execute(f"""INSERT INTO running SELECT {number}, {1 << position}, service_id FROM (
                SELECT service_id FROM regular WHERE {weekday} = '1' AND '{date}' BETWEEN start_date AND end_date
                  AND service_id NOT IN (SELECT service_id FROM exceptions WHERE date = '{date}' AND exception_type = '2')
                UNION SELECT service_id FROM exceptions WHERE date = '{date}' AND exception_type = '1')""")

    for number, days in enumerate(rules):
        note_running(number, days)
    rule_of_route = "CASE " + " ".join(f"WHEN {rule['routes']} THEN {number}" for number, rule in enumerate(source.get("other_days", []), 1)) + " ELSE 0 END" if source.get("other_days") else "0"
    route_columns = ["route_id", "agency_id", "route_short_name", "route_long_name", "route_type", "competent_authority"]
    db.execute(f"""CREATE OR REPLACE TEMP TABLE own_routes AS SELECT *, {rule_of_route} AS rule, route_type::INTEGER AS kind_number
        FROM (SELECT r.*, a.agency_name FROM {table('routes', route_columns)} r LEFT JOIN {table('agency', ['agency_id', 'agency_name'])} a
              ON a.agency_id IS NOT DISTINCT FROM r.agency_id OR (r.agency_id IS NULL AND (SELECT count(*) FROM {table('agency', ['agency_id'])}) = 1))
        WHERE NOT ({source.get('leave_out', 'false')})""")
    left_out = db.execute("SELECT count(*) FROM own_routes WHERE kind_number = 1100 OR kind_number BETWEEN 1101 AND 1199").fetchone()[0]
    db.execute("DELETE FROM own_routes WHERE kind_number BETWEEN 1100 AND 1199")
    db.execute("CREATE OR REPLACE TEMP TABLE carried_on (trip_id VARCHAR, kinds INTEGER)")
    if key in year_end:
        db.executemany("INSERT INTO carried_on VALUES (?, ?)", year_end[key])
    db.execute(f"CREATE OR REPLACE TEMP TABLE file_trips AS SELECT t.*, r.rule FROM {table('trips', ['trip_id', 'route_id', 'service_id', 'trip_short_name'])} t JOIN own_routes r USING(route_id)")
    for trip in source.get("leave_out_trips", {}):       # single trips that cannot be right and cannot be mended
        assert db.execute("DELETE FROM file_trips WHERE trip_id = ?", [trip]).fetchone()[0] == 1, f"{key}: the trip to leave out is not in the file: {trip}"
        db.execute(f"INSERT INTO kept_stops SELECT DISTINCT '{prefix}' || stop_id FROM {table('stop_times', ['trip_id', 'stop_id'])} WHERE trip_id = ?", [trip])      # published stations keep their number
    assert db.execute("SELECT count(*) FROM carried_on WHERE trip_id NOT IN (SELECT trip_id FROM file_trips)").fetchone()[0] == 0, f"{key}: a trip of year_end/ is not in the file"
    db.execute("""CREATE OR REPLACE TEMP TABLE own_trips AS SELECT trip_id, route_id, trip_short_name, bit_or(bits)::INTEGER AS kinds FROM (
        SELECT trip_id, route_id, trip_short_name, bit AS bits FROM file_trips t JOIN running u ON u.rule = t.rule AND u.service_id = t.service_id
        UNION ALL SELECT trip_id, route_id, trip_short_name, kinds FROM file_trips JOIN carried_on USING(trip_id)) GROUP BY ALL""")
    assert db.execute("SELECT count(*) FROM file_trips t JOIN running u ON u.rule = t.rule AND u.service_id = t.service_id JOIN carried_on c USING(trip_id) WHERE c.kinds & u.bit > 0").fetchone()[0] == 0, f"{key}: a trip of year_end/ runs in January anyway"
    db.execute(f"INSERT INTO year_end SELECT '{prefix}' || trip_id, kinds FROM carried_on")
    for kind, lines in line_days.items():                # single lines with trips of another date: prep/line_days.py
        bit = 1 << KINDS.index(kind)
        for route, what in sorted(lines.items()):
            if not db.execute(f"SELECT count(*) FROM own_routes WHERE '{prefix}' || route_id = ?", [route]).fetchone()[0]:
                continue
            for date in {date for date, _ in entries(what)}:
                note_running(int(date), {kind: date})
            times = f"""{table('stop_times', ['trip_id', 'stop_id', 'arrival_time', 'departure_time'])} s
                        JOIN (SELECT stop_id, {"coalesce(parent_station, stop_id)" if not settings.get("ignore_parents") else "stop_id"} AS station FROM {table('stops', ['stop_id', 'parent_station'])}) USING(stop_id)"""
            calls = lambda trips, values: calls_of(db.execute(f"SELECT trip_id, station, coalesce(arrival_time, departure_time), coalesce(departure_time, arrival_time) FROM {times} WHERE trip_id IN ({trips})", values).fetchall())
            on_date = lambda date: calls(f"SELECT trip_id FROM {table('trips', ['trip_id', 'route_id', 'service_id'])} JOIN running USING(service_id) WHERE '{prefix}' || route_id = ? AND rule = ?", [route, int(date)])
            elsewhere = dict(db.execute(f"SELECT station, count(DISTINCT trip_id) FROM {times} JOIN own_trips USING(trip_id) WHERE kinds & {bit} > 0 AND '{prefix}' || route_id <> ? GROUP BY 1", [route]).fetchall())
            parents = {} if settings.get("ignore_parents") else dict(db.execute(f"SELECT stop_id, coalesce(parent_station, stop_id) FROM {table('stops', ['stop_id', 'parent_station'])}").fetchall())
            on_stations = [date if stops is None else {"date": date, "stops": [parents.get(stop.removeprefix(prefix), stop.removeprefix(prefix)) for stop in stops]} for date, stops in entries(what)]
            away, more, said = choose(route, on_stations, calls(f"SELECT trip_id FROM own_trips WHERE kinds & {bit} > 0 AND '{prefix}' || route_id = ?", [route]), on_date, elsewhere)
            db.execute(f"UPDATE own_trips SET kinds = kinds - {bit} WHERE list_contains(?::VARCHAR[], trip_id)", [list(away)])
            db.execute(f"UPDATE own_trips SET kinds = kinds + {bit} WHERE list_contains(?::VARCHAR[], trip_id)", [list(more)])
            db.execute(f"""INSERT INTO own_trips SELECT trip_id, route_id, trip_short_name, {bit} FROM {table('trips', ['trip_id', 'route_id', 'trip_short_name'])}
                           WHERE list_contains(?::VARCHAR[], trip_id) AND trip_id NOT IN (SELECT trip_id FROM own_trips)""", [list(more)])
            db.execute("DELETE FROM own_trips WHERE kinds = 0")
            db.executemany("INSERT INTO year_end VALUES (?, ?)", [(prefix + trip, bit) for trip in sorted(more)])       # new stops get the last numbers: keep_numbers.py
            print(f"{kind}: line {route}: {said}")
            running_then = f"SELECT trip_id FROM {table('trips', ['trip_id', 'service_id'])} JOIN running USING(service_id) WHERE list_contains(?::INTEGER[], rule)"
            others = calls(f"""SELECT trip_id FROM own_trips WHERE kinds & {bit} > 0 AND '{prefix}' || route_id <> ? AND trip_id NOT IN ({running_then})
                               AND trip_id IN (SELECT trip_id FROM {times} WHERE station IN (SELECT station FROM {times} WHERE list_contains(?::VARCHAR[], trip_id)))""", [route, [int(date) for date, _ in entries(what)], list(more)])
            route_of = dict(db.execute("SELECT trip_id, route_id FROM own_trips").fetchall())
            for warning in twins(route, calls("SELECT unnest(?::VARCHAR[])", [list(more)]), others, route_of.get):
                print(warning)
            lines_found.add(route)
    db.execute(f"INSERT INTO agency SELECT DISTINCT '{prefix}' || coalesce(agency_id, ''), agency_name FROM {table('agency', ['agency_id', 'agency_name'])}")
    db.execute(f"""INSERT INTO routes SELECT '{prefix}' || route_id, '{prefix}' || coalesce(agency_id, (SELECT any_value(agency_id) FROM {table('agency', ['agency_id'])}), ''),
        route_short_name, route_long_name,
        CASE WHEN kind_number = 2 OR kind_number BETWEEN 100 AND 199 THEN '2'
             WHEN kind_number = 1 OR kind_number BETWEEN 400 AND 699 THEN '1'
             WHEN kind_number = 0 OR kind_number BETWEEN 900 AND 999 THEN '0'
             WHEN kind_number = 4 OR kind_number BETWEEN 1000 AND 1099 OR kind_number BETWEEN 1200 AND 1299 THEN '4'
             WHEN kind_number IN (6, 1300) THEN '6' WHEN kind_number IN (7, 1400) THEN '7' ELSE '3' END, route_type FROM own_routes""")
    db.execute(f"INSERT INTO trips SELECT '{prefix}' || route_id, 'on' || kinds, '{prefix}' || trip_id, trip_short_name FROM own_trips")
    db.execute(f"INSERT INTO trip_source SELECT '{prefix}' || trip_id, '{key}' FROM own_trips")
    seconds = lambda column: f"(split_part({column}, ':', 1)::INTEGER * 3600 + split_part({column}, ':', 2)::INTEGER * 60 + coalesce(nullif(split_part({column}, ':', 3), ''), '0')::INTEGER)"
    db.execute(f"""INSERT INTO stop_times SELECT '{prefix}' || trip_id, '{prefix}' || stop_id, stop_sequence::INTEGER, {seconds('coalesce(arrival_time, departure_time)')},
        {seconds('coalesce(departure_time, arrival_time)')}, coalesce(pickup_type, '0') <> '1', coalesce(drop_off_type, '0') <> '1'
        FROM {table('stop_times', ['trip_id', 'stop_id', 'stop_sequence', 'arrival_time', 'departure_time', 'pickup_type', 'drop_off_type'])} WHERE trip_id IN (SELECT trip_id FROM own_trips)""")
    parent = f"'{prefix}' || parent_station" if not settings.get("ignore_parents") else "NULL"
    db.execute(f"INSERT INTO stops SELECT DISTINCT '{prefix}' || stop_id, stop_name, stop_lat, stop_lon, {parent} FROM {table('stops', ['stop_id', 'stop_name', 'stop_lat', 'stop_lon', 'parent_station'])}")
    if "transfers" in have:
        for row in csv.DictReader(open(f"{unpacked}/transfers.txt", encoding="utf-8-sig")):
            transfers.append({"from_stop_id": prefix + row["from_stop_id"], "to_stop_id": prefix + row["to_stop_id"], "transfer_type": row.get("transfer_type") or "",
                              "min_transfer_time": row.get("min_transfer_time") or "", **{name: prefix + row[name] if row.get(name) else "" for name in ("from_route_id", "to_route_id", "from_trip_id", "to_trip_id")}})
    chosen = db.execute("SELECT " + ", ".join(f"count(*) FILTER (WHERE kinds & {1 << position} > 0)" for position in range(4)) + " FROM own_trips").fetchone()
    print(f"{key}: trips Mon-Thu {chosen[0]:,}, Fri {chosen[1]:,}, Sat {chosen[2]:,}, Sun {chosen[3]:,}; air routes left out: {left_out}", flush=True)
    shutil.rmtree(unpacked)

unknown = {route for lines in line_days.values() for route in lines} - lines_found
assert not unknown, f"line_days names lines that are in no file: {sorted(unknown)}"
twice = [name for name, column in (("stops", "stop_id"), ("trips", "trip_id"), ("routes", "route_id"), ("agency", "agency_id")) if db.execute(f"SELECT count(*) <> count(DISTINCT {column}) FROM {name}").fetchone()[0]]
assert not twice, f"an id stands for two different things in {twice}"
missing = db.execute("SELECT count(*) FILTER (WHERE arrival_seconds IS NULL), count(*) FILTER (WHERE stop_id NOT IN (SELECT stop_id FROM stops)) FROM stop_times").fetchone()
assert missing == (0, 0), f"stop events without a time, without a known stop: {missing}"
db.execute("DELETE FROM stops WHERE stop_id NOT IN (SELECT stop_id FROM stop_times) AND stop_id NOT IN (SELECT stop_id FROM kept_stops) AND stop_id NOT IN (SELECT parent_station FROM stops WHERE parent_station IS NOT NULL AND stop_id IN (SELECT stop_id FROM stop_times))")
db.execute("CREATE TABLE active (date VARCHAR, service_id VARCHAR)")
db.executemany("INSERT INTO active VALUES (?, ?)", [(nominal[kind], f"on{mask}") for position, kind in enumerate(KINDS) for mask in range(16) if mask >> position & 1])
db.execute("INSERT INTO feed_info VALUES (?, ?)", [max(source["fetched"] for source in sources), country])
zone = json.load(open(f"{HERE}/../../countries.json", encoding="utf-8"))["neighbours"][country]["time_zone"]
clock = lambda column: f"printf('%02d:%02d:%02d', {column} // 3600, {column} % 3600 // 60, {column} % 60)"
with zipfile.ZipFile(f"{work}/timetable.zip", "w", zipfile.ZIP_DEFLATED, compresslevel=9) as archive:
    for name, query in {
        "agency": f"SELECT DISTINCT agency_id, coalesce(agency_name, '-') AS agency_name, '{zone}' AS agency_timezone FROM agency WHERE agency_id IN (SELECT agency_id FROM routes) ORDER BY ALL",
        "routes": "SELECT route_id, agency_id, route_short_name, route_long_name, route_type_original AS route_type FROM routes WHERE route_id IN (SELECT route_id FROM trips) ORDER BY route_id",
        "trips": "SELECT route_id, service_id, trip_id, trip_short_name, source AS trip_source FROM trips JOIN trip_source USING(trip_id) ORDER BY route_id, trip_id",
        "stops": "SELECT stop_id, stop_name, stop_lat, stop_lon, CASE WHEN stop_id IN (SELECT parent_station FROM stops) THEN 1 ELSE 0 END AS location_type, parent_station FROM stops ORDER BY stop_id",
        "calendar_dates": "SELECT DISTINCT service_id, date, 1 AS exception_type FROM active ORDER BY ALL",
        "stop_times": f"SELECT trip_id, {clock('arrival_seconds')} AS arrival_time, {clock('departure_seconds')} AS departure_time, stop_id, stop_sequence, CASE WHEN can_board THEN 0 ELSE 1 END AS pickup_type, CASE WHEN can_alight THEN 0 ELSE 1 END AS drop_off_type FROM stop_times ORDER BY trip_id, stop_sequence"}.items():
        db.execute(f"COPY ({query}) TO '{work}/tmp/{name}.txt' (HEADER, DELIMITER ',')")
        archive.write(f"{work}/tmp/{name}.txt", f"{name}.txt")
        os.remove(f"{work}/tmp/{name}.txt")
    if transfers:
        text = io.StringIO()
        writer = csv.DictWriter(text, transfers[0].keys())
        writer.writeheader()
        writer.writerows(transfers)
        archive.writestr("transfers.txt", text.getvalue())
print("rows:", {name: db.execute(f"SELECT count(*) FROM {name}").fetchone()[0] for name in ("routes", "trips", "stops", "stop_times")}, "transfers", len(transfers))
