"""Corrects bus trips that cover kilometres in no time. Run after remove_copies.py, before write_timetable.py.

  python3 -I countries/british-isles/spread_times.py <feed.duckdb>

Some operators give the stops between two timed points the time of the first one (or of the second): five kilometres in 0 minutes, then ten
minutes to the next corner. For each impossible ride (the limits of checks/wrong_stations_live.py: more than 3 km, and above 150 km/h although
a minute is added), and then for each stretch of several rides that is as fast over 5 km or more in a straight line, this looks for the fewest calls around it whose first and last time allow at most FASTEST in a straight line, and spreads
the calls between the two by distance, to the full minute. The first and the last time stay as published, except
that a bus which waits at the last call may arrive as late as it leaves; no other trip is touched.
Run twice, nothing changes any more. A trip without such calls is left out whole; its stations stay in the file (table repaired_calls, see prep/repair_stops.py).
On-demand areas ("Demand Responsive Area") have no real times and stay as they are.
"""
import math
import sys

import duckdb

FASTEST, AREA = 80, "Demand Responsive Area"
connection = duckdb.connect(sys.argv[1])
connection.execute("SET memory_limit='9GB'; SET threads=4; SET preserve_insertion_order=false")
connection.execute("CREATE TABLE IF NOT EXISTS repaired_calls (trip_id VARCHAR, stop_id VARCHAR)")
IMPOSSIBLE = """SELECT DISTINCT trip_id FROM (
    SELECT trip_id, name, lead(name) OVER w AS next_name, lead(arrival_seconds) OVER w - departure_seconds AS seconds,
        12742 * asin(sqrt(sin(radians(lead(latitude) OVER w - latitude) / 2) ^ 2 + cos(radians(latitude)) * cos(radians(lead(latitude) OVER w)) * sin(radians(lead(longitude) OVER w - longitude) / 2) ^ 2)) AS kilometres
    FROM placed WINDOW w AS (PARTITION BY trip_id ORDER BY stop_sequence))
  WHERE kilometres > 3 AND kilometres / (seconds + 60) * 3600 > 150 AND NOT (name = $area AND next_name = $area)"""
# trips that may have such a stretch: 5 km of rides and more within CLOSE seconds (at 150 km/h less the minute, 7.5 km); repair() looks exactly
CLOSE = 120
STRETCH = f"""SELECT DISTINCT trip_id FROM (SELECT trip_id, sum(way) OVER (PARTITION BY trip_id ORDER BY arrival_seconds RANGE BETWEEN {CLOSE} PRECEDING AND CURRENT ROW) AS near FROM (
    SELECT trip_id, arrival_seconds, 12742 * asin(sqrt(sin(radians(latitude - lag(latitude) OVER w) / 2) ^ 2 + cos(radians(latitude)) * cos(radians(lag(latitude) OVER w)) * sin(radians(longitude - lag(longitude) OVER w) / 2) ^ 2)) AS way
    FROM placed WINDOW w AS (PARTITION BY trip_id ORDER BY stop_sequence))) WHERE near >= 5"""
connection.execute("""CREATE TEMP VIEW placed AS SELECT t.trip_id, t.stop_sequence, t.stop_id, t.arrival_seconds, t.departure_seconds, s.stop_name AS name,
    coalesce(p.stop_lat, s.stop_lat)::DOUBLE AS latitude, coalesce(p.stop_lon, s.stop_lon)::DOUBLE AS longitude
    FROM stop_times t JOIN stops s USING (stop_id) LEFT JOIN stops p ON p.stop_id = s.parent_station JOIN trips USING (trip_id) JOIN routes r USING (route_id) WHERE r.route_type::INTEGER NOT IN (1, 2, 4)""")


def kilometres(one, other):
    part = math.sin(math.radians(other[0] - one[0]) / 2) ** 2 + math.cos(math.radians(one[0])) * math.cos(math.radians(other[0])) * math.sin(math.radians(other[1] - one[1]) / 2) ** 2
    return 12742 * math.asin(math.sqrt(part))


def too_fast(way, seconds, least):
    return way > least and way / (seconds + 60) * 3600 > 150


def spread(calls, ways, start, end):
    """Spreads the times between the nearest calls around start and end that fit; False if there are none."""
    best = None
    for until in (2, 3):                                # only if no arrival fits: a bus that waits there may arrive as late as it leaves
        for first in range(start, -1, -1):
            if first < start and calls[first + 1][2] != calls[first + 1][3]:
                break                                   # it waits there: that time is meant
            for last in range(end, len(calls)):
                if (last > end and calls[last - 1][2] != calls[last - 1][3]) or (best and last - first >= best[1] - best[0]):
                    break
                seconds = calls[last][until] - calls[first][3]
                if seconds > 0 and sum(ways[first:last]) / seconds * 3600 <= FASTEST:
                    best = (first, last)
                    break
        if best:
            break
    if not best:
        return False
    first, last = best
    calls[last][2] = calls[last][until]
    begin, seconds, whole, done = calls[first][3], calls[last][2] - calls[first][3], sum(ways[first:last]), 0
    for call in range(first + 1, last):
        done += ways[call - 1]
        calls[call][2] = calls[call][3] = begin + 60 * round(seconds * done / whole / 60)
    return True


def stretch_of(calls):
    """The first stretch of several rides, 5 km or more in a straight line, that is too fast; the shortest one from its start."""
    for start in range(len(calls) - 2):
        for end in range(start + 2, len(calls)):
            seconds = calls[end][2] - calls[start][3]
            if seconds > 3600:
                break
            if too_fast(kilometres(calls[start][4:6], calls[end][4:6]), seconds, 5) and not all(call[6] == AREA for call in calls[start:end + 1]):
                return start, end


def repair(calls):
    """calls: [stop_sequence, stop_id, arrival, departure, latitude, longitude, name]. Changes the times; False if no two times fit."""
    ways = [kilometres(one[4:6], other[4:6]) for one, other in zip(calls, calls[1:])]
    for at, way in enumerate(ways):
        if too_fast(way, calls[at + 1][2] - calls[at][3], 3) and not calls[at][6] == calls[at + 1][6] == AREA and not spread(calls, ways, at, at + 1):
            return False
    for _ in range(len(calls)):
        stretch = stretch_of(calls)
        if not stretch:
            return True
        if not spread(calls, ways, *stretch):
            return False
    return False


trips = {}
for trip, *call in connection.execute(f"SELECT trip_id, stop_sequence, stop_id, arrival_seconds, departure_seconds, latitude, longitude, name FROM placed WHERE trip_id IN ({IMPOSSIBLE} UNION {STRETCH}) ORDER BY trip_id, stop_sequence", {"area": AREA}).fetchall():
    trips.setdefault(trip, []).append(call)
moved, gone, shifts = [], [], []
for trip, calls in trips.items():
    before = [call[2:4] for call in calls]
    if not repair(calls):
        gone += [(trip, call[1]) for call in calls]
        continue
    assert all(one[3] <= other[2] for one, other in zip(calls, calls[1:])), trip
    changed = [(trip, call[0], call[2], call[3]) for call, old in zip(calls, before) if call[2:4] != old]
    shifts += [abs(call[2] - old[0]) for call, old in zip(calls, before) if call[2:4] != old]
    moved += changed
connection.execute("CREATE TEMP TABLE moved (trip_id VARCHAR, stop_sequence INTEGER, arrival INTEGER, departure INTEGER)")
if moved:
    connection.executemany("INSERT INTO moved VALUES (?, ?, ?, ?)", moved)
    connection.execute("UPDATE stop_times SET arrival_seconds = m.arrival, departure_seconds = m.departure FROM moved m WHERE m.trip_id = stop_times.trip_id AND m.stop_sequence = stop_times.stop_sequence")
if gone:
    connection.executemany("INSERT INTO repaired_calls VALUES (?, ?)", gone)
    connection.execute("DELETE FROM stop_times WHERE trip_id IN (SELECT trip_id FROM repaired_calls)")
lost = sorted({trip for trip, _ in gone})
left = connection.execute(f"SELECT count(*) FROM ({IMPOSSIBLE})", {"area": AREA}).fetchone()[0]
print(f"{len(trips)} trips looked at: {len(moved)} calls on {len({trip for trip, *_ in moved})} trips spread, by {sum(shifts) / max(1, len(shifts)) / 60:.1f} minutes on average and at most {max(shifts, default=0) // 60}; {len(lost)} trips left out {lost}; {left} trips still have one")
