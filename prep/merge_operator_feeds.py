"""Make one timetable out of the many files of a country whose operators publish separately (Italy, Slovenia).

  python3 -I prep/merge_operator_feeds.py read  <sources.json> <files_folder> <work_folder> [<source id> ...]
  python3 -I prep/merge_operator_feeds.py merge <sources.json> <folder of read> <work_folder> <country> <timetable.zip> [--only-cleared]

read: every source by itself (several calls can run side by side with different ids). A source is a GTFS zip or folder at
  <files_folder>/<its "file">. A folder of netex_to_gtfs.py is one too. Written: <work_folder>/<id>/*.parquet and report.json.
  * Every operator of a source gets its own sample dates, trains (rail) apart from the rest: of the dates offered per kind
    of day in sources.json ("dates" and "train_dates", best first), the first that has at least nine tenths of the trips of
    the best one offered. So a file that ends before Christmas gives a day before Christmas, and a day on which one operator
    runs its holiday timetable is passed over for that operator only. The choice is in the report.
  * Trips given by frequency are written out one by one. Missing times between two given ones are filled in by distance.
  * Stops without a usable position are left out.
merge: all sources together, in the order of sources.json (earlier wins).
  * A trip that another source has too is left out: at least 70 % of up to six of its stops, spread evenly, are served by one
    trip of an earlier source, not more than a minute apart and within 200 m (trains: 600 m), on the same kind of day.
  * Railway stops of different sources within 200 m of each other become one station.
  * The result is one GTFS file. Its dates are the four of countries.json; they stand for the kinds of day.
    Every id begins with the source's id, so that a source can be told apart, and left out by building again without it.
  With --only-cleared, sources whose licence is not cleared are left out.
"""
import collections
import datetime
import json
import math
import os
import shutil
import sys
import tempfile
import zipfile

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import duckdb

from country_settings import country_settings

KINDS = ["weekday", "friday", "saturday", "sunday"]
TABLES = ["agency", "routes", "trips", "stops", "calendar", "calendar_dates", "stop_times", "frequencies", "transfers"]
RAIL = "(route_type = 2)"
LONGEST_RIDE_SECONDS = 5 * 3600
# extended route types to the eight basic ones; flights (1100) and what is unknown get none and are left out
BASIC_TYPE = """CASE WHEN {0} BETWEEN 0 AND 7 THEN {0} WHEN {0} IN (11, 800) OR {0} BETWEEN 200 AND 299 OR {0} BETWEEN 700 AND 799 THEN 3 WHEN {0} BETWEEN 100 AND 199 THEN 2
    WHEN {0} BETWEEN 400 AND 699 THEN 1 WHEN {0} = 12 THEN 1 WHEN {0} BETWEEN 900 AND 999 THEN 0 WHEN {0} BETWEEN 1000 AND 1099 OR {0} = 1200 THEN 4 WHEN {0} = 1300 THEN 6 WHEN {0} = 1400 THEN 7 END"""
FIRST_DAY, LAST_DAY = "20261201", "20270131"          # dates looked at when choosing


def connect(path=":memory:"):
    connection = duckdb.connect(path)
    connection.execute("PRAGMA memory_limit='6GB'")
    connection.execute("PRAGMA threads=2")
    connection.execute("PRAGMA preserve_insertion_order=false")
    return connection


def seconds(column):
    part = lambda number: f"try_cast(trim(split_part({column}, ':', {number})) AS INTEGER)"
    return f"({part(1)} * 3600 + {part(2)} * 60 + coalesce({part(3)}, 0))"


def read(settings, source, files, work):
    identifier, path = source["id"], f"{files}/{source['file']}"
    output = f"{work}/{identifier}"
    shutil.rmtree(output, ignore_errors=True)
    os.makedirs(output)
    report = {"source": identifier}
    connection = connect()
    with tempfile.TemporaryDirectory(dir=work) as folder:
        connection.execute(f"PRAGMA temp_directory='{folder}/spill'")
        if not os.path.isdir(path):
            with zipfile.ZipFile(path) as archive:
                for name in archive.namelist():
                    if os.path.basename(name).removesuffix(".txt") in TABLES:
                        with archive.open(name) as start, open(f"{folder}/{os.path.basename(name)}", "wb") as end:
                            shutil.copyfileobj(start, end)
            path = folder
        columns = {}
        for table in TABLES:
            file = f"{path}/{table}.txt"
            if not os.path.exists(file) or not os.path.getsize(file):
                continue
            connection.execute(f"""CREATE TABLE raw_{table} AS SELECT * FROM read_csv('{file}', header=true, all_varchar=true, delim=',', quote='"', escape='"', comment='',
                strict_mode=false, null_padding=true, parallel=false, max_line_size=4000000)""")
            for column, *_ in connection.execute(f"DESCRIBE raw_{table}").fetchall():
                if column != column.strip().lower():
                    connection.execute(f'ALTER TABLE raw_{table} RENAME COLUMN "{column}" TO "{column.strip().lower()}"')
            columns[table] = {row[0] for row in connection.execute(f"DESCRIBE raw_{table}").fetchall()}
        has = lambda table, column, other="NULL": column if column in columns.get(table, ()) else other
        # times count as local time, so a file in another zone (FlixBus and Trenitalia France give UTC) would be one or two hours off
        if "agency_timezone" in columns.get("agency", ()):
            zones = {zone for zone, in connection.execute("SELECT DISTINCT trim(agency_timezone) FROM raw_agency WHERE trim(agency_timezone) <> ''").fetchall()}
            if zones - {settings["time_zone"]}:
                sys.exit(f"{identifier}: its times are in {zones}, not in {settings['time_zone']}")

        # which service runs on which date
        weekday_test = " OR ".join(f"(dayofweek(d) = {number} AND trim({name}) = '1')" for number, name in
                                   enumerate(["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"]))
        parts = []
        if "calendar" in columns:
            parts.append(f"""SELECT strftime(d, '%Y%m%d') AS date, service_id FROM raw_calendar,
                generate_series(strptime('{FIRST_DAY}', '%Y%m%d'), strptime('{LAST_DAY}', '%Y%m%d'), INTERVAL 1 DAY) t(d)
                WHERE strftime(d, '%Y%m%d') BETWEEN start_date AND end_date AND ({weekday_test})""")
        if "calendar_dates" in columns:
            if parts:
                parts[0] += " AND (strftime(d, '%Y%m%d'), service_id) NOT IN (SELECT (date, service_id) FROM raw_calendar_dates WHERE trim(exception_type) = '2')"
            parts.append(f"SELECT date, service_id FROM raw_calendar_dates WHERE trim(exception_type) = '1' AND date BETWEEN '{FIRST_DAY}' AND '{LAST_DAY}'")
        connection.execute("CREATE TABLE active AS " + (" UNION ".join(parts) or "SELECT '' AS date, '' AS service_id WHERE false"))

        single_agency = "(SELECT any_value(agency_id) FROM raw_agency)" if "agency_id" in columns["agency"] else "''"
        connection.execute(f"""CREATE TABLE all_routes AS SELECT route_id, coalesce(nullif({has('routes', 'agency_id')}, ''), {single_agency}, '') AS agency_id,
            coalesce({has('routes', 'route_short_name')}, '') AS route_short_name, coalesce({has('routes', 'route_long_name')}, '') AS route_long_name,
            coalesce(try_cast(route_type AS INTEGER), 3) AS route_type_original, {BASIC_TYPE.format("route_type_original")} AS route_type FROM raw_routes""")
        condition = source.get("only", "true")                     # an SQL condition on route_id, agency_id, route names and route_type
        connection.execute(f"""CREATE TABLE all_trips AS SELECT trip_id, route_id, service_id, agency_id, {RAIL} AS rail, route_type, coalesce({has('trips', 'trip_short_name')}, '') AS trip_short_name
            FROM raw_trips JOIN all_routes USING(route_id) WHERE route_type IS NOT NULL AND ({condition})""")
        kept, left = connection.execute("SELECT (SELECT count(*) FROM all_trips), (SELECT count(*) FROM raw_trips)").fetchone()
        report["trips in the file"], report["trips not wanted from this source"] = left, left - kept

        # how many times a trip given by frequency runs
        frequent = "frequencies" in columns and connection.execute("SELECT count(*) FROM raw_frequencies").fetchone()[0] > 0
        if frequent:
            connection.execute(f"""CREATE TABLE runs AS SELECT DISTINCT trip_id, unnest(range({seconds('start_time')}, {seconds('end_time')}, headway_secs::INTEGER)) AS start
                FROM raw_frequencies WHERE trip_id IN (SELECT trip_id FROM all_trips)""")
        weight = "coalesce(n, 1)" if frequent else "1"
        join = "LEFT JOIN (SELECT trip_id, count(*) AS n FROM runs GROUP BY trip_id) USING(trip_id)" if frequent else ""
        counts = collections.defaultdict(dict)
        for agency, rail, date, number in connection.execute(
                f"SELECT agency_id, rail, date, sum({weight})::BIGINT FROM all_trips JOIN active USING(service_id) {join} GROUP BY ALL").fetchall():
            counts[agency, rail][date] = number
        names = dict(connection.execute(f"SELECT coalesce({has('agency', 'agency_id', chr(39) * 2)}, ''), agency_name FROM raw_agency").fetchall())
        choice, report["operators"] = [], []
        for (agency, rail), dates in sorted(counts.items(), key=lambda item: (item[0][0], item[0][1])):
            taken = {}
            for bit, kind in enumerate(KINDS):
                offered = source.get("dates", settings["train_dates"] if rail else settings["dates"])[kind]
                best = max(dates.get(date, 0) for date in offered)
                if best:
                    date = next(date for date in offered if dates.get(date, 0) >= 0.9 * best)
                    taken[kind] = [date, dates[date], {date: dates.get(date, 0) for date in offered}]
                    choice.append((agency, rail, date, 1 << bit))
            report["operators"].append({"agency": agency, "name": names.get(agency, ""), "rail": rail, "taken": taken,
                                        "first": min(dates), "last": max(dates), "most on one day": max(dates.values())})
        connection.execute("CREATE TABLE choice (agency_id VARCHAR, rail BOOLEAN, date VARCHAR, bit INTEGER)")
        if choice:
            connection.executemany("INSERT INTO choice VALUES (?, ?, ?, ?)", choice)
        own = lambda column: f"'{identifier}:' || {column}"
        connection.execute("""CREATE TABLE chosen AS SELECT trip_id, any_value(route_id) AS route_id, any_value(trip_short_name) AS trip_short_name, sum(bit)::INTEGER AS kinds FROM
            (SELECT DISTINCT trip_id, route_id, trip_short_name, bit FROM all_trips JOIN active USING(service_id) JOIN choice USING(agency_id, rail, date)) GROUP BY trip_id""")

        # stops, and the times of the chosen trips
        connection.execute(f"""CREATE TABLE stops AS SELECT stop_id, any_value(coalesce(stop_name, '')) AS stop_name, any_value(try_cast(stop_lat AS DOUBLE)) AS stop_lat,
            any_value(try_cast(stop_lon AS DOUBLE)) AS stop_lon, any_value(nullif({has('stops', 'parent_station')}, '')) AS parent_station FROM raw_stops GROUP BY stop_id""")
        connection.execute("DELETE FROM stops WHERE stop_lat IS NULL OR stop_lon IS NULL OR stop_lat NOT BETWEEN 34 AND 60 OR stop_lon NOT BETWEEN -6 AND 30")
        for name in source.get("wrong_positions", []):              # stops the source puts at a wrong place, by name
            connection.execute("DELETE FROM stops WHERE stop_name = ?", [name])
        connection.execute("UPDATE stops SET parent_station = NULL WHERE parent_station NOT IN (SELECT stop_id FROM stops)")
        connection.execute(f"""CREATE TABLE times AS SELECT trip_id, s.stop_id, try_cast(stop_sequence AS INTEGER) AS stop_sequence, {seconds('arrival_time')} AS arrival, {seconds('departure_time')} AS departure,
            coalesce(trim({has('stop_times', 'pickup_type')}), '0') <> '1' AS can_board, coalesce(trim({has('stop_times', 'drop_off_type')}), '0') <> '1' AS can_alight,
            p.stop_lat AS latitude, p.stop_lon AS longitude FROM raw_stop_times s SEMI JOIN chosen USING(trip_id) LEFT JOIN stops p ON p.stop_id = s.stop_id""")
        report["stop events without a usable stop, left out"] = connection.execute("SELECT count(*) FROM times WHERE latitude IS NULL").fetchone()[0]
        connection.execute("DELETE FROM times WHERE latitude IS NULL")
        report["times filled in"] = connection.execute("SELECT count(*) FROM times WHERE coalesce(arrival, departure) IS NULL").fetchone()[0]
        order = "PARTITION BY trip_id ORDER BY stop_sequence"
        connection.execute(f"""CREATE TABLE measured AS SELECT *, sum(metres) OVER ({order}) AS way FROM (SELECT *, coalesce(sqrt(pow((latitude - lag(latitude) OVER ({order})) * 111195, 2)
            + pow((longitude - lag(longitude) OVER ({order})) * 111195 * cos(radians(latitude)), 2)), 0) + 1 AS metres FROM times)""")
        before, after = f"OVER ({order} ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING)", f"OVER ({order} ROWS BETWEEN 1 FOLLOWING AND UNBOUNDED FOLLOWING)"
        given_way = "CASE WHEN coalesce(arrival, departure) IS NOT NULL THEN way END"
        connection.execute(f"""CREATE TABLE full_times AS WITH around AS (SELECT *,
              last_value(coalesce(departure, arrival) IGNORE NULLS) {before} AS time_before, last_value({given_way} IGNORE NULLS) {before} AS way_before,
              first_value(coalesce(arrival, departure) IGNORE NULLS) {after} AS time_after, first_value({given_way} IGNORE NULLS) {after} AS way_after FROM measured),
            filled AS (SELECT *, time_before + (time_after - time_before) * (way - way_before) / (way_after - way_before) AS between_them FROM around)
            SELECT trip_id, stop_id, stop_sequence, coalesce(arrival, departure, between_them)::INTEGER AS arrival, coalesce(departure, arrival, between_them)::INTEGER AS departure,
              can_board, can_alight, way FROM filled WHERE coalesce(arrival, departure, between_them) IS NOT NULL""")
        backwards = f"""SELECT DISTINCT trip_id FROM (SELECT trip_id, arrival, departure, lag(departure) OVER ({order}) AS before FROM full_times) WHERE arrival < before OR departure < arrival"""
        report["trips whose times run backwards, left out"] = connection.execute(f"SELECT count(*) FROM ({backwards})").fetchone()[0]
        connection.execute(f"DELETE FROM chosen WHERE trip_id IN ({backwards})")
        if frequent:
            connection.execute(f"""CREATE TABLE begins AS SELECT trip_id, min(departure) AS begin FROM full_times GROUP BY trip_id""")
            connection.execute(f"""COPY (SELECT {own("trip_id || '@' || start")} AS trip_id, {own('stop_id')} AS stop_id, stop_sequence, arrival - begin + start AS arrival_seconds,
                departure - begin + start AS departure_seconds, can_board, can_alight FROM full_times JOIN runs USING(trip_id) JOIN begins USING(trip_id) SEMI JOIN chosen USING(trip_id)
                UNION ALL SELECT {own('trip_id')}, {own('stop_id')}, stop_sequence, arrival, departure, can_board, can_alight FROM full_times SEMI JOIN chosen USING(trip_id)
                WHERE trip_id NOT IN (SELECT trip_id FROM runs)) TO '{output}/stop_times.parquet'""")
            connection.execute(f"""COPY (SELECT {own("trip_id || '@' || start")} AS trip_id, {own('route_id')} AS route_id, kinds, trip_short_name FROM chosen JOIN runs USING(trip_id)
                UNION ALL SELECT {own('trip_id')}, {own('route_id')}, kinds, trip_short_name FROM chosen WHERE trip_id NOT IN (SELECT trip_id FROM runs)) TO '{output}/trips.parquet'""")
            report["trips given by frequency"] = connection.execute("SELECT count(DISTINCT trip_id) FROM runs SEMI JOIN chosen USING(trip_id)").fetchone()[0]
        else:
            connection.execute(f"""COPY (SELECT {own('trip_id')} AS trip_id, {own('stop_id')} AS stop_id, stop_sequence, arrival AS arrival_seconds, departure AS departure_seconds,
                can_board, can_alight FROM full_times SEMI JOIN chosen USING(trip_id)) TO '{output}/stop_times.parquet'""")
            connection.execute(f"COPY (SELECT {own('trip_id')} AS trip_id, {own('route_id')} AS route_id, kinds, trip_short_name FROM chosen) TO '{output}/trips.parquet'")
        connection.execute(f"""COPY (SELECT {own('route_id')} AS route_id, {own('agency_id')} AS agency_id, route_short_name, route_long_name, route_type, route_type_original FROM all_routes
            SEMI JOIN chosen USING(route_id)) TO '{output}/routes.parquet'""")
        connection.execute(f"""COPY (WITH used AS (SELECT DISTINCT stop_id FROM full_times SEMI JOIN chosen USING(trip_id))
            SELECT {own('stop_id')} AS stop_id, stop_name, stop_lat, stop_lon, {own('parent_station')} AS parent_station FROM stops
            WHERE stop_id IN (SELECT stop_id FROM used) OR stop_id IN (SELECT parent_station FROM stops SEMI JOIN used USING(stop_id))) TO '{output}/stops.parquet'""")
        connection.execute("CREATE TABLE agency_names (agency_id VARCHAR, agency_name VARCHAR)")
        connection.executemany("INSERT INTO agency_names VALUES (?, ?)", [(f"{identifier}:{agency}", names.get(agency) or agency) for agency in {agency for agency, _ in counts} | {""}])
        connection.execute(f"COPY agency_names TO '{output}/agency.parquet'")
        if "transfers" in columns:
            connection.execute(f"""COPY (SELECT {own('from_stop_id')} AS from_stop_id, {own('to_stop_id')} AS to_stop_id, coalesce({has('transfers', 'transfer_type')}, '') AS transfer_type,
                coalesce({has('transfers', 'min_transfer_time')}, '') AS min_transfer_time, {', '.join(f"coalesce({own('nullif(' + has('transfers', name) + ', ' + chr(39) * 2 + ')')}, '') AS {name}" for name in ('from_route_id', 'to_route_id', 'from_trip_id', 'to_trip_id'))}
                FROM raw_transfers) TO '{output}/transfers.parquet'""")
        report["trips taken"] = connection.execute(f"SELECT count(*) FROM '{output}/trips.parquet'").fetchone()[0]
        speeds = connection.execute(f"""SELECT count(*), count(DISTINCT trip_id) FROM (SELECT trip_id, metres, arrival - lag(departure) OVER ({order}) AS ride FROM
            (SELECT f.*, m.metres FROM full_times f JOIN measured m USING(trip_id, stop_sequence))) WHERE metres > 3000 AND metres > 90 * greatest(ride, 60)""").fetchone()
        report["rides faster than 320 km/h"], report["trips with such a ride"] = speeds
    json.dump(report, open(f"{output}/report.json", "w"), indent=1, ensure_ascii=False)
    print(identifier, report["trips taken"], "trips", {key: value for key, value in report.items() if value and key not in ("source", "operators", "trips taken")}, flush=True)


def merge(settings, parts, work, country, output, only_cleared):
    sources = [source for source in settings["sources"] if source.get("use", True) and (source["cleared"] or not only_cleared)]
    database = f"{work}/merge.duckdb"
    if os.path.exists(database):
        os.remove(database)
    connection = connect(database)
    connection.execute(f"PRAGMA temp_directory='{work}/spill'")
    connection.execute("CREATE TEMP TABLE source_order (source VARCHAR, place INTEGER)")
    connection.executemany("INSERT INTO source_order VALUES (?, ?)", [(source["id"], place) for place, source in enumerate(sources)])
    for table in ("agency", "routes", "trips", "stops", "stop_times"):
        names = ", ".join(f"'{parts}/{source['id']}/{table}.parquet'" for source in sources)
        connection.execute(f"CREATE {'TEMP' if table == 'trips' else ''} TABLE {'taken_trips' if table == 'trips' else table} AS SELECT * FROM read_parquet([{names}], union_by_name=true)")
    connection.execute("CREATE TEMP TABLE ranked AS SELECT t.*, place, route_type, " + RAIL + " AS rail FROM taken_trips t JOIN routes USING(route_id) JOIN source_order ON source = split_part(trip_id, ':', 1)")

    # trips that an earlier source has too
    connection.execute("""CREATE TEMP TABLE events AS SELECT trip_id, kinds, place, rail, stop_lat, stop_lon, departure_seconds // 60 AS minute,
        row_number() OVER (PARTITION BY trip_id ORDER BY stop_sequence) - 1 AS number, count(*) OVER (PARTITION BY trip_id) AS length
        FROM stop_times JOIN ranked USING(trip_id) JOIN stops USING(stop_id)""")
    connection.execute("""CREATE TEMP TABLE samples AS SELECT * FROM events WHERE length <= 6 OR number IN
        (0, length - 1, (length - 1) // 5, 2 * (length - 1) // 5, 3 * (length - 1) // 5, 4 * (length - 1) // 5)""")
    connection.execute("CREATE TEMP TABLE sample_counts AS SELECT trip_id, count(*) AS samples FROM samples GROUP BY trip_id")
    pairs = []
    for rail, cell, metres in ((False, 0.003, 200), (True, 0.009, 600)):
        pairs.append(f"""SELECT s.trip_id, e.trip_id AS earlier, s.kinds & e.kinds AS shared, count(DISTINCT s.number) AS same FROM
            (SELECT *, floor(stop_lat / {cell})::INTEGER + dy AS y, floor(stop_lon / {cell})::INTEGER + dx AS x, minute + dt AS at FROM samples,
              range(-1, 2) a(dy), range(-1, 2) b(dx), range(-1, 2) c(dt) WHERE rail = {rail} AND place > 0) s
            JOIN (SELECT *, floor(stop_lat / {cell})::INTEGER AS y, floor(stop_lon / {cell})::INTEGER AS x FROM events WHERE rail = {rail}) e
              ON e.y = s.y AND e.x = s.x AND e.minute = s.at AND e.place < s.place AND (e.kinds & s.kinds) > 0
            WHERE pow((s.stop_lat - e.stop_lat) * 111195, 2) + pow((s.stop_lon - e.stop_lon) * 111195 * cos(radians(s.stop_lat)), 2) <= {metres * metres} GROUP BY ALL""")
    connection.execute("CREATE TEMP TABLE pairs AS " + " UNION ALL ".join(pairs))
    connection.execute("""CREATE TEMP TABLE doubles AS SELECT trip_id, bit_or(shared) AS doubled, any_value(earlier) AS earlier FROM pairs JOIN sample_counts USING(trip_id)
        WHERE same >= 0.7 * samples AND same >= 2 GROUP BY trip_id""")
    # and exact repetitions inside one source
    connection.execute("""CREATE TEMP TABLE prints AS SELECT trip_id, any_value(kinds) AS kinds, any_value(place) AS place, hash(list((round(stop_lat, 4), round(stop_lon, 4), minute) ORDER BY number)) AS print
        FROM events GROUP BY trip_id""")
    connection.execute("""CREATE TEMP TABLE repeats AS SELECT later.trip_id, bit_or(later.kinds & first.kinds) AS doubled FROM prints later JOIN prints first
        ON first.print = later.print AND first.place = later.place AND first.trip_id < later.trip_id AND (first.kinds & later.kinds) > 0 GROUP BY later.trip_id""")
    # a bus or tram that needs hours for one ride: a wrong time in the source; the trip is left out
    connection.execute(f"""CREATE TEMP TABLE wrong AS SELECT DISTINCT trip_id FROM (SELECT trip_id, arrival_seconds - lag(departure_seconds) OVER (PARTITION BY trip_id ORDER BY stop_sequence) AS ride
        FROM stop_times) JOIN ranked USING(trip_id) WHERE ride > {LONGEST_RIDE_SECONDS} AND route_type NOT IN (2, 4)""")
    print("left out because one ride takes more than 5 hours:", connection.execute("SELECT split_part(trip_id, ':', 1), count(*) FROM wrong GROUP BY ALL ORDER BY 2 DESC").fetchall())
    print("left out because an earlier source has the trip too (source, earlier source, kinds of vehicle, trips):")
    for row in connection.execute("""SELECT split_part(d.trip_id, ':', 1), split_part(earlier, ':', 1), a.route_type, b.route_type, count(*) FROM doubles d
            JOIN ranked a USING(trip_id) JOIN ranked b ON b.trip_id = earlier GROUP BY ALL HAVING count(*) >= 5 ORDER BY 5 DESC""").fetchall():
        print("  ", *row)
    print("left out as exact repetitions inside a source:", connection.execute("SELECT split_part(trip_id, ':', 1), count(*) FROM repeats GROUP BY ALL HAVING count(*) >= 20 ORDER BY 2 DESC").fetchall())
    connection.execute("""CREATE TABLE trips AS SELECT trip_id, route_id, kinds::VARCHAR AS service_id, trip_short_name FROM (SELECT trip_id, route_id, trip_short_name,
        t.kinds & ~coalesce(d.doubled, 0) & ~coalesce(r.doubled, 0) AS kinds FROM ranked t LEFT JOIN doubles d USING(trip_id) LEFT JOIN repeats r USING(trip_id) ANTI JOIN wrong USING(trip_id)) WHERE kinds > 0""")
    connection.execute("DELETE FROM stop_times WHERE trip_id NOT IN (SELECT trip_id FROM trips)")
    days = country_settings(country)["days"]

    # railway stations of different sources that are one place
    rail_stops = connection.execute("""SELECT DISTINCT coalesce(p.stop_id, s.stop_id), coalesce(p.stop_lat, s.stop_lat), coalesce(p.stop_lon, s.stop_lon), place FROM stops s
        LEFT JOIN stops p ON p.stop_id = s.parent_station JOIN (SELECT DISTINCT stop_id, place FROM stop_times JOIN ranked USING(trip_id) WHERE rail) u ON u.stop_id = s.stop_id ORDER BY place, 1""").fetchall()
    grid, joined = collections.defaultdict(list), {}
    for stop, latitude, longitude, place in rail_stops:
        if stop in joined:
            continue
        y, x, nearest = int(latitude / 0.005), int(longitude / 0.005), None
        for other, other_latitude, other_longitude, other_place in (entry for dy in (-1, 0, 1) for dx in (-1, 0, 1) for entry in grid[y + dy, x + dx]):
            metres = math.hypot((latitude - other_latitude) * 111195, (longitude - other_longitude) * 111195 * math.cos(math.radians(latitude)))
            if other_place != place and metres <= 200 and (nearest is None or metres < nearest[0]):
                nearest = metres, other
        if nearest:
            joined[stop] = nearest[1]
        else:
            grid[y, x].append((stop, latitude, longitude, place))
    connection.execute("CREATE TEMP TABLE joined (stop_id VARCHAR, station VARCHAR)")
    if joined:
        connection.executemany("INSERT INTO joined VALUES (?, ?)", list(joined.items()))
    connection.execute("UPDATE stops SET parent_station = station FROM joined WHERE joined.stop_id = coalesce(stops.parent_station, stops.stop_id)")
    print("railway stations joined between sources:", len(joined))
    connection.execute("CREATE TABLE calendar_dates (service_id VARCHAR, date VARCHAR, exception_type INTEGER)")
    connection.executemany("INSERT INTO calendar_dates VALUES (?, ?, 1)", [(str(mask), days[kind]) for bit, kind in enumerate(KINDS) for mask in range(16) if mask >> bit & 1])
    # ids without marks another program could take for a comma, a quote or a comment; trips, routes and operators are numbered within their source
    for table, column in (("trips", "trip_id"), ("routes", "route_id"), ("agency", "agency_id")):
        connection.execute(f"""CREATE TEMP TABLE new_{column} AS SELECT {column}, split_part({column}, ':', 1) || ':' || row_number() OVER (PARTITION BY split_part({column}, ':', 1) ORDER BY {column}) AS new_id
            FROM (SELECT DISTINCT {column} FROM {table})""")
    for table, column in (("trips", "trip_id"), ("stop_times", "trip_id"), ("trips", "route_id"), ("routes", "route_id"), ("routes", "agency_id"), ("agency", "agency_id")):
        connection.execute(f"CREATE OR REPLACE TABLE {table} AS SELECT t.* REPLACE (n.new_id AS {column}) FROM {table} t LEFT JOIN new_{column} n USING({column})")
    clean = lambda column: f"regexp_replace({column}, '[^A-Za-z0-9:._-]', '_', 'g')"
    before, after = connection.execute(f"SELECT count(DISTINCT stop_id), count(DISTINCT {clean('stop_id')}) FROM stops").fetchone()
    if before != after:
        sys.exit(f"{before - after} stop ids are the same after cleaning")
    connection.execute(f"UPDATE stops SET stop_id = {clean('stop_id')}, parent_station = {clean('parent_station')}")
    connection.execute(f"UPDATE stop_times SET stop_id = {clean('stop_id')}")
    clock = lambda column: f"printf('%02d:%02d:%02d', {column} // 3600, {column} // 60 % 60, {column} % 60)"
    tables = {
        "agency": f"SELECT agency_id, agency_name, '' AS agency_url, '{country_settings(country)['time_zone']}' AS agency_timezone FROM agency WHERE agency_id IN (SELECT agency_id FROM routes) ORDER BY 1",
        "routes": "SELECT * FROM routes WHERE route_id IN (SELECT route_id FROM trips) ORDER BY route_id", "trips": "SELECT * FROM trips ORDER BY trip_id",
        "stops": "SELECT * FROM stops WHERE stop_id IN (SELECT stop_id FROM stop_times) OR stop_id IN (SELECT parent_station FROM stops SEMI JOIN stop_times USING(stop_id)) ORDER BY stop_id",
        "calendar_dates": "SELECT * FROM calendar_dates",
        "feed_info": f"SELECT 'made from {len(sources)} files, see the notes' AS feed_publisher_name, '{datetime.date.today():%Y%m%d}' AS feed_version",
        "stop_times": f"""SELECT trip_id, {clock('arrival_seconds')} AS arrival_time, {clock('departure_seconds')} AS departure_time, stop_id, stop_sequence,
            (NOT can_board)::INTEGER AS pickup_type, (NOT can_alight)::INTEGER AS drop_off_type FROM stop_times ORDER BY trip_id, stop_sequence"""}
    with_changes = [f"'{parts}/{source['id']}/transfers.parquet'" for source in sources if os.path.exists(f"{parts}/{source['id']}/transfers.parquet")]
    if with_changes:
        tables["transfers"] = f"SELECT * REPLACE ({clean('from_stop_id')} AS from_stop_id, {clean('to_stop_id')} AS to_stop_id) FROM read_parquet([{', '.join(with_changes)}], union_by_name=true) WHERE coalesce(try_cast(min_transfer_time AS INTEGER), 0) > 0 AND from_route_id = '' AND from_trip_id = ''"     # 0 seconds says nothing
    with zipfile.ZipFile(output, "w", zipfile.ZIP_DEFLATED, compresslevel=6) as archive:
        for table, query in tables.items():
            connection.execute(f"COPY ({query}) TO '{work}/{table}.txt' (HEADER, DELIMITER ',')")
            archive.write(f"{work}/{table}.txt", f"{table}.txt")
            os.remove(f"{work}/{table}.txt")
    print("trips per kind of day, by source:")
    for row in connection.execute("SELECT split_part(trip_id, ':', 1) AS source, " + ", ".join(f"count(*) FILTER (WHERE service_id::INTEGER >> {bit} & 1 = 1)" for bit in range(4)) +
                                  " FROM trips GROUP BY source UNION ALL SELECT 'all', " + ", ".join(f"count(*) FILTER (WHERE service_id::INTEGER >> {bit} & 1 = 1)" for bit in range(4)) + " FROM trips ORDER BY 2 DESC").fetchall():
        print("  ", *row)


if __name__ == "__main__":
    settings = json.load(open(sys.argv[2], encoding="utf-8"))
    if sys.argv[1] == "read":
        wanted = sys.argv[5:]
        os.makedirs(sys.argv[4], exist_ok=True)
        for entry in settings["sources"]:
            if not wanted or entry["id"] in wanted:
                read(settings, entry, *sys.argv[3:5])
    else:
        merge(settings, *sys.argv[3:7], "--only-cleared" in sys.argv)
