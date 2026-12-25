"""Turns the loaded files into one timetable in the form the scripts in prep/ expect (the tables of prep/load_feed.py).

  python3 -I countries/british-isles/merge.py <parts.duckdb> <feed.duckdb> <version> days=<weekday>,<friday>,<saturday>,<sunday> [without=<name>] [rail=<rail.zip> transfers=<output.zip>]

  - without=<name> leaves one file out (the British rail file is not cleared for publishing).
  - Trains that are divided or put together: the rail file keeps the part as a trip of its own and says "stay seated". Here the
    part becomes one trip with the piece of the other train before or behind it, so that no change is needed.
  - The Docklands Light Railway counts as underground, not as train.
  - transfers=<output.zip>: the rail file's change times at one station and on foot between stations, for prep/build_change_times.py.
  - Kinds of vehicle are reduced to the basic numbers 0 to 7; route_type_original keeps the published one.
Trip ids are our own short numbers; the table trip_source has the original ones.
"""
import csv
import io
import os
import sys
import zipfile
from collections import defaultdict

import duckdb

parts, output, version = sys.argv[1:4]
options = dict(argument.split("=", 1) for argument in sys.argv[4:])
if os.path.exists(output):
    os.remove(output)
connection = duckdb.connect(output)
connection.execute("SET memory_limit='8GB'; SET threads=4; SET preserve_insertion_order=false")
connection.execute(f"SET temp_directory='{os.path.dirname(output)}/tmp'")
connection.execute(f"ATTACH '{parts}' AS parts (READ_ONLY)")
basic = """CASE WHEN route_type < 100 THEN route_type WHEN route_type < 200 THEN 2 WHEN route_type < 400 OR route_type BETWEEN 700 AND 899 THEN 3
           WHEN route_type < 700 THEN 1 WHEN route_type < 1000 THEN 0 WHEN route_type < 1100 OR route_type = 1200 THEN 4 WHEN route_type = 1300 THEN 6 WHEN route_type = 1400 THEN 7 END"""
kept = f"WHERE file <> '{options.get('without', '')}'"
connection.execute(f"""
CREATE TABLE trip_source AS SELECT t, trip_id AS source_id, file, route_id, headsign, bits,
  CASE WHEN route_id IN (SELECT route_id FROM parts.routes WHERE route_type = 2) THEN short_name END AS short_name FROM parts.trips {kept};
CREATE TABLE agency AS SELECT DISTINCT agency_id, trim(agency_name) AS agency_name FROM parts.agency;
CREATE TABLE routes AS SELECT route_id, any_value(agency_id) AS agency_id, any_value(line) AS route_short_name, any_value(long_name) AS route_long_name,
  any_value(CASE WHEN route_type = 2 AND agency_id IN (SELECT agency_id FROM parts.agency WHERE agency_name ILIKE '%docklands%') THEN 1 ELSE {basic} END)::VARCHAR AS route_type,
  any_value(CASE WHEN route_type = 2 AND agency_id IN (SELECT agency_id FROM parts.agency WHERE agency_name ILIKE '%docklands%') THEN 400 ELSE route_type END)::VARCHAR AS route_type_original
  FROM parts.routes WHERE route_id IN (SELECT route_id FROM trip_source) GROUP BY route_id;
CREATE TABLE stop_times AS SELECT t::VARCHAR AS trip_id, stop_id, s AS stop_sequence, a AS arrival_seconds, d AS departure_seconds, cb AS can_board, ca AS can_alight
  FROM parts.stop_times WHERE t IN (SELECT t FROM trip_source);
CREATE TABLE stops AS SELECT stop_id, stop_name, latitude::VARCHAR AS stop_lat, longitude::VARCHAR AS stop_lon, parent_station, platform_code FROM parts.stops;
CREATE TABLE feed_info AS SELECT '{version}' AS feed_version, '' AS feed_publisher_name""")
lost = connection.execute("SELECT count(*) FROM stop_times WHERE stop_id NOT IN (SELECT stop_id FROM stops WHERE abs(stop_lat::DOUBLE) > 1)").fetchone()[0]
connection.execute("DELETE FROM stop_times WHERE stop_id NOT IN (SELECT stop_id FROM stops WHERE abs(stop_lat::DOUBLE) > 1)")
connection.execute("UPDATE stops SET parent_station = NULL WHERE parent_station NOT IN (SELECT stop_id FROM stops)")
print(f"stop events at places without a position, left out: {lost:,}")

if "rail" in options and options.get("without") != "rail":
    with zipfile.ZipFile(options["rail"]) as archive:
        rows = list(csv.DictReader(io.TextIOWrapper(archive.open("transfers.txt"), "utf-8-sig")))
    number = {source: (t, bits) for t, source, bits in connection.execute("SELECT t, source_id, bits FROM trip_source WHERE file='rail'").fetchall()}
    pairs = [(row["from_trip_id"], row["to_trip_id"], row["from_stop_id"], row["to_stop_id"]) for row in rows if row["transfer_type"] == "4"]
    pairs = [pair for pair in pairs if pair[0] in number and pair[1] in number and number[pair[0]][1] & number[pair[1]][1]]
    involved = sorted({str(number[trip][0]) for pair in pairs for trip in pair[:2]})
    events = defaultdict(list)
    for trip, *event in connection.execute("SELECT trip_id, stop_id, arrival_seconds, departure_seconds, can_board, can_alight FROM stop_times WHERE trip_id IN (SELECT unnest(?)) ORDER BY trip_id, stop_sequence", [involved]).fetchall():
        events[int(trip)].append(tuple(event))
    original = {trip: list(rows) for trip, rows in events.items()}
    station = dict(connection.execute("SELECT stop_id, coalesce(parent_station, stop_id) FROM stops").fetchall())
    next_number, new_trips, new_events, taken, skipped, joined = connection.execute("SELECT max(t) + 1 FROM parts.trips").fetchone()[0], [], [], defaultdict(int), 0, 0
    versions = defaultdict(list)            # part -> [(bits, events)] : what it has become so far
    for source_from, source_to, stop_from, stop_to in pairs:
        (first, first_bits), (second, second_bits) = number[source_from], number[source_to]
        common = first_bits & second_bits
        before, after = original[first], original[second]
        cut_before = [i for i, event in enumerate(before) if station[event[0]] == station[stop_from]]
        cut_after = [i for i, event in enumerate(after) if station[event[0]] == station[stop_to]]
        if not cut_before or not cut_after:
            skipped += 1
            continue
        i, j = cut_before[-1], cut_after[0]
        part = second if j == 0 and i < len(before) - 1 else first if i == len(before) - 1 and j > 0 else None
        if part is None or after[j][2] < before[i][1] or after[j][2] - before[i][1] > 7200:
            skipped += 1                    # end to end, on different service days, or not in order
            continue
        rest = []
        for bits, line in versions[part] or [(number[source_from if part == first else source_to][1], original[part])]:
            here = bits & common
            if here:
                a, b = (line, after) if part == first else (before, line)
                x = max(k for k, event in enumerate(a) if station[event[0]] == station[stop_from])
                y = min(k for k, event in enumerate(b) if station[event[0]] == station[stop_to])
                middle = (b[y][0], a[x][1], b[y][2], b[y][3], a[x][4])
                rest.append((here, a[:x] + [middle] + b[y + 1:]))
            if bits & ~common:
                rest.append((bits & ~common, line))
        versions[part] = rest
        joined += 1
    for part, lines in versions.items():
        if not lines:
            continue
        source_id, route, headsign, short_name = connection.execute("SELECT source_id, route_id, headsign, short_name FROM trip_source WHERE t=?", [part]).fetchone()
        connection.execute("DELETE FROM trip_source WHERE t=?", [part])
        connection.execute("DELETE FROM stop_times WHERE trip_id=?", [str(part)])
        for bits, line in lines:
            new_trips.append((next_number, source_id + "+", "rail", route, headsign, bits, short_name))
            new_events += [(str(next_number), event[0], place, *event[1:]) for place, event in enumerate(line)]
            next_number += 1
    if new_trips:
        connection.executemany("INSERT INTO trip_source VALUES (?,?,?,?,?,?,?)", new_trips)
    columns = list(zip(*new_events))
    for start in range(0, len(new_events), 20000):
        connection.execute("INSERT INTO stop_times SELECT unnest(?::VARCHAR[]), unnest(?::VARCHAR[]), unnest(?::INTEGER[]), unnest(?::INTEGER[]), unnest(?::INTEGER[]), unnest(?::BOOLEAN[]), unnest(?::BOOLEAN[])", [list(column[start:start + 20000]) for column in columns])
    print(f"divided and combined trains: {len(pairs):,} couplings on the four days, {joined:,} joined, {skipped:,} left as they are; {len(new_trips):,} trips written")
    if "transfers" in options:
        fields = ["from_stop_id", "to_stop_id", "transfer_type", "min_transfer_time"]
        text = io.StringIO()
        writer = csv.DictWriter(text, fields, extrasaction="ignore")
        writer.writeheader()
        writer.writerows(row for row in rows if row["transfer_type"] == "2" and (row["from_stop_id"] == row["to_stop_id"] or row["mode"] == "WALK"))
        with zipfile.ZipFile(options["transfers"], "w", zipfile.ZIP_DEFLATED) as archive:
            archive.writestr("transfers.txt", text.getvalue())
# The night trains to and from London are divided and joined at Edinburgh around midnight, without a public call there. By hand, by train number:
# southbound the part goes on as the train from Inverness; northbound the train to Inverness goes on as the part of the next morning.
night, day_after = 0, {1: 2, 2: 4, 8: 2}
sleepers = defaultdict(list)
for trip, headcode, bits in connection.execute("""SELECT t, short_name, bits FROM trip_source JOIN routes USING (route_id) JOIN agency USING (agency_id)
                                                  WHERE agency_name = 'Caledonian Sleeper' AND short_name IN ('1B35', '1B36', '1M34', '1S16', '1A14', '1Y15')""").fetchall():
    calls = connection.execute("SELECT stop_id, arrival_seconds, departure_seconds, can_board, can_alight FROM stop_times WHERE trip_id=? ORDER BY stop_sequence", [str(trip)]).fetchall()
    sleepers[headcode].append((trip, bits, calls))
for bit in (1, 2, 8):
    lines = []
    for part in ("1B35", "1B36"):
        for trip, bits, calls in sleepers[part]:
            for _, main_bits, main in sleepers["1M34"]:
                if bits & bit and main_bits & bit:
                    lines.append((trip, calls + [call for call in main if call[1] > calls[-1][2] + 600]))
                    connection.execute("UPDATE trip_source SET bits = bits & ~? WHERE t=?", [bit, trip])
    for part in ("1A14", "1Y15"):
        portions = [row for row in sleepers[part] if row[1] & day_after[bit]] or sleepers[part]
        for main_trip, main_bits, main in sleepers["1S16"]:
            if main_bits & bit and portions:
                calls = [(stop, arrival + 86400, departure + 86400, board, alight) for stop, arrival, departure, board, alight in portions[0][2]]
                lines.append((portions[0][0], [call for call in main if call[2] < calls[0][1] - 600 and call[3]] + calls))
    for like, calls in lines:
        number = connection.execute("SELECT max(t) + 1 FROM trip_source").fetchone()[0]
        connection.execute("INSERT INTO trip_source SELECT ?, source_id || '+night', file, route_id, headsign, ?, short_name FROM trip_source WHERE t=?", [number, bit, like])
        connection.executemany("INSERT INTO stop_times VALUES (?,?,?,?,?,?,?)", [(str(number), stop, place, *rest) for place, (stop, *rest) in enumerate(calls)])
        night += 1
connection.execute("DELETE FROM stop_times WHERE trip_id IN (SELECT t::VARCHAR FROM trip_source WHERE bits = 0); DELETE FROM trip_source WHERE bits = 0")
print(f"night trains joined at Edinburgh: {night}")
connection.execute("CREATE TABLE trips AS SELECT t::VARCHAR AS trip_id, route_id, 'days' || bits AS service_id, headsign AS trip_headsign, short_name AS trip_short_name FROM trip_source")
dates = dict(zip((1, 2, 4, 8), options["days"].split(",")))
connection.execute("CREATE TABLE active (date VARCHAR, service_id VARCHAR)")
connection.executemany("INSERT INTO active VALUES (?, ?)", [(date, f"days{bits}") for bits in range(1, 16) for bit, date in dates.items() if bits & bit])
unknown = connection.execute("SELECT DISTINCT route_type_original FROM routes WHERE route_type IS NULL OR route_type::INTEGER NOT BETWEEN 0 AND 7").fetchall()
assert not unknown, f"kinds of vehicle to decide about: {unknown}"
print("trips per kind of day:", {date: connection.execute(f"SELECT count(*) FROM trip_source WHERE bits & {bit} > 0").fetchone()[0] for bit, date in dates.items()})
