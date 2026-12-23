"""Repair stops that the timetable file puts in the wrong place or at an impossible time. Run after load_feed.py, before prepare_country.py.

Usage: python3 -I prep/repair_stops.py <database_file> <repairs.json> [<more repairs.json>] ...      (a file that does not exist is skipped)

A repairs file is {"repairs": [...]}. checks/wrong_stations_live.py finds the cases. Each repair names stops by name, not by number, as
numbers change between timetables, and gives a "why". Without "beside", every stop of that name counts; with it, only the calls right
before or after a stop called "beside" and at most "within_seconds" from it. Then one of:
  "position": [latitude, longitude]     the right place is known: every stop of that name moves there (without "beside").
                                        With "stands_at": [latitude, longitude] only those within 1 km of that wrong place: other towns
                                        have a stop of the same name
  "arrival_plus": seconds               the arrival is wrong: moved, on trips coming from "beside"
  "later_plus": seconds                 this call and all later ones of the trip are too early, on trips coming from "beside": moved. The
                                        seconds come from other trips of the same file over the same way, never from a guess
  "calls": {name: seconds, ...}         single calls are too early or too late, on trips coming from "beside": each named call of the trip moves,
                                        of "stop" itself only the one found. For minutes that are missing on one ride and too many
                                        on the next: the calls around stay. A trip without room for it stays as it is, and is counted
  "spread_to": name                     on trips coming from "beside": the minutes between "beside" and the next call at this stop are shared
                                        out by distance over the calls between. The two ends keep their times
  "leave_out": "this call" or [name, ...]   no right place or time is known: those trips no longer make this call, or no longer call at
                                        these stops, so nobody can get on or off there; the vehicle still runs through. Without "beside"
                                        only "this call": no trip calls at the stop any more
The repairs are done in the order of the file, each on what the ones before have left.
Station numbers stay as they were without the repairs, so that finished links still fit: build_stations.py keeps a station that has lost its
last call (it is in the file, nothing stops there) and puts a moved one in its old place in the order. For that the tables repaired_calls
(calls left out) and repaired_positions (positions before) are left in the database.
"spread": [{"line", "operator", "why"}] beside "repairs" is for lines with a time only every few stops: spread_times.py.
A repair that finds nothing is said aloud: the publisher may have corrected it, then it can go.
"""
import json
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import duckdb

from spread_times import share_out, spread_line

connection = duckdb.connect(sys.argv[1])
connection.execute(f"PRAGMA memory_limit='{os.environ.get('PREP_MEMORY', '4GB')}'")
connection.execute("CREATE OR REPLACE TABLE repaired_calls (trip_id VARCHAR, stop_id VARCHAR)")
connection.execute("CREATE OR REPLACE TABLE repaired_positions (stop_id VARCHAR, latitude DOUBLE, longitude DOUBLE)")
repairs = [repair for path in sys.argv[2:] if os.path.exists(path) for repair in json.load(open(path, encoding="utf-8"))["repairs"]]
for repair in repairs:
    name, beside = repair["stop"], repair.get("beside")
    if "position" in repair:
        assert not beside, "a position holds for every stop of the name"
        latitude, longitude = repair["position"]
        wrong = repair.get("stands_at")
        only = f" AND abs(stop_lat::DOUBLE - {float(wrong[0])}) < 0.009 AND abs(stop_lon::DOUBLE - {float(wrong[1])}) < 0.014" if wrong else ""
        connection.execute(f"""INSERT INTO repaired_positions SELECT stop_id, stop_lat::DOUBLE, stop_lon::DOUBLE FROM stops
            WHERE stop_name = ? AND stop_id NOT IN (SELECT stop_id FROM repaired_positions){only}""", [name])
        count = len(connection.execute(f"UPDATE stops SET stop_lat = ?, stop_lon = ? WHERE stop_name = ?{only} RETURNING stop_id", [str(latitude), str(longitude), name]).fetchall())
        print(f"  {name}: {count} stops moved")
        if not count:
            print(f"  NOTHING FOUND for {name}: is the repair still needed?")
        continue
    assert beside or repair.get("leave_out") == "this call", f"{name}: beside which stop?"
    connection.execute("""CREATE OR REPLACE TEMP TABLE found AS
        WITH having_it AS (SELECT DISTINCT trip_id FROM stop_times JOIN stops USING(stop_id) WHERE stop_name = $name),
        calls AS (SELECT t.trip_id, t.stop_sequence, s.stop_name AS name,
            lag(s.stop_name) OVER w AS name_before, lead(s.stop_name) OVER w AS name_after,
            t.arrival_seconds - lag(t.departure_seconds) OVER w AS seconds_before, lead(t.arrival_seconds) OVER w - t.departure_seconds AS seconds_after
            FROM stop_times t JOIN having_it USING(trip_id) JOIN stops s USING(stop_id) WINDOW w AS (PARTITION BY t.trip_id ORDER BY t.stop_sequence))
        SELECT trip_id, stop_sequence, coalesce(name_before = $beside AND seconds_before <= $limit, false) AS comes_from FROM calls
        WHERE name = $name AND ($beside IS NULL OR comes_from OR coalesce(name_after = $beside AND seconds_after <= $limit, false))""",
        {"name": name, "beside": beside, "limit": repair.get("within_seconds", 0)})
    if "arrival_plus" in repair:
        connection.execute("DELETE FROM found WHERE NOT comes_from")
        changed = connection.execute("""UPDATE stop_times SET arrival_seconds = arrival_seconds + ? FROM found f
            WHERE stop_times.trip_id = f.trip_id AND stop_times.stop_sequence = f.stop_sequence RETURNING arrival_seconds, departure_seconds""", [repair["arrival_plus"]]).fetchall()
        assert all(arrival <= departure for arrival, departure in changed), f"{name}: would arrive after it leaves"
        done = f"{len(changed)} arrivals moved by {repair['arrival_plus'] // 60} minutes"
    elif "later_plus" in repair:
        connection.execute("DELETE FROM found WHERE NOT comes_from")
        changed = connection.execute("""UPDATE stop_times SET arrival_seconds = arrival_seconds + $plus, departure_seconds = departure_seconds + $plus
            FROM (SELECT trip_id, min(stop_sequence) AS first FROM found GROUP BY 1) f
            WHERE stop_times.trip_id = f.trip_id AND stop_times.stop_sequence >= f.first RETURNING stop_times.trip_id""", {"plus": repair["later_plus"]}).fetchall()
        done = f"{len(changed)} calls moved by {repair['later_plus'] // 60} minutes on {len(set(changed))} trips"
    elif "calls" in repair:
        connection.execute("DELETE FROM found WHERE NOT comes_from")
        connection.execute("CREATE OR REPLACE TEMP TABLE move (name VARCHAR, seconds INTEGER)")
        connection.executemany("INSERT INTO move VALUES (?, ?)", list(repair["calls"].items()))
        connection.execute("""CREATE OR REPLACE TEMP TABLE moved AS
            SELECT t.trip_id, t.stop_sequence, t.arrival_seconds + coalesce(m.seconds, 0) AS arrives, t.departure_seconds + coalesce(m.seconds, 0) AS leaves, m.seconds IS NOT NULL AS moves
            FROM stop_times t JOIN stops s USING(stop_id) LEFT JOIN move m ON m.name = s.stop_name AND (s.stop_name <> $name OR (t.trip_id, t.stop_sequence) IN (SELECT trip_id, stop_sequence FROM found))
            WHERE t.trip_id IN (SELECT trip_id FROM found)""", {"name": name})
        tight = connection.execute("""DELETE FROM moved WHERE trip_id IN (SELECT trip_id FROM (SELECT trip_id, arrives < lag(leaves) OVER (PARTITION BY trip_id ORDER BY stop_sequence) AS back FROM moved) WHERE back)
            RETURNING trip_id""").fetchall()
        changed = connection.execute("""UPDATE stop_times SET arrival_seconds = m.arrives, departure_seconds = m.leaves FROM moved m
            WHERE m.moves AND stop_times.trip_id = m.trip_id AND stop_times.stop_sequence = m.stop_sequence RETURNING stop_times.trip_id""").fetchall()
        done = f"{len(changed)} calls moved on {len(set(changed))} trips" + (f"; {len(set(tight))} trips have no room for it and stay" if tight else "")
    elif "spread_to" in repair:
        trips, changed = {}, []
        for trip, *call in connection.execute("""SELECT t.trip_id, t.stop_sequence, t.arrival_seconds, t.departure_seconds, s.stop_lat::DOUBLE, s.stop_lon::DOUBLE, s.stop_name,
                (t.trip_id, t.stop_sequence) IN (SELECT trip_id, stop_sequence FROM found WHERE comes_from) FROM stop_times t JOIN stops s USING(stop_id)
                WHERE t.trip_id IN (SELECT trip_id FROM found WHERE comes_from) ORDER BY 1, 2""").fetchall():
            trips.setdefault(trip, []).append(call)
        for trip, calls in trips.items():
            for index in [index for index, call in enumerate(calls) if call[6]]:
                last = next(later for later in range(index + 1, len(calls)) if calls[later][5] == repair["spread_to"])
                assert all(call[1] == call[2] for call in calls[index:last]), f"{name}: a wait inside the stretch"
                stretch, start = calls[index - 1:last + 1], calls[index - 1][2]
                kilometres = [math.hypot((b[3] - a[3]) * 111.195, (b[4] - a[4]) * 111.195 * math.cos(math.radians(a[3]))) for a, b in zip(stretch, stretch[1:])]
                changed += [(start + seconds, start + seconds, trip, call[0]) for call, seconds in zip(calls[index:last], share_out(calls[last][1] - start, kilometres))]
        if changed:
            connection.executemany("UPDATE stop_times SET arrival_seconds = ?, departure_seconds = ? WHERE trip_id = ? AND stop_sequence = ?", changed)
        done = f"{len(changed)} calls spread on {len(trips)} trips"
    else:
        if repair["leave_out"] == "this call":
            changed = connection.execute("DELETE FROM stop_times WHERE (trip_id, stop_sequence) IN (SELECT trip_id, stop_sequence FROM found) RETURNING trip_id, stop_id").fetchall()
        else:
            changed = connection.execute("""DELETE FROM stop_times WHERE trip_id IN (SELECT trip_id FROM found)
                AND stop_id IN (SELECT stop_id FROM stops WHERE list_contains(?, stop_name)) RETURNING trip_id, stop_id""", [repair["leave_out"]]).fetchall()
        if changed:
            connection.execute("INSERT INTO repaired_calls SELECT unnest(?), unnest(?)", [list(column) for column in zip(*changed)])
        done = f"{len(changed)} calls left out on {len({trip for trip, _ in changed})} trips"
        short = connection.execute("SELECT count(*) FROM (SELECT trip_id FROM stop_times WHERE trip_id IN (SELECT trip_id FROM found) GROUP BY 1 HAVING count(*) < 2)").fetchone()[0]
        assert not short, f"{name}: {short} trips would have a single stop left"
    print(f"  {name}{f' beside {beside}' if beside else ''}: {done}")
    if not changed:
        print(f"  NOTHING FOUND for {name}: is the repair still needed?")
for entry in [entry for path in sys.argv[2:] if os.path.exists(path) for entry in json.load(open(path, encoding="utf-8")).get("spread", [])]:
    rows = connection.execute("""SELECT t.trip_id, t.stop_sequence, t.arrival_seconds, t.departure_seconds, s.stop_lat::DOUBLE, s.stop_lon::DOUBLE FROM stop_times t JOIN stops s USING(stop_id)
        WHERE t.trip_id IN (SELECT trip_id FROM trips JOIN routes USING(route_id) JOIN agency USING(agency_id) WHERE route_short_name = ? AND agency_name = ?) ORDER BY 1, 2""", [entry["line"], entry["operator"]]).fetchall()
    trips, changed = {}, []
    for row in rows:
        trips.setdefault(row[0], []).append(row)
    for calls in trips.values():
        arrives, leaves = [row[2] for row in calls], [row[3] for row in calls]
        kilometres = [math.hypot((b[4] - a[4]) * 111.195, (b[5] - a[5]) * 111.195 * math.cos(math.radians(a[4]))) for a, b in zip(calls, calls[1:])]
        times = spread_line(entry, arrives, leaves, kilometres)
        if times:
            changed.append([(arrive, leave, row[0], row[1]) for row, arrive, leave in zip(calls, *times)])
    if changed:
        connection.executemany("UPDATE stop_times SET arrival_seconds = ?, departure_seconds = ? WHERE trip_id = ? AND stop_sequence = ?", [row for trip in changed for row in trip])
        print(f"  line {entry['line']} of {entry['operator']}: {len(changed)} trips spread")
    else:
        print(f"  NOTHING FOUND for line {entry['line']} of {entry['operator']}: is it still needed?")
