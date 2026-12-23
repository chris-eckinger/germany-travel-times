"""Merge the timetable files of a country that has no single one into one database, fit for the scripts written for the German feed.

Usage: python3 -I prep/load_sources.py <sources.json> <folder with the zip files> <database_file> <temporary_folder> [cleared]
       python3 -I prep/load_sources.py flatten <database_file>      after prepare_country.py: platforms of a station that was itself merged go to the new station
       python3 -I prep/load_sources.py export <database_file> <timetable.zip>     after that: the merged timetable as one GTFS file

<sources.json> is countries/<country>-sources.json. Each source has a name (its file is <name>.zip), "days" where its four
dates differ from the country's, and its licence. With "cleared", only sources marked "cleared": true are read.
Order matters: where two sources hold the same trip, the one named first keeps it.

What is done to each file:
  - only trips that run on one of the four chosen dates are read. In the table "active" they stand under the country's
    dates, whatever date they were taken from, so select_service_days.py needs no change;
  - every identifier gets the source's name in front; extended route types become the basic ones 0 to 7 (the published one stays in
    routes.route_type_original); a line without a short name gets its long one;
  - missing optional files and columns count as empty; trips given by headway (frequencies.txt) are written out one by one, at most one a minute;
  - "other_clock" lists stops whose times the file gives on another clock, with the minutes to add and the reason;
  - "line_days" gives single lines trips of another date for one kind of day, because a place would have no way out on ours: line_days.py has the
    rule, checks/other_days.py finds and writes them;
  - "only_agencies" keeps the trips of these operators (agency_id) alone, with the reason in the source list.
Then trips that two sources share are kept once: a trip is a repeat when at least MATCHED_SHARE of its stops, and at least
MATCHED_STOPS of them, are served by one trip of an earlier source in the same minute within MATCHED_METRES.
Exact repeats inside one source (same stops, same times) are kept once too.

Creates the tables of load_feed.py, and trip_facts(trip_id, source, line, operator, number).
"""
import csv
import datetime
import io
import json
import os
import sys
import time
import zipfile

import duckdb

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from line_days import calls_of, choose, entries, twins  # noqa: E402

KINDS = ["weekday", "friday", "saturday", "sunday"]
MATCHED_SHARE, MATCHED_STOPS, MATCHED_METRES = 0.7, 3, 400
# GTFS basic route types; the extended ones: https://developers.google.com/transit/gtfs/reference/extended-route-types
BASIC_TYPES = {**{str(kind): kind for kind in range(8)}, "11": 3, "12": 1, "403": 2}       # 403: only the tram-train Szeged - Hódmezővásárhely, which runs on the railway
RANGES = [(100, 199, 2), (200, 299, 3), (400, 499, 1), (700, 799, 3), (800, 899, 3), (900, 999, 0), (1000, 1099, 4), (1200, 1299, 4), (1300, 1399, 6), (1400, 1499, 7), (1500, 1599, 3)]
WANTED = {
    "agency": ["agency_id", "agency_name", "agency_timezone"],
    "routes": ["route_id", "agency_id", "route_short_name", "route_long_name", "route_type"],
    "trips": ["route_id", "service_id", "trip_id", "trip_short_name", "trip_headsign"],
    "stops": ["stop_id", "stop_name", "stop_lat", "stop_lon", "location_type", "parent_station"],
    "calendar": ["service_id", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday", "start_date", "end_date"],
    "calendar_dates": ["service_id", "date", "exception_type"],
    "stop_times": ["trip_id", "stop_id", "stop_sequence", "arrival_time", "departure_time", "pickup_type", "drop_off_type"],
    "frequencies": ["trip_id", "start_time", "end_time", "headway_secs"],
}


def basic_type(text):
    text = text.strip()
    if text in BASIC_TYPES:
        return BASIC_TYPES[text]
    for low, high, basic in RANGES:
        if low <= int(text) <= high:
            return basic
    raise SystemExit(f"unknown route type {text}")


def services_on(day):
    """The services of the file just read that run on this day, as a query."""
    weekday = datetime.datetime.strptime(day, "%Y%m%d").strftime("%A").lower()
    return f"""SELECT service_id FROM (SELECT service_id FROM new_calendar WHERE {weekday} = '1' AND '{day}' BETWEEN start_date AND end_date
        UNION SELECT service_id FROM new_calendar_dates WHERE date = '{day}' AND exception_type = '1')
        WHERE service_id NOT IN (SELECT service_id FROM new_calendar_dates WHERE date = '{day}' AND exception_type = '2')"""


def flatten(database_file):
    connection = duckdb.connect(database_file)
    while count := connection.execute("SELECT count(*) FROM stops s JOIN stops p ON p.stop_id = s.parent_station WHERE p.parent_station IS NOT NULL").fetchone()[0]:
        connection.execute("UPDATE stops SET parent_station = p.parent_station FROM stops p WHERE p.stop_id = stops.parent_station AND p.parent_station IS NOT NULL")
        print(f"{count:,} platforms moved to the station their own station was merged into")


def export(database_file, path):
    """The merged timetable as a GTFS file: every trip once per date it stands under, platforms with their merged station."""
    connection = duckdb.connect(database_file, read_only=True)
    clock = lambda column: f"printf('%02d:%02d:%02d', {column} // 3600, {column} // 60 % 60, {column} % 60)"
    tables = {
        "agency": "SELECT agency_id, agency_name, '' AS agency_url, agency_timezone FROM agency WHERE agency_id IN (SELECT agency_id FROM routes) ORDER BY ALL",
        "routes": "SELECT route_id, agency_id, route_short_name, route_long_name, route_type, route_type_original, source FROM routes ORDER BY ALL",
        "trips": "SELECT route_id, service_id, trip_id, trip_short_name, trip_headsign FROM trips ORDER BY ALL",
        "stops": """SELECT stop_id, stop_name, stop_lat, stop_lon, CASE WHEN stop_id IN (SELECT parent_station FROM stops) AND stop_id NOT IN (SELECT stop_id FROM stop_times) THEN '1' ELSE '0' END AS location_type, parent_station
                    FROM stops WHERE stop_id IN (SELECT stop_id FROM stop_times) OR stop_id IN (SELECT parent_station FROM stops JOIN stop_times USING(stop_id)) ORDER BY ALL""",
        "calendar_dates": "SELECT service_id, date, '1' AS exception_type FROM active ORDER BY ALL",
        "stop_times": f"""SELECT trip_id, {clock('arrival_seconds')} AS arrival_time, {clock('departure_seconds')} AS departure_time, stop_id, stop_sequence,
                          CASE WHEN can_board THEN '0' ELSE '1' END AS pickup_type, CASE WHEN can_alight THEN '0' ELSE '1' END AS drop_off_type FROM stop_times ORDER BY trip_id, stop_sequence"""}
    with zipfile.ZipFile(path, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as archive:
        for name, query in tables.items():
            plain = f"{path}.{name}.txt"
            connection.execute(f"COPY ({query}) TO '{plain}' (HEADER, DELIMITER ',')")
            entry = zipfile.ZipInfo(name + ".txt", (2026, 12, 22, 0, 0, 0))
            entry.compress_type = zipfile.ZIP_DEFLATED
            archive.writestr(entry, open(plain, "rb").read())
            os.remove(plain)
    print(f"{path}: {os.path.getsize(path):,} bytes")


def main():
    if sys.argv[1] == "export":
        return export(*sys.argv[2:4])
    if sys.argv[1] == "flatten":
        return flatten(sys.argv[2])
    list_file, zip_folder, database_file, temporary_folder = sys.argv[1:5]
    only_cleared = sys.argv[5:] == ["cleared"]
    listed = json.load(open(list_file, encoding="utf-8"))
    started = time.time()
    if os.path.exists(database_file):
        os.remove(database_file)
    os.makedirs(temporary_folder, exist_ok=True)
    connection = duckdb.connect(database_file)
    for setting in ("memory_limit='6GB'", "threads=4", f"temp_directory='{temporary_folder}'", "preserve_insertion_order=false"):
        connection.execute(f"PRAGMA {setting}")
    for name, columns in WANTED.items():
        if name not in ("stop_times", "calendar", "calendar_dates", "frequencies"):
            connection.execute(f"CREATE TABLE {name} ({', '.join(column + ' VARCHAR' for column in columns)}, source VARCHAR{', route_type_original VARCHAR' if name == 'routes' else ''})")
    connection.execute("CREATE TABLE stop_times (trip_id VARCHAR, stop_id VARCHAR, stop_sequence INTEGER, arrival_seconds INTEGER, departure_seconds INTEGER, can_board BOOLEAN, can_alight BOOLEAN)")
    connection.execute("CREATE TABLE active (date VARCHAR, service_id VARCHAR)")
    # "20270114/20270107": buses from the first date, trains from the second, as in select_service_days.py. Every trip stands under both.
    local = {kind: listed["days"][kind].split("/")[0] for kind in KINDS}
    of_trains = {kind: listed["days"][kind].split("/")[-1] for kind in KINDS}
    names = []
    for source in listed["sources"]:
        name = source["name"]
        if only_cleared and not source["cleared"]:
            continue
        names.append(name)
        days = {**(of_trains if source.get("trains") else local), **source.get("days", {})}
        archive = zipfile.ZipFile(f"{zip_folder}/{name}.zip")
        for table, columns in WANTED.items():
            path = f"{temporary_folder}/{table}.txt"
            if table + ".txt" in archive.namelist():
                with archive.open(table + ".txt") as packed, open(path, "wb") as plain:
                    while block := packed.read(1 << 22):
                        plain.write(block)
                with open(path, encoding="utf-8-sig", newline="") as handle:
                    present = [column.strip() for column in next(csv.reader(handle))]
                reader = f"read_csv('{path}', header=false, skip=1, all_varchar=true, delim=',', quote='\"', escape='\"', null_padding=true, strict_mode=false, names={present})"
            else:
                present, reader = [], None
            chosen = ", ".join(f"trim({column}) AS {column}" if column in present else f"NULL::VARCHAR AS {column}" for column in columns)
            connection.execute(f"CREATE OR REPLACE TEMP TABLE new_{table} AS SELECT {chosen} FROM {reader or '(SELECT 1 WHERE false)'}")
            if os.path.exists(path):
                os.remove(path)
        clock = lambda column: f"(split_part({column},':',1)::INTEGER*3600 + split_part({column},':',2)::INTEGER*60 + coalesce(nullif(split_part({column},':',3),''),'0')::INTEGER)"
        connection.execute("CREATE OR REPLACE TEMP TABLE new_running (kind VARCHAR, trip_id VARCHAR)")
        for kind in KINDS:
            connection.execute(f"INSERT INTO new_running SELECT '{kind}', trip_id FROM new_trips WHERE service_id IN ({services_on(days[kind])})")
        parents = dict(connection.execute("SELECT stop_id, coalesce(nullif(parent_station, ''), stop_id) FROM new_stops").fetchall())
        assert set(source.get("line_days", {})) <= set(KINDS), f"{name}: line_days with an unknown kind of day"
        for kind, lines in source.get("line_days", {}).items():       # single lines with trips of another date: line_days.py
            for route, what in sorted(lines.items()):
                assert connection.execute("SELECT count(*) FROM new_routes WHERE route_id = ?", [route]).fetchone()[0], f"{name}: line_days names line {route}, which is not in the file"
                times = "new_stop_times JOIN (SELECT stop_id, coalesce(nullif(parent_station, ''), stop_id) AS station FROM new_stops) USING(stop_id)"
                calls = lambda trips, values: calls_of(connection.execute(f"""SELECT trip_id, station, coalesce(nullif(arrival_time, ''), departure_time), coalesce(nullif(departure_time, ''), arrival_time)
                    FROM {times} WHERE trip_id IN ({trips}) AND coalesce(nullif(arrival_time, ''), departure_time, '') <> ''""", values).fetchall())
                elsewhere = dict(connection.execute(f"SELECT station, count(DISTINCT trip_id) FROM {times} JOIN new_running USING(trip_id) JOIN new_trips USING(trip_id) WHERE kind = ? AND route_id <> ? GROUP BY 1", [kind, route]).fetchall())
                on_stations = [date if stops is None else {"date": date, "stops": [parents.get(stop, stop) for stop in stops]} for date, stops in entries(what)]
                away, more, said = choose(f"{name} {route}", on_stations, calls("SELECT trip_id FROM new_running JOIN new_trips USING(trip_id) WHERE kind = ? AND route_id = ?", [kind, route]),
                                          lambda date: calls(f"SELECT trip_id FROM new_trips WHERE route_id = ? AND service_id IN ({services_on(date)})", [route]), elsewhere)
                connection.execute("DELETE FROM new_running WHERE kind = ? AND list_contains(?::VARCHAR[], trip_id)", [kind, list(away)])
                connection.execute("INSERT INTO new_running SELECT ?, unnest(?::VARCHAR[])", [kind, list(more)])
                print(f"  {name}, {kind}: line {route}: {said}")
                running_then = " UNION ".join(f"SELECT trip_id FROM new_trips WHERE service_id IN ({services_on(date)})" for date, _ in entries(what))
                others = calls(f"""SELECT trip_id FROM new_running JOIN new_trips USING(trip_id) WHERE kind = ? AND route_id <> ? AND trip_id NOT IN ({running_then})
                                   AND trip_id IN (SELECT trip_id FROM {times} WHERE station IN (SELECT station FROM {times} WHERE list_contains(?::VARCHAR[], trip_id)))""", [kind, route, list(more)])
                route_of = dict(connection.execute("SELECT trip_id, route_id FROM new_trips").fetchall())
                for warning in twins(route, calls("SELECT unnest(?::VARCHAR[])", [list(more)]), others, route_of.get):
                    print(warning)
        if source.get("only_agencies"):
            before = connection.execute("SELECT count(*) FROM new_trips").fetchone()[0]
            connection.execute("DELETE FROM new_trips WHERE route_id NOT IN (SELECT route_id FROM new_routes WHERE agency_id IN (SELECT unnest(?)))", [source["only_agencies"]])
            print(f"  {name}: {before - connection.execute('SELECT count(*) FROM new_trips').fetchone()[0]:,} trips of other operators left out")
        connection.execute("DELETE FROM new_trips WHERE trip_id NOT IN (SELECT trip_id FROM new_running)")
        # the engine needs every clock time; a stop without one is passed over, unless the whole trip lacks them
        blank = connection.execute("SELECT count(*) FROM new_stop_times JOIN new_trips USING(trip_id) WHERE coalesce(arrival_time, '') = '' AND coalesce(departure_time, '') = ''").fetchone()[0]
        connection.execute(f"""CREATE OR REPLACE TEMP TABLE new_events AS SELECT trip_id, stop_id, stop_sequence::INTEGER AS stop_sequence,
            {clock("coalesce(nullif(arrival_time,''), departure_time)")} AS arrival_seconds, {clock("coalesce(nullif(departure_time,''), arrival_time)")} AS departure_seconds,
            coalesce(pickup_type, '0') <> '1' AS can_board, coalesce(drop_off_type, '0') <> '1' AS can_alight
            FROM new_stop_times JOIN new_trips USING(trip_id) WHERE coalesce(arrival_time, '') <> '' OR coalesce(departure_time, '') <> ''""")
        headways = connection.execute(f"SELECT trip_id, {clock('start_time')}, {clock('end_time')}, greatest(headway_secs::INTEGER, 60) FROM new_frequencies WHERE trip_id IN (SELECT trip_id FROM new_trips)").fetchall()
        if headways:
            runs = [(trip, f"{trip}@{begin + step * headway}", begin + step * headway) for trip, begin, end, headway in headways for step in range(-((begin - end) // headway))]
            connection.execute("CREATE OR REPLACE TEMP TABLE runs (trip_id VARCHAR, run_id VARCHAR, start INTEGER)")
            connection.executemany("INSERT INTO runs VALUES (?, ?, ?)", runs)
            connection.execute("""INSERT INTO new_events SELECT r.run_id, e.stop_id, e.stop_sequence, e.arrival_seconds - f.first + r.start, e.departure_seconds - f.first + r.start, e.can_board, e.can_alight
                FROM runs r JOIN new_events e USING(trip_id) JOIN (SELECT trip_id, min(departure_seconds) AS first FROM new_events GROUP BY trip_id) f USING(trip_id)""")
            connection.execute("INSERT INTO new_trips SELECT t.route_id, t.service_id, r.run_id, t.trip_short_name, t.trip_headsign FROM runs r JOIN new_trips t USING(trip_id)")
            connection.execute("INSERT INTO new_running SELECT n.kind, r.run_id FROM runs r JOIN new_running n USING(trip_id)")
            for table in ("new_trips", "new_events", "new_running"):
                connection.execute(f"DELETE FROM {table} WHERE trip_id IN (SELECT trip_id FROM runs)")
        # each trip is its own service, so that a repeated trip can be taken out for one kind of day alone
        key = lambda column: f"'{name}:' || {column}"
        for kind in KINDS:
            for date in {local[kind], of_trains[kind]}:
                connection.execute(f"INSERT INTO active SELECT '{date}', {key('trip_id')} FROM new_trips WHERE trip_id IN (SELECT trip_id FROM new_running WHERE kind = '{kind}') EXCEPT SELECT * FROM active")
        connection.execute(f"INSERT INTO trips SELECT {key('route_id')}, {key('trip_id')}, {key('trip_id')}, trip_short_name, trip_headsign, '{name}' FROM new_trips")
        connection.execute(f"INSERT INTO agency SELECT {key('coalesce(agency_id, chr(45))')}, agency_name, agency_timezone, '{name}' FROM new_agency")
        types = {row[0]: basic_type(row[0]) for row in connection.execute("SELECT DISTINCT route_type FROM new_routes").fetchall()}
        case = "CASE route_type " + " ".join(f"WHEN '{old}' THEN '{new}'" for old, new in types.items()) + " END"
        only_agency = connection.execute("SELECT count(*), any_value(coalesce(agency_id, chr(45))) FROM new_agency").fetchone()
        assert only_agency[0] == 1 or connection.execute("SELECT count(*) FROM new_routes WHERE agency_id IS NULL").fetchone()[0] == 0
        agency = key(f"coalesce(agency_id, '{only_agency[1]}')") if only_agency[0] == 1 else key("agency_id")
        connection.execute(f"INSERT INTO routes SELECT {key('route_id')}, {agency}, coalesce(nullif(route_short_name, ''), route_long_name), route_long_name, {case}, '{name}', route_type FROM new_routes WHERE route_id IN (SELECT route_id FROM new_trips)")
        nowhere = connection.execute("SELECT count(*) FROM new_stops WHERE try_cast(stop_lat AS DOUBLE) IS NULL OR try_cast(stop_lon AS DOUBLE) IS NULL OR abs(stop_lat::DOUBLE) < 1").fetchone()[0]
        connection.execute(f"""INSERT INTO stops SELECT {key('stop_id')}, stop_name, stop_lat, stop_lon, location_type, CASE WHEN coalesce(parent_station, '') = '' THEN NULL ELSE {key('parent_station')} END, '{name}'
            FROM new_stops WHERE try_cast(stop_lat AS DOUBLE) IS NOT NULL AND try_cast(stop_lon AS DOUBLE) IS NOT NULL AND abs(stop_lat::DOUBLE) >= 1""")
        if source.get("other_clock"):
            seconds = source["other_clock"]["minutes"] * 60
            connection.execute(f"UPDATE new_events SET arrival_seconds = arrival_seconds + {seconds}, departure_seconds = departure_seconds + {seconds} WHERE stop_id IN (SELECT unnest(?))", [source["other_clock"]["stops"]])
        connection.execute(f"INSERT INTO stop_times SELECT {key('trip_id')}, {key('stop_id')}, stop_sequence, arrival_seconds, departure_seconds, can_board, can_alight FROM new_events")
        zones = {row[0] for row in connection.execute("SELECT DISTINCT agency_timezone FROM new_agency").fetchall()}
        assert zones == {listed["time_zone"]}, f"{name}: time zone {zones}"
        per_kind = dict(connection.execute("SELECT kind, count(*) FROM new_running JOIN new_trips USING(trip_id) GROUP BY kind").fetchall())
        print(f"{name}: trips {[per_kind.get(kind, 0) for kind in KINDS]}" + (f", {blank:,} stop events without a time passed over" if blank else "") + (f", {len(runs):,} trips written out from headways" if headways else "")
              + (f", {nowhere} stops without a position" if nowhere else "") + f" | {time.time() - started:.0f} s", flush=True)

    connection.execute("CREATE TABLE feed_info AS SELECT ? AS feed_version, '' AS feed_publisher_name", [local["weekday"]])
    connection.execute("""CREATE TABLE trip_facts AS SELECT t.trip_id, t.source, coalesce(nullif(r.route_short_name, ''), r.route_long_name, '') AS line,
        coalesce(a.agency_name, '') AS operator, coalesce(t.trip_short_name, '') AS number FROM trips t JOIN routes r USING(route_id) LEFT JOIN agency a USING(agency_id)""")
    assert connection.execute("SELECT count(*) FROM trip_facts").fetchone() == connection.execute("SELECT count(*) FROM trips").fetchone(), "a trip lacks its route"

    # trips of two sources that are the same
    connection.execute("CREATE TEMP TABLE source_order (source VARCHAR, place INTEGER)")
    connection.executemany("INSERT INTO source_order VALUES (?, ?)", [(name, place) for place, name in enumerate(names)])
    # squares in which more than one source stops; a square is at least MATCHED_METRES wide
    connection.execute("""CREATE TEMP TABLE events AS SELECT o.place, st.trip_id, st.stop_sequence, st.departure_seconds // 60 AS minute, s.stop_lat::DOUBLE AS latitude, s.stop_lon::DOUBLE AS longitude,
        floor(s.stop_lat::DOUBLE / 0.004)::INTEGER AS row_number, floor(s.stop_lon::DOUBLE / 0.006)::INTEGER AS column_number
        FROM stop_times st JOIN stops s USING(stop_id) JOIN source_order o ON o.source = s.source""")
    connection.execute("""CREATE TEMP TABLE shared_squares AS SELECT row_number, column_number FROM (
        SELECT DISTINCT place, row_number + up AS row_number, column_number + aside AS column_number FROM (SELECT DISTINCT place, row_number, column_number FROM events), (VALUES (-1),(0),(1)) a(up), (VALUES (-1),(0),(1)) b(aside))
        GROUP BY ALL HAVING count(*) > 1""")
    connection.execute("CREATE TEMP TABLE near AS SELECT * FROM events SEMI JOIN shared_squares USING(row_number, column_number)")
    connection.execute("CREATE TEMP TABLE trip_length AS SELECT trip_id, count(*) AS stops FROM stop_times GROUP BY trip_id")
    connection.execute(f"""CREATE TABLE repeated_trips AS WITH spread AS (SELECT *, row_number + up AS to_row, column_number + aside AS to_column FROM near, (VALUES (-1),(0),(1)) a(up), (VALUES (-1),(0),(1)) b(aside)),
        pairs AS (SELECT later.trip_id, earlier.trip_id AS kept_trip_id, count(DISTINCT later.stop_sequence) AS matched FROM spread earlier JOIN near later
            ON later.row_number = earlier.to_row AND later.column_number = earlier.to_column AND later.minute = earlier.minute AND earlier.place < later.place
            WHERE sqrt(((earlier.latitude - later.latitude) * 111195) ** 2 + ((earlier.longitude - later.longitude) * 111195 * cos(radians(later.latitude))) ** 2) <= {MATCHED_METRES} GROUP BY ALL)
        SELECT a.date, p.trip_id, arg_max(p.kept_trip_id, p.matched) AS kept_trip_id, max(p.matched) AS matched, any_value(l.stops) AS stops
        FROM pairs p JOIN trip_length l USING(trip_id) JOIN active a ON a.service_id = p.trip_id JOIN active b ON b.service_id = p.kept_trip_id AND b.date = a.date
        WHERE p.matched >= {MATCHED_STOPS} AND p.matched >= {MATCHED_SHARE} * l.stops GROUP BY a.date, p.trip_id""")
    kind_of = {**{day: kind for kind, day in of_trains.items()}, **{day: kind for kind, day in local.items()}}
    for date, later, earlier, count in connection.execute("""SELECT date, t.source, k.source, count(*) FROM repeated_trips r JOIN trips t ON t.trip_id = r.trip_id JOIN trips k ON k.trip_id = r.kept_trip_id
            GROUP BY ALL ORDER BY 2, 3, 1""").fetchall():
        if date not in local.values():
            continue
        print(f"repeats between sources, {kind_of[date]}: {count:,} trips of {later} are also in {earlier} and are left out")
    connection.execute("DELETE FROM active WHERE (date, service_id) IN (SELECT date, trip_id FROM repeated_trips)")
    # exact repeats inside one source
    connection.execute("""CREATE TEMP TABLE same_trips AS SELECT trip_id, source, hash(list((coalesce(s.parent_station, s.stop_id), arrival_seconds, departure_seconds, can_board, can_alight) ORDER BY stop_sequence)) AS signature
        FROM stop_times JOIN stops s USING(stop_id) GROUP BY trip_id, source""")
    connection.execute("""CREATE TEMP TABLE surplus AS SELECT date, trip_id, source FROM active JOIN same_trips ON trip_id = service_id
        QUALIFY row_number() OVER (PARTITION BY date, source, signature ORDER BY trip_id) > 1""")
    for source, count in connection.execute("SELECT source, count(*) FROM surplus GROUP BY 1 ORDER BY 1").fetchall():
        print(f"exact repeats inside {source}: {count:,} trips over the four days, left out")
    connection.execute("DELETE FROM active WHERE (date, service_id) IN (SELECT date, trip_id FROM surplus)")
    for table in ("trips", "stop_times", "trip_facts"):
        connection.execute(f"DELETE FROM {table} WHERE trip_id NOT IN (SELECT service_id FROM active)")
    orphans = connection.execute("SELECT count(*) FROM stop_times ANTI JOIN stops USING(stop_id)").fetchone()[0]
    print(f"stop events at a stop that is missing from its file or has no position: {orphans:,}")
    print("trips", {kind: connection.execute("SELECT count(*) FROM active WHERE date = ?", [day]).fetchone()[0] for kind, day in local.items()}, f"| {time.time() - started:.0f} s")


if __name__ == "__main__":
    main()
