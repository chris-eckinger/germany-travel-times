"""Puts the timetable files of a country that has more than one into a single one, for the scripts written for one file.

Usage: python3 -I prep/merge_feeds.py <sources.json> <folder with the zip files> <days: weekday=20270107,friday=...> <output timetable.zip> [<report.json>]

<sources.json> (countries/<country>-sources.json) lists the files under "sources"; fields used here:
  id, file                 a short name, and the zip file in the folder
  days                     dates that differ from the country's, for a file that does not cover them: {"weekday": "20261216"}
  leave_out_route_types    kinds of vehicle another file of the list already covers (after bringing them down to the basic numbers)
  keep_agencies / leave_out_agencies   only these operators, or all but these (agency_name)
  copies                   ids of other sources whose trips this one may repeat; its own copy goes
  trains_descriptions      route_desc values that follow the train date like trains (Switzerland: "EV", replacement buses)
  train_date_only_abroad   {"kinds": ["saturday"], "home_prefix": "ch:"}: on these kinds of day the train date holds only for trains with a stop
                           whose id does not begin like that; for a holiday at home on the date the neighbours use
  carried_on               {"routes": [...], "days": {"weekday": "20261217", ...}}: lines (route_id) the file enters only up to New Year although they
                           go on; they take the trips of these ordinary days, and only those (found with lines_that_end.py)
  least_headway_seconds    a headway shorter than this is written out at this interval (cable cars every minute)
A date may be written <date>/<train date> as in countries.json: trains, and all of a file marked "trains": true, then follow the train date.
and beside "sources": same_name_metres, same_name_train_metres: stations of one name this close to each other are one station.

What it does, in this order:
  1. Only the trips of the four days are kept. The new calendar names the dates of <days>, whatever date a file gave; with a train
     date, every trip is listed on both, because the choice between the two is already made here.
  2. Basic numbers for the kinds of vehicle (1xx train = 2, 2xx and 7xx bus = 3, 4xx = 1, 8xx trolleybus = 3, 9xx tram = 0 ...).
  3. Trips given by headway (frequencies.txt) are written out one by one; missing times are spread evenly between the known ones.
  4. Trips a passenger stays seated between (transfers.txt, type 4) become one trip, on the days given there.
  5. Stations of one name near each other become one. Every platform stays a stop of its own with parent_station set: the
     change times are counted from the platforms in use.
  6. Double trips go: the same stations at the same times; and between files named in "copies" the same times at stops
     within 300 m of each other.
Departure and arrival times are never changed. transfers.txt keeps the change times, except general ones of 0 seconds.
"""
import csv
import io
import json
import math
import os
import sys
import tempfile
import unicodedata
import zipfile
from collections import Counter, defaultdict

import duckdb

KINDS = ["weekday", "friday", "saturday", "sunday"]
COPY_METRES = 300
sources_path, folder, days_text, output = sys.argv[1:5]
settings = json.load(open(sources_path, encoding="utf-8"))
days = dict(entry.split("=") for entry in days_text.split(","))
assert not any("+" in date for date in days.values()), "a second date to fill missing routes is not supported here"
assert sorted(days) == sorted(KINDS)
work = tempfile.mkdtemp(prefix="merge-", dir=os.path.dirname(os.path.abspath(output)))
base = duckdb.connect(f"{work}/merge.duckdb")
base.execute("PRAGMA memory_limit='7GB'")
base.execute("PRAGMA threads=4")
base.execute("PRAGMA preserve_insertion_order=false")
base.execute("CREATE TABLE events (source SMALLINT, trip VARCHAR, place INTEGER, stop VARCHAR, arrival INTEGER, departure INTEGER, pickup VARCHAR, dropoff VARCHAR)")
base.execute("CREATE TABLE trips (source SMALLINT, trip VARCHAR, route VARCHAR, kinds INTEGER, headsign VARCHAR, number VARCHAR)")
base.execute("CREATE TABLE routes (route VARCHAR, agency VARCHAR, short_name VARCHAR, long_name VARCHAR, route_type INTEGER, original INTEGER)")
base.execute("CREATE TABLE agencies (agency VARCHAR, name VARCHAR, url VARCHAR, zone VARCHAR)")
base.execute("CREATE TABLE stops (stop VARCHAR, station VARCHAR, name VARCHAR, latitude DOUBLE, longitude DOUBLE, own_name VARCHAR, own_latitude DOUBLE, own_longitude DOUBLE, platform VARCHAR)")
base.execute("CREATE TABLE changes (stop_from VARCHAR, stop_to VARCHAR, route_from VARCHAR, route_to VARCHAR, trip_from VARCHAR, trip_to VARCHAR, kind VARCHAR, seconds VARCHAR)")
one = lambda query, *more: base.execute(query, *more).fetchone()[0]
report = []

BASIC = """CASE WHEN t < 100 THEN CASE t WHEN 11 THEN 3 WHEN 5 THEN 0 ELSE t END WHEN t < 200 THEN 2 WHEN t < 300 THEN 3 WHEN t < 400 THEN 2 WHEN t < 700 THEN 1
           WHEN t < 900 THEN 3 WHEN t < 1000 THEN 0 WHEN t < 1300 THEN 4 WHEN t < 1400 THEN 6 WHEN t = 1400 THEN 7 WHEN t = 1701 THEN 6 WHEN t = 1702 THEN 3 ELSE 3 END"""
SECONDS = "(split_part(trim({0}),':',1)::INTEGER*3600 + split_part({0},':',2)::INTEGER*60 + split_part({0},':',3)::INTEGER)"


def table(archive_folder, name, columns, required=True):
    """A view on one text file with exactly these columns; missing ones are empty, blanks around values and empty texts count as nothing."""
    path = f"{archive_folder}/{name}.txt"
    if not os.path.exists(path) or os.path.getsize(path) < 3:
        assert not required, f"{path} is missing"
        base.execute(f"CREATE OR REPLACE TEMP TABLE f_{name} (" + ", ".join(f"{column} VARCHAR" for column in columns) + ")")
        return
    read = f"read_csv('{path}', header=true, all_varchar=true, delim=',', quote='\"', escape='\"', null_padding=true, strict_mode=false, parallel=false)"
    found = {row[0].strip().lstrip("\ufeff").strip('"').lower(): row[0] for row in base.execute(f"DESCRIBE SELECT * FROM {read}").fetchall()}
    chosen = ", ".join(f"nullif(trim(\"{found[column]}\"), '') AS {column}" if column in found else f"NULL::VARCHAR AS {column}" for column in columns)
    base.execute(f"CREATE OR REPLACE TEMP TABLE f_{name} AS SELECT {chosen} FROM {read}")


def quoted(values):
    return ", ".join("'" + value.replace("'", "''") + "'" for value in values)


for number, source in enumerate(settings["sources"]):
    path, key = f"{folder}/{source['file']}", source["id"]
    unpacked = tempfile.mkdtemp(dir=work)
    with zipfile.ZipFile(path) as archive:
        for entry in archive.infolist():
            name = os.path.basename(entry.filename)
            if name in ("agency.txt", "routes.txt", "trips.txt", "stops.txt", "calendar.txt", "calendar_dates.txt", "stop_times.txt", "transfers.txt", "frequencies.txt"):
                with archive.open(entry) as inside, open(f"{unpacked}/{name}", "wb") as outside:
                    while block := inside.read(1 << 22):
                        outside.write(block)
    table(unpacked, "agency", ["agency_id", "agency_name", "agency_url", "agency_timezone"])
    table(unpacked, "routes", ["route_id", "agency_id", "route_short_name", "route_long_name", "route_type", "route_desc"])
    table(unpacked, "trips", ["route_id", "service_id", "trip_id", "trip_headsign", "trip_short_name"])
    table(unpacked, "stops", ["stop_id", "stop_name", "stop_lat", "stop_lon", "parent_station", "location_type", "platform_code"])
    table(unpacked, "calendar", ["service_id", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday", "start_date", "end_date"], False)
    table(unpacked, "calendar_dates", ["service_id", "date", "exception_type"], False)
    table(unpacked, "stop_times", ["trip_id", "arrival_time", "departure_time", "stop_id", "stop_sequence", "pickup_type", "drop_off_type"])
    table(unpacked, "transfers", ["from_stop_id", "to_stop_id", "from_route_id", "to_route_id", "from_trip_id", "to_trip_id", "transfer_type", "min_transfer_time", "service_id"], False)
    table(unpacked, "frequencies", ["trip_id", "start_time", "end_time", "headway_secs"], False)

    # 1. which services run on this file's own four dates
    dates = {**days, **source.get("days", {})}
    abroad = source.get("train_date_only_abroad", {})
    base.execute("CREATE OR REPLACE TEMP TABLE f_services (service_id VARCHAR, kinds INTEGER, trains INTEGER)")
    for bit, kind in enumerate(KINDS):
        if not dates.get(kind):                      # the file has no such day: its trips are missing on this kind of day
            continue
        local_date, _, train_date = dates[kind].partition("/")
        for trains, date in ((0, local_date), (1, train_date or local_date), (2, local_date if kind in abroad.get("kinds", []) else train_date or local_date)):
            weekday = one(f"SELECT lower(dayname(strptime('{date}', '%Y%m%d')))")
            base.execute(f"""INSERT INTO f_services
                SELECT service_id, {1 << bit}, {trains} FROM (
                  SELECT service_id FROM f_calendar WHERE {weekday} = '1' AND '{date}' BETWEEN start_date AND end_date
                    AND service_id NOT IN (SELECT service_id FROM f_calendar_dates WHERE date = '{date}' AND exception_type = '2' AND service_id IS NOT NULL)
                  UNION SELECT service_id FROM f_calendar_dates WHERE date = '{date}' AND exception_type = '1')""")
    carried = source.get("carried_on", {})
    for kind, date in carried.get("days", {}).items():       # 3: the ordinary days of lines that are carried on
        weekday = one(f"SELECT lower(dayname(strptime('{date}', '%Y%m%d')))")
        base.execute(f"""INSERT INTO f_services SELECT service_id, {1 << KINDS.index(kind)}, 3 FROM (
              SELECT service_id FROM f_calendar WHERE {weekday} = '1' AND '{date}' BETWEEN start_date AND end_date
                AND service_id NOT IN (SELECT service_id FROM f_calendar_dates WHERE date = '{date}' AND exception_type = '2' AND service_id IS NOT NULL)
              UNION SELECT service_id FROM f_calendar_dates WHERE date = '{date}' AND exception_type = '1')""")
    # the kinds of vehicle and the operators
    kept = "true"
    if source.get("leave_out_route_types"):
        kept += f" AND basic NOT IN ({', '.join(map(str, source['leave_out_route_types']))})"
    if source.get("keep_agencies"):
        kept += f" AND coalesce(agency_name, '') IN ({quoted(source['keep_agencies'])})"
    if source.get("leave_out_agencies"):
        kept += f" AND coalesce(agency_name, '') NOT IN ({quoted(source['leave_out_agencies'])})"
    base.execute(f"""CREATE OR REPLACE TEMP TABLE f_kept AS SELECT * FROM (
        SELECT r.route_id, coalesce(a.agency_id, r.agency_id, 'only') AS agency_id, a.agency_name, route_short_name, route_long_name, route_desc, t AS original, {BASIC} AS basic
        FROM (SELECT *, coalesce(route_type, '3')::INTEGER AS t FROM f_routes) r
        LEFT JOIN f_agency a ON a.agency_id = r.agency_id OR (SELECT count(*) FROM f_agency) = 1) WHERE {kept}""")
    base.execute(f"CREATE OR REPLACE TEMP TABLE f_with_trains AS SELECT route_id, {str(source.get('trains', False)).lower()} OR basic = 2 OR coalesce(route_desc, '') IN ({quoted(source.get('trains_descriptions', ['-']))}) AS trains FROM f_kept GROUP BY ALL")
    # which date a trip follows: 0 the local one, 1 the train date, 2 trains without a stop abroad
    home = f"trip_id NOT IN (SELECT trip_id FROM f_stop_times WHERE NOT starts_with(stop_id, '{abroad['home_prefix']}'))" if abroad else "false"
    base.execute(f"""CREATE OR REPLACE TEMP TABLE f_follows AS SELECT trip_id, CASE WHEN route_id IN ({quoted(carried.get('routes', ['-']))}) THEN 3 WHEN NOT coalesce(w.trains, false) THEN 0 WHEN {home} THEN 2 ELSE 1 END AS trains FROM f_trips LEFT JOIN f_with_trains w USING(route_id)""")
    base.execute("""CREATE OR REPLACE TEMP TABLE f_running AS SELECT t.*, s.kinds FROM f_trips t JOIN f_follows w USING(trip_id)
        JOIN f_services s ON s.service_id = t.service_id AND s.trains = w.trains""")
    for route in carried.get("routes", []):
        assert one("SELECT count(*) FROM f_running WHERE route_id = ?", [route]), f"{key}: no trip of {route} to carry on"
        on_the_day = one("SELECT count(*) FROM f_trips JOIN f_services s USING(service_id) WHERE route_id = ? AND s.trains = 0", [route])
        assert not on_the_day, f"{key}: {route} has {on_the_day} trips on the days themselves, nothing to carry on"
    if carried:
        print(f"{key}: {len(carried['routes'])} lines carried on, trips", dict(zip(KINDS, base.execute("SELECT " + ", ".join(f"count(DISTINCT trip_id) FILTER (kinds & {1 << bit} > 0)" for bit in range(4)) + " FROM f_running JOIN f_follows USING(trip_id) WHERE trains = 3").fetchone())))
    before = one("SELECT count(DISTINCT trip_id) FROM f_running")
    base.execute(f"""CREATE OR REPLACE TEMP TABLE f_chosen AS SELECT trip_id, any_value(route_id) AS route_id, bit_or(kinds) AS kinds, any_value(trip_headsign) AS headsign,
        any_value(trip_short_name) AS number FROM f_running JOIN (SELECT DISTINCT route_id FROM f_kept) USING(route_id) GROUP BY trip_id""")
    # 3. the stops of each trip, missing times spread evenly
    base.execute(f"""CREATE OR REPLACE TEMP TABLE f_events AS
        SELECT trip_id, row_number() OVER (PARTITION BY trip_id ORDER BY stop_sequence::INTEGER) - 1 AS place, stop_id,
               {SECONDS.format("coalesce(arrival_time, departure_time)")} AS arrival, {SECONDS.format("coalesce(departure_time, arrival_time)")} AS departure,
               coalesce(pickup_type, '0') AS pickup, coalesce(drop_off_type, '0') AS dropoff
        FROM f_stop_times JOIN f_chosen USING(trip_id)""")
    untimed = one("SELECT count(*) FROM f_events WHERE arrival IS NULL")
    if untimed:
        base.execute("""CREATE OR REPLACE TEMP TABLE f_events AS
            WITH known AS (SELECT *, last_value(CASE WHEN departure IS NOT NULL THEN place END IGNORE NULLS) OVER earlier AS p0, last_value(departure IGNORE NULLS) OVER earlier AS t0,
                first_value(CASE WHEN arrival IS NOT NULL THEN place END IGNORE NULLS) OVER later AS p1, first_value(arrival IGNORE NULLS) OVER later AS t1 FROM f_events
                WINDOW earlier AS (PARTITION BY trip_id ORDER BY place ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW), later AS (PARTITION BY trip_id ORDER BY place ROWS BETWEEN CURRENT ROW AND UNBOUNDED FOLLOWING))
            SELECT trip_id, place, stop_id, coalesce(arrival, (t0 + (t1 - t0) * (place - p0) / (p1 - p0))::INTEGER) AS arrival,
                   coalesce(departure, (t0 + (t1 - t0) * (place - p0) / (p1 - p0))::INTEGER) AS departure, pickup, dropoff FROM known""")
    base.execute("DELETE FROM f_events WHERE arrival IS NULL OR departure IS NULL")
    repeated = one("SELECT count(DISTINCT trip_id) FROM f_frequencies JOIN f_chosen USING(trip_id)")
    if repeated:
        base.execute(f"""CREATE OR REPLACE TEMP TABLE f_runs AS
            SELECT trip_id, trip_id || '#' || start AS new_id, start - first AS shift FROM (
              SELECT trip_id, unnest(range({SECONDS.format('start_time')}, {SECONDS.format('end_time')}, greatest(headway_secs::INTEGER, {source.get('least_headway_seconds', 1)}))) AS start FROM f_frequencies)
            JOIN (SELECT trip_id, min(departure) AS first FROM f_events GROUP BY trip_id) USING(trip_id)""")
        base.execute("""INSERT INTO f_events SELECT new_id, place, stop_id, arrival + shift, departure + shift, pickup, dropoff FROM f_runs JOIN f_events USING(trip_id)""")
        base.execute("INSERT INTO f_chosen SELECT new_id, route_id, kinds, headsign, number FROM f_runs JOIN f_chosen USING(trip_id)")
        for name in ("f_events", "f_chosen"):
            base.execute(f"DELETE FROM {name} WHERE trip_id IN (SELECT trip_id FROM f_frequencies)")
    # 4. trips one stays seated between
    following = defaultdict(list)
    kinds_of = dict(base.execute("""SELECT trip_id, kinds FROM f_chosen WHERE trip_id IN
        (SELECT from_trip_id FROM f_transfers WHERE transfer_type = '4' UNION SELECT to_trip_id FROM f_transfers WHERE transfer_type = '4')""").fetchall())
    # some files name the days on which one stays seated (service_id): the same trip may go on as another one on other days
    for first, second, valid in base.execute("""SELECT from_trip_id, to_trip_id, bit_or(CASE WHEN x.service_id IS NULL THEN 15 ELSE coalesce(s.kinds, 0) END) FROM f_transfers x
            JOIN f_chosen c ON c.trip_id = from_trip_id JOIN f_follows w ON w.trip_id = c.trip_id
            LEFT JOIN f_services s ON s.service_id = x.service_id AND s.trains = w.trains WHERE transfer_type = '4' GROUP BY 1, 2 ORDER BY 1, 2""").fetchall():
        if first in kinds_of and second in kinds_of and first != second and kinds_of[first] & kinds_of[second] & valid:
            following[first].append((second, valid))
    joined = 0
    if following:
        ends = {trip: (first, last, start, end) for trip, first, last, start, end in base.execute(f"""SELECT trip_id, arg_min(coalesce(parent_station, stop_id), place), arg_max(coalesce(parent_station, stop_id), place),
            min(departure), max(arrival) FROM f_events JOIN f_stops USING(stop_id) WHERE trip_id IN (SELECT unnest(?)) GROUP BY trip_id""", [list(kinds_of)]).fetchall()}
        for first in list(following):                # only where the second starts at the station, and not before, the first ends
            following[first] = [(second, valid) for second, valid in following[first] if first in ends and second in ends and ends[first][1] == ends[second][0] and 0 <= ends[second][2] - ends[first][3] <= 7200]
        used, chains = Counter(), []

        def walk(chain, kinds):
            onward = [(second, kinds & kinds_of[second] & valid) for second, valid in following.get(chain[-1], []) if kinds & kinds_of[second] & valid and second not in chain]
            covered = 0
            for second, both in onward:
                walk(chain + [second], both)
                covered |= both
            rest = kinds & ~covered
            if rest and len(chain) > 1:
                chains.append((chain, rest))
            for trip in chain:
                if rest and len(chain) > 1:
                    used[trip] |= rest

        arriving = defaultdict(int)                  # the kinds of day on which another trip goes on as this one
        for trip, seconds in following.items():
            for second, valid in seconds:
                arriving[second] |= kinds_of[trip] & kinds_of[second] & valid
        for trip in sorted(following):
            if kinds_of[trip] & ~arriving[trip]:
                walk([trip], kinds_of[trip] & ~arriving[trip])
        rows, new_trips = [], []
        for number_of, (chain, kinds) in enumerate(chains):
            name = f"{chain[0]}+{number_of}"
            new_trips.append((name, chain[0], chain[-1], kinds))
            rows += [(name, part, trip) for part, trip in enumerate(chain)]
        joined = len(new_trips)
        with open(f"{work}/chains.csv", "w", newline="", encoding="utf-8") as handle:
            csv.writer(handle).writerows([("name", "part", "trip"), *rows])
        with open(f"{work}/new.csv", "w", newline="", encoding="utf-8") as handle:
            csv.writer(handle).writerows([("name", "first", "last", "kinds"), *new_trips])
        base.execute(f"CREATE OR REPLACE TEMP TABLE c AS SELECT * FROM read_csv('{work}/chains.csv', header=true, types={{'part': 'INTEGER', 'name': 'VARCHAR', 'trip': 'VARCHAR'}})")
        base.execute(f"CREATE OR REPLACE TEMP TABLE n AS SELECT * FROM read_csv('{work}/new.csv', header=true, types={{'kinds': 'INTEGER', 'name': 'VARCHAR', 'first': 'VARCHAR', 'last': 'VARCHAR'}})")
        # the last stop of one part and the first of the next are one stop: arriving with the first, leaving with the second
        base.execute("""CREATE OR REPLACE TEMP TABLE parts AS SELECT c.name, c.part, e.*, max(place) OVER (PARTITION BY c.name, c.part) AS last_place, max(c.part) OVER (PARTITION BY c.name) AS last_part,
            lead(departure) OVER chain AS next_departure, lead(pickup) OVER chain AS next_pickup FROM c JOIN f_events e ON e.trip_id = c.trip WINDOW chain AS (PARTITION BY c.name ORDER BY c.part, e.place)""")
        base.execute("""INSERT INTO f_events SELECT name, row_number() OVER (PARTITION BY name ORDER BY part, place) - 1, stop_id, arrival,
            CASE WHEN place = last_place AND part < last_part THEN next_departure ELSE departure END, CASE WHEN place = last_place AND part < last_part THEN next_pickup ELSE pickup END, dropoff
            FROM parts WHERE NOT (part > 0 AND place = 0)""")
        base.execute("INSERT INTO f_chosen SELECT n.name, t.route_id, n.kinds, l.headsign, t.number FROM n JOIN f_chosen t ON t.trip_id = n.first JOIN f_chosen l ON l.trip_id = n.last")
        with open(f"{work}/used.csv", "w", newline="", encoding="utf-8") as handle:
            csv.writer(handle).writerows([("trip", "rest"), *((trip, kinds_of[trip] & ~kinds) for trip, kinds in used.items())])
        base.execute(f"UPDATE f_chosen SET kinds = u.rest FROM read_csv('{work}/used.csv', header=true, types={{'trip': 'VARCHAR', 'rest': 'INTEGER'}}) u WHERE u.trip = f_chosen.trip_id")
        base.execute("DELETE FROM f_events WHERE trip_id IN (SELECT trip_id FROM f_chosen WHERE kinds = 0)")
        base.execute("DELETE FROM f_chosen WHERE kinds = 0")
    prefix = f"'{key}:' || "     # commas in ids go: the scripts that read the merged file take them for the end of the field
    base.execute(f"INSERT INTO events SELECT {number}, {prefix}replace(trip_id, ',', ';'), place, {prefix}replace(stop_id, ',', ';'), arrival, departure, pickup, dropoff FROM f_events")
    base.execute(f"INSERT INTO trips SELECT {number}, {prefix}replace(trip_id, ',', ';'), {prefix}route_id, kinds, headsign, number FROM f_chosen")
    base.execute(f"INSERT INTO routes SELECT {prefix}route_id, {prefix}any_value(agency_id), any_value(route_short_name), any_value(route_long_name), any_value(basic), any_value(original) FROM f_kept GROUP BY route_id")
    base.execute(f"INSERT INTO agencies SELECT {prefix}coalesce(agency_id, 'only'), agency_name, agency_url, agency_timezone FROM f_agency")
    base.execute(f"""INSERT INTO stops SELECT {prefix}replace(s.stop_id, ',', ';'), {prefix}replace(coalesce(p.stop_id, s.stop_id), ',', ';'), coalesce(p.stop_name, s.stop_name, ''), coalesce(p.stop_lat, s.stop_lat)::DOUBLE, coalesce(p.stop_lon, s.stop_lon)::DOUBLE,
        coalesce(s.stop_name, p.stop_name, ''), coalesce(s.stop_lat, p.stop_lat)::DOUBLE, coalesce(s.stop_lon, p.stop_lon)::DOUBLE, s.platform_code
        FROM f_stops s LEFT JOIN f_stops p ON p.stop_id = s.parent_station WHERE coalesce(p.stop_lat, s.stop_lat) IS NOT NULL""")
    # "0 seconds" for all lines is a note on two platforms, not how long a change at the station takes: left out, or changes there would count as instant
    general = "coalesce(from_route_id, to_route_id, from_trip_id, to_trip_id) IS NULL"
    base.execute(f"""INSERT INTO changes SELECT {prefix}replace(from_stop_id, ',', ';'), {prefix}replace(to_stop_id, ',', ';'), {prefix}from_route_id, {prefix}to_route_id, {prefix}replace(from_trip_id, ',', ';'), {prefix}replace(to_trip_id, ',', ';'), transfer_type, min_transfer_time
        FROM f_transfers WHERE from_stop_id IS NOT NULL AND to_stop_id IS NOT NULL AND coalesce(transfer_type, '0') NOT IN ('4', '5')
        AND NOT ({general} AND min_transfer_time::INTEGER = 0)""")
    zero = one(f"SELECT count(*) FROM f_transfers WHERE coalesce(transfer_type, '0') NOT IN ('4', '5') AND {general} AND min_transfer_time::INTEGER = 0")
    per_kind = {kind: one(f"SELECT count(*) FROM f_chosen WHERE kinds & {1 << bit} > 0") for bit, kind in enumerate(KINDS)}
    report.append({"id": key, "dates": dates, "trips": per_kind, "trips_left_out_by_kind_or_operator": before - one("SELECT count(DISTINCT trip_id) FROM f_running JOIN (SELECT DISTINCT route_id FROM f_kept) USING(route_id)") if source.get("keep_agencies") or source.get("leave_out_agencies") or source.get("leave_out_route_types") else 0,
                   "times_filled_in": untimed, "trips_by_headway": repeated, "through_trips_joined": joined, "change_times_of_zero_left_out": zero})
    print(key, per_kind, f"| times filled in {untimed:,} | by headway {repeated:,} | joined through trips {joined:,}", flush=True)
    for name in os.listdir(unpacked):
        os.remove(f"{unpacked}/{name}")
    os.rmdir(unpacked)

nowhere = "stop NOT IN (SELECT stop FROM stops) OR stop IN (SELECT stop FROM stops WHERE abs(latitude) < 1 AND abs(longitude) < 1)"
lost = one(f"SELECT count(*) FROM events WHERE {nowhere}")
base.execute(f"DELETE FROM events WHERE {nowhere}")

# 5. stations of one name near each other
trains = {row[0] for row in base.execute("SELECT DISTINCT s.station FROM events e JOIN trips t USING(trip) JOIN routes r USING(route) JOIN stops s USING(stop) WHERE route_type = 2").fetchall()}
used = base.execute("SELECT station, any_value(name), any_value(latitude), any_value(longitude), count(*) FROM stops JOIN events USING(stop) GROUP BY station ORDER BY station").fetchall()


def plain(name):
    letters = unicodedata.normalize("NFKD", name.replace("ł", "l").replace("Ł", "L")).encode("ascii", "ignore").decode().lower()
    return " ".join("".join(letter if letter.isalnum() else " " for letter in letters).split())


names = defaultdict(list)
for place, row in enumerate(used):
    names[plain(row[1])].append(place)
parent = list(range(len(used)))


def root(place):
    while parent[place] != place:
        parent[place] = place = parent[parent[place]]
    return place


limit, train_limit = settings["same_name_metres"], settings["same_name_train_metres"]
for name, members in names.items():
    if not name:
        continue
    members.sort(key=lambda place: used[place][2])
    for index, first in enumerate(members):
        for second in members[index + 1:]:
            north = (used[second][2] - used[first][2]) * 111195
            if north > max(limit, train_limit):
                break
            metres = math.hypot(north, (used[second][3] - used[first][3]) * 111195 * math.cos(math.radians(used[first][2])))
            if metres <= (train_limit if used[first][0] in trains and used[second][0] in trains else limit):
                parent[root(second)] = root(first)
groups = defaultdict(list)
for place in range(len(used)):
    groups[root(place)].append(place)
with open(f"{work}/stations.csv", "w", newline="", encoding="utf-8") as handle:
    writer = csv.writer(handle)
    writer.writerow(["station", "merged", "name", "latitude", "longitude"])
    for members in groups.values():
        chief = max(members, key=lambda place: (used[place][4], used[place][0]))
        latitude, longitude = (sum(used[place][axis] for place in members) / len(members) for axis in (2, 3))
        for place in members:
            writer.writerow([used[place][0], used[chief][0], used[chief][1], latitude, longitude])
base.execute(f"CREATE TABLE merged AS SELECT * FROM read_csv('{work}/stations.csv', header=true, types={{'station': 'VARCHAR', 'merged': 'VARCHAR', 'name': 'VARCHAR', 'latitude': 'DOUBLE', 'longitude': 'DOUBLE'}})")
base.execute("CREATE TABLE stop_of AS SELECT stop, m.merged, m.name, m.latitude, m.longitude, own_name, own_latitude, own_longitude, platform FROM stops JOIN merged m USING(station)")
print(f"stations: {len(used):,} in the files, {len(groups):,} after putting together those of one name; {lost:,} stop events at stops without a place left out", flush=True)

# 6. double trips: kind of day by kind of day, because two copies may run on different days
base.execute("""CREATE TABLE signatures AS SELECT source, trip, kinds, hash(list((merged, arrival, departure) ORDER BY place)) AS whole, hash(list((arrival, departure) ORDER BY place)) AS times, count(*) AS stops,
    arg_min((latitude, longitude), place) AS first_at, arg_max((latitude, longitude), place) AS last_at FROM events JOIN stop_of USING(stop) JOIN trips USING(source, trip) GROUP BY ALL""")
remove = defaultdict(int)
same_total, copy_total = Counter(), Counter()
seen = {}
for source_number, trip, kinds, whole in base.execute("""SELECT source, trip, kinds, whole FROM signatures WHERE whole IN (SELECT whole FROM signatures GROUP BY whole HAVING count(*) > 1) ORDER BY whole, source, trip""").fetchall():
    before = seen.get(whole, 0)
    if kinds & before:
        remove[trip] |= kinds & before
        same_total[settings["sources"][source_number]["id"]] += 1
    seen[whole] = before | kinds
numbers = {source["id"]: number for number, source in enumerate(settings["sources"])}
for source in settings["sources"]:
    for other in source.get("copies", []):
        for trip, kinds, their_kinds in base.execute("""SELECT a.trip, a.kinds, bit_or(b.kinds) FROM signatures a JOIN signatures b ON a.times = b.times AND a.stops = b.stops WHERE a.source = ? AND b.source = ? AND a.stops > 1
                AND greatest(sqrt(((a.first_at[1] - b.first_at[1]) * 111195) ^ 2 + ((a.first_at[2] - b.first_at[2]) * 70000) ^ 2), sqrt(((a.last_at[1] - b.last_at[1]) * 111195) ^ 2 + ((a.last_at[2] - b.last_at[2]) * 70000) ^ 2)) < ?
                GROUP BY a.trip, a.kinds""", [numbers[source["id"]], numbers[other], COPY_METRES]).fetchall():
            if kinds & their_kinds:
                remove[trip] |= kinds & their_kinds
                copy_total[f"{source['id']} = {other}"] += 1
if remove:
    with open(f"{work}/remove.csv", "w", newline="", encoding="utf-8") as handle:
        csv.writer(handle).writerows([("trip", "gone"), *remove.items()])
    base.execute(f"UPDATE trips SET kinds = kinds & ~r.gone FROM read_csv('{work}/remove.csv', header=true, types={{'trip': 'VARCHAR', 'gone': 'INTEGER'}}) r WHERE r.trip = trips.trip")
base.execute("DELETE FROM trips WHERE kinds = 0 OR trip NOT IN (SELECT trip FROM events)")
print(f"double trips left out: {dict(same_total)} the same stations and times; {dict(copy_total)} copies between files")

queries = {
    "agency": "SELECT DISTINCT a.agency AS agency_id, a.name AS agency_name, a.url AS agency_url, coalesce(a.zone, 'Europe/Prague') AS agency_timezone FROM agencies a WHERE agency IN (SELECT agency FROM routes JOIN trips USING(route)) ORDER BY 1",
    "routes": "SELECT route AS route_id, agency AS agency_id, coalesce(short_name, '') AS route_short_name, coalesce(long_name, '') AS route_long_name, route_type, original AS route_type_original FROM routes WHERE route IN (SELECT route FROM trips) ORDER BY 1",
    "trips": "SELECT route AS route_id, 'days' || kinds AS service_id, trip AS trip_id, coalesce(headsign, '') AS trip_headsign, coalesce(number, '') AS trip_short_name FROM trips ORDER BY trip",
    # the stops in use, each with its station, and the stations themselves; a stop without platforms is its own station
    "stops": """WITH used AS (SELECT DISTINCT stop_of.* FROM events JOIN stop_of USING(stop) WHERE trip IN (SELECT trip FROM trips))
        SELECT merged AS stop_id, any_value(name) AS stop_name, any_value(latitude) AS stop_lat, any_value(longitude) AS stop_lon, '' AS parent_station, any_value(platform) FILTER (WHERE stop = merged) AS platform_code,
          CASE WHEN bool_or(stop = merged) THEN 0 ELSE 1 END AS location_type FROM used GROUP BY merged
        UNION ALL SELECT stop, own_name, own_latitude, own_longitude, merged, platform, 0 FROM used WHERE stop <> merged ORDER BY 1""",
    "stop_times": """SELECT trip AS trip_id, printf('%02d:%02d:%02d', arrival // 3600, arrival // 60 % 60, arrival % 60) AS arrival_time, printf('%02d:%02d:%02d', departure // 3600, departure // 60 % 60, departure % 60) AS departure_time,
        stop AS stop_id, place AS stop_sequence, pickup AS pickup_type, dropoff AS drop_off_type FROM events WHERE stop IN (SELECT stop FROM stop_of) AND trip IN (SELECT trip FROM trips) ORDER BY trip, place""",
    "transfers": """WITH used AS (SELECT DISTINCT stop FROM events WHERE trip IN (SELECT trip FROM trips))
        SELECT DISTINCT CASE WHEN stop_from IN (SELECT stop FROM used) THEN stop_from ELSE a.merged END AS from_stop_id, CASE WHEN stop_to IN (SELECT stop FROM used) THEN stop_to ELSE b.merged END AS to_stop_id,
        route_from AS from_route_id, route_to AS to_route_id, trip_from AS from_trip_id, trip_to AS to_trip_id, kind AS transfer_type, seconds AS min_transfer_time
        FROM changes c JOIN stop_of a ON a.stop = stop_from JOIN stop_of b ON b.stop = stop_to WHERE (trip_from IS NULL OR trip_from IN (SELECT trip FROM trips)) AND (trip_to IS NULL OR trip_to IN (SELECT trip FROM trips)) ORDER BY ALL""",
}
partial = output + ".part"
with zipfile.ZipFile(partial, "w", zipfile.ZIP_DEFLATED, compresslevel=1) as archive:
    for name, query in queries.items():
        base.execute(f"COPY ({query}) TO '{work}/{name}.csv' (HEADER, DELIMITER ',')")
        archive.write(f"{work}/{name}.csv", f"{name}.txt")
    archive.writestr("calendar_dates.txt", "service_id,date,exception_type\n" + "".join(
        f"days{kinds},{date},1\n" for kinds in range(1, 16) for bit, kind in enumerate(KINDS) if kinds >> bit & 1 for date in sorted(set(days[kind].split("/")))))
os.replace(partial, output)
totals = {kind: one(f"SELECT count(*) FROM trips WHERE kinds & {1 << bit} > 0") for bit, kind in enumerate(KINDS)}
print("trips in the merged file:", totals)
if len(sys.argv) > 5:
    json.dump({"days": days, "sources": report, "double_trips_left_out": dict(same_total), "copies_between_files": dict(copy_total), "stations_in_the_files": len(used),
               "stations": len(groups), "trips": totals}, open(sys.argv[5], "w", encoding="utf-8"), ensure_ascii=False, indent=1)
base.close()
for name in os.listdir(work):
    os.remove(f"{work}/{name}")
os.rmdir(work)
