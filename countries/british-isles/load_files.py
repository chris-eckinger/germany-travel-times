"""Loads several timetable files of one country into one small database, only the trips of the four chosen days.

  python3 -I countries/british-isles/load_files.py <database> <work folder> weekday=<date> friday=<date> saturday=<date> sunday=<date> <name>=<file.zip>[@<operator>] ...

Every file is unpacked, read and deleted again, one after another. A trip whose id was already read from an earlier file
is not read again: the regional files of the British bus service repeat trips that cross a region, under the same id.
Tables: agency, routes, stops, trips(t, trip_id, route_id, service_id, bits, ...), stop_times(t, stop_id, s, a, d, cb, ca).
With @<operator> only the trips of that operator are read. "services=<file.csv>" as the last argument: for the files without @<operator>
and other than "rail", that list (route_id, service_id, bits, from choose_services.py) says what runs, not the calendar. Flights and trips on demand (TFI Anseo) are always left out.
"other_weekdays=<date>,<date>,..." as the last argument: a line without any trip on the chosen weekday takes those of the first of these days on which
it runs (lines that run on Tuesdays only, or begin a week later). Wednesdays do not count, nor lines that run on no other Monday, Tuesday or Thursday.
"bits": 1 weekday, 2 Friday, 4 Saturday, 8 Sunday. All ids start with "<name>:", except stop ids, which are national.
"""
import os
import shutil
import sys
import time
import zipfile

import duckdb

KINDS = ["weekday", "friday", "saturday", "sunday"]
database, work = sys.argv[1:3]
days = dict(argument.split("=") for argument in sys.argv[3:7])
files = [argument.split("=", 1) for argument in sys.argv[7:]]
chosen = files.pop()[1] if files[-1][0] == "services" else None
others = files.pop()[1].split(",") if files[-1][0] == "other_weekdays" else []
assert list(days) == KINDS
if os.path.exists(database):
    os.remove(database)
connection = duckdb.connect(database)
connection.execute("SET memory_limit='9GB'; SET threads=4; SET preserve_insertion_order=false")
connection.execute(f"SET temp_directory='{work}/tmp'")
connection.execute("""CREATE TABLE agency (agency_id VARCHAR, agency_name VARCHAR);
CREATE TABLE routes (route_id VARCHAR, agency_id VARCHAR, line VARCHAR, long_name VARCHAR, route_type INTEGER);
CREATE TABLE stops (stop_id VARCHAR, stop_name VARCHAR, latitude DOUBLE, longitude DOUBLE, parent_station VARCHAR, platform_code VARCHAR);
CREATE TABLE trips (t INTEGER, trip_id VARCHAR, route_id VARCHAR, service_id VARCHAR, bits INTEGER, headsign VARCHAR, file VARCHAR, short_name VARCHAR);
CREATE TABLE stop_times (t INTEGER, stop_id VARCHAR, s INTEGER, a INTEGER, d INTEGER, cb BOOLEAN, ca BOOLEAN)""")


def seconds(column):
    return f"(try_cast(split_part({column},':',1) AS INTEGER)*3600 + try_cast(split_part({column},':',2) AS INTEGER)*60 + try_cast(split_part({column},':',3) AS INTEGER))"


for name, path in files:
    path, _, operator = path.partition('@')
    started, folder = time.time(), f"{work}/unpacked-{name}"
    os.makedirs(folder, exist_ok=True)
    with zipfile.ZipFile(path) as archive:
        members = [member for member in archive.namelist() if member in ("agency.txt", "routes.txt", "stops.txt", "trips.txt", "stop_times.txt", "calendar.txt", "calendar_dates.txt", "frequencies.txt")]
        for member in members:
            archive.extract(member, folder)

    def source(table):
        return f"read_csv('{folder}/{table}.txt', header=true, all_varchar=true, quote='\"', escape='\"', delim=',')"

    def columns(table):
        return [row[0] for row in connection.execute(f"DESCRIBE SELECT * FROM {source(table)}").fetchall()]

    if "frequencies.txt" in members:
        repeated = connection.execute(f"SELECT trip_id, {seconds('start_time')}, {seconds('end_time')}, headway_secs::INTEGER FROM {source('frequencies')}").fetchall()
    else:
        repeated = []
    active = []
    for bit, date in [*enumerate(days.values()), *((4 + number, date) for number, date in enumerate(others))]:
        weekday = connection.execute(f"SELECT lower(dayname(strptime('{date}', '%Y%m%d')))").fetchone()[0]
        regular = f"SELECT service_id FROM {source('calendar')} WHERE start_date<='{date}' AND end_date>='{date}' AND {weekday}='1' UNION " if "calendar.txt" in members else ""
        active.append(f"""SELECT {1 << bit} AS bit, service_id FROM ({regular}SELECT service_id FROM {source('calendar_dates')} WHERE date='{date}' AND exception_type='1')
                          WHERE service_id NOT IN (SELECT service_id FROM {source('calendar_dates')} WHERE date='{date}' AND exception_type='2')""")
    connection.execute("CREATE OR REPLACE TEMP TABLE active AS SELECT service_id, sum(bit)::INTEGER AS bits FROM (" + " UNION ALL ".join(active) + ") GROUP BY service_id")
    runs = "JOIN active USING (service_id)"
    if others:                  # bits 16, 32, ...: the other weekdays, taken by the lines that need them
        connection.execute(f"""CREATE OR REPLACE TEMP TABLE by_line AS SELECT DISTINCT route_id, service_id, bits FROM {source('trips')} JOIN active USING (service_id);
CREATE OR REPLACE TEMP TABLE needy AS SELECT route_id, min(bit) AS bit FROM (SELECT route_id, unnest([{', '.join(str(16 << number) for number in range(len(others)))}]) AS bit, bits FROM by_line)
    WHERE bits & bit > 0 AND route_id NOT IN (SELECT route_id FROM by_line WHERE bits & 1 > 0) GROUP BY 1;
CREATE OR REPLACE TEMP TABLE active AS SELECT * FROM (SELECT route_id, service_id, (bits & 15) + CASE WHEN bits & coalesce(bit, 0) > 0 THEN 1 ELSE 0 END AS bits FROM by_line LEFT JOIN needy USING (route_id)) WHERE bits > 0""")
        runs = "JOIN active USING (route_id, service_id)"
        lines = connection.execute(f"SELECT agency_name, route_short_name FROM needy JOIN {source('routes')} USING (route_id) JOIN {source('agency')} USING (agency_id) ORDER BY 1, 2").fetchall()
        print(f"{name}: weekday trips from another Monday, Tuesday or Thursday for {len(lines)} lines:", ", ".join(f"{company} {line}" for company, line in lines))
    if chosen and not operator and name != "rail":
        connection.execute(f"CREATE OR REPLACE TEMP TABLE active AS SELECT route_id, service_id, bits::INTEGER AS bits FROM read_csv('{chosen}', header=true, all_varchar=true)")
        runs = "JOIN active USING (route_id, service_id)"
    connection.execute(f"INSERT INTO agency SELECT '{name}:'||agency_id, agency_name FROM {source('agency')}")
    connection.execute(f"INSERT INTO routes SELECT '{name}:'||route_id, '{name}:'||agency_id, route_short_name, route_long_name, route_type::INTEGER FROM {source('routes')}")
    fields = columns("stops")
    optional = lambda field: field if field in fields else "NULL"
    connection.execute(f"""INSERT INTO stops SELECT stop_id, stop_name, stop_lat::DOUBLE, stop_lon::DOUBLE, nullif({optional('parent_station')},''), {optional('platform_code')}
                           FROM {source('stops')} WHERE stop_id NOT IN (SELECT stop_id FROM stops)""")
    first = connection.execute("SELECT coalesce(max(t), 0) FROM trips").fetchone()[0]
    wanted = f"""route_id IN (SELECT route_id FROM {source('routes')} JOIN {source('agency')} USING (agency_id)
                 WHERE NOT route_type LIKE '11__' AND agency_name <> 'TFI Anseo'""" + (f" AND agency_name = '{operator}'" if operator else "") + ")"
    known = connection.execute(f"SELECT count(*) FROM {source('trips')} {runs} WHERE {wanted} AND trip_id IN (SELECT trip_id FROM trips)").fetchone()[0]
    connection.execute(f"""INSERT INTO trips SELECT {first} + row_number() OVER (), trip_id, '{name}:'||route_id, '{name}:'||service_id, bits, trip_headsign, '{name}', {'trip_short_name' if 'trip_short_name' in columns('trips') else 'NULL'}
                           FROM {source('trips')} {runs} WHERE {wanted} AND trip_id NOT IN (SELECT trip_id FROM trips)""")
    connection.execute(f"""INSERT INTO stop_times SELECT t, stop_id, stop_sequence::INTEGER, {seconds('arrival_time')}, {seconds('departure_time')},
                           coalesce(pickup_type,'0')<>'1', coalesce(drop_off_type,'0')<>'1'
                           FROM {source('stop_times')} JOIN (SELECT t, trip_id FROM trips WHERE file='{name}') USING (trip_id) WHERE arrival_time IS NOT NULL AND departure_time IS NOT NULL""")
    # a trip that repeats at an interval is written out as single trips
    for trip_id, start, end, headway in repeated:
        for row in connection.execute("SELECT t FROM trips WHERE trip_id=? AND file=?", [trip_id, name]).fetchall():
            begins = connection.execute("SELECT min(d) FROM stop_times WHERE t=?", row).fetchone()[0]
            for number, departure in enumerate(range(start, end + 1, headway)):
                new = connection.execute("SELECT max(t) + 1 FROM trips").fetchone()[0]
                if departure != begins:
                    connection.execute("INSERT INTO trips SELECT ?, trip_id||'#'||?, route_id, service_id, bits, headsign, file, short_name FROM trips WHERE t=?", [new, number, row[0]])
                    connection.execute("INSERT INTO stop_times SELECT ?, stop_id, s, a+?, d+?, cb, ca FROM stop_times WHERE t=?", [new, departure - begins, departure - begins, row[0]])
    shutil.rmtree(folder)
    trips, events, empty = connection.execute(f"""SELECT count(*), (SELECT count(*) FROM stop_times WHERE t>{first}), count(*) FILTER (t NOT IN (SELECT t FROM stop_times WHERE t>{first}))
                                            FROM trips WHERE t>{first}""").fetchone()
    print(f"{name}: {trips:,} new trips on the four days, {known:,} already read, {events:,} stop events, {empty:,} trips without stop times, {time.time() - started:.0f} s", flush=True)
