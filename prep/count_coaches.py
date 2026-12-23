"""Counts the long-distance coaches a country's day for Monday to Thursday lacks (the rule of coach_days.py). Reads only.

  1. python3 -I prep/count_coaches.py <timetable.zip or unpacked folder> <your date for Monday to Thursday, e.g. 20270107> [--monday 20270111] [--least-km 150] [--operators 'Flix|Blabla'] [--list]
  2. Report the line "MISSING". A few trips: add them with add_lines.py or coach_days.py; dozens: ask first.

A coach is a trip that is no train, tram, ship, cable car or plane and has at least --least-km in a straight line between its first and last stop. Two towns (stops within 10 km)
count when a coach can be taken from one to the other on at least three of the seven days from --monday on, one of them Monday to Thursday. Missing are those that
no coach links on your date. For them the trips of the nearest running day are counted (Thursday, Tuesday, Monday, Wednesday), one per time of departure, without tours that run on
your date with other stops (same line and direction, start within three hours). Choose a --monday whose week has no holiday and lies inside the file. If you fill your day from another date,
trips from there are not seen here. Lines given by their headway (frequencies.txt) count with their first trip.
"""
import argparse
import collections
import datetime
import math
import os
import tempfile
import zipfile

import duckdb
from scipy.cluster.hierarchy import fcluster, linkage

parser = argparse.ArgumentParser()
parser.add_argument("timetable")
parser.add_argument("date")
parser.add_argument("--monday", default="20270111")
parser.add_argument("--least-km", type=float, default=150)
parser.add_argument("--operators", default="")
parser.add_argument("--list", action="store_true")
arguments = parser.parse_args()
TOWN_KM, NEEDED, SAME_TOUR_SECONDS = 10, 3, 3 * 3600
monday = datetime.datetime.strptime(arguments.monday, "%Y%m%d")
assert monday.weekday() == 0, "--monday is no Monday"
week = [(monday + datetime.timedelta(day)).strftime("%Y%m%d") for day in range(7)]
nearest = [week[3], week[1], week[0], week[2]]
names = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"]
con = duckdb.connect()
con.execute("SET memory_limit='4GB'; SET threads=2; SET preserve_insertion_order=false")
scratch = tempfile.TemporaryDirectory()
con.execute(f"SET temp_directory='{scratch.name}'")
folder = arguments.timetable
if not os.path.isdir(folder):
    folder = os.path.join(scratch.name, "feed")
    with zipfile.ZipFile(arguments.timetable) as archive:
        for name in ("agency", "routes", "trips", "stops", "stop_times", "calendar", "calendar_dates"):
            if name + ".txt" in archive.namelist():
                archive.extract(name + ".txt", folder)


def table(name, columns):
    path = os.path.join(folder, name + ".txt")
    if not os.path.exists(path):
        return "(SELECT " + ", ".join(f"NULL::VARCHAR AS {column}" for column in columns) + " WHERE false)"
    source = f"read_csv('{path}', header=true, all_varchar=true, delim=',', quote='\"', escape='\"', null_padding=true, strict_mode=false)"
    there = {row[0].strip().strip("\ufeff").lower(): row[0] for row in con.execute(f"DESCRIBE SELECT * FROM {source}").fetchall()}
    return "(SELECT " + ", ".join(f"trim(\"{there[column]}\") AS {column}" if column in there else f"NULL::VARCHAR AS {column}" for column in columns) + f" FROM {source})"


active = collections.defaultdict(set)
dates = [*week, arguments.date]
for service, first, last, *runs in con.execute(f"SELECT * FROM {table('calendar', ['service_id', 'start_date', 'end_date', *names])}").fetchall():
    active[service] |= {date for date in dates if first <= date <= last and runs[datetime.datetime.strptime(date, "%Y%m%d").weekday()] == "1"}
for service, date, kind in con.execute(f"SELECT * FROM {table('calendar_dates', ['service_id', 'date', 'exception_type'])}").fetchall():
    if date in dates:
        (active[service].add if kind == "1" else active[service].discard)(date)
con.execute("CREATE TABLE running (service_id VARCHAR)")
con.executemany("INSERT INTO running VALUES (?)", [[service] for service, days in active.items() if days] or [[None]])
con.execute(f"""CREATE TABLE trip AS SELECT trip_id, service_id, coalesce(nullif(route_short_name, ''), route_long_name, '') AS line, coalesce(agency_name, '') AS operator
    FROM {table('trips', ['trip_id', 'route_id', 'service_id'])} JOIN running USING (service_id) JOIN {table('routes', ['route_id', 'agency_id', 'route_short_name', 'route_long_name', 'route_type'])} USING (route_id)
    LEFT JOIN {table('agency', ['agency_id', 'agency_name'])} USING (agency_id)
    WHERE route_type IN ('3', '11') OR route_type::INT BETWEEN 200 AND 299 OR route_type::INT BETWEEN 700 AND 899""")
if arguments.operators:
    con.execute("DELETE FROM trip WHERE NOT regexp_matches(operator, ?)", [arguments.operators])
con.execute(f"""CREATE TABLE call AS SELECT trip_id, stop_sequence::INT AS number, stop_id, coalesce(nullif(departure_time, ''), arrival_time) AS leaves, coalesce(pickup_type, '') <> '1' AS may_board, coalesce(drop_off_type, '') <> '1' AS may_alight
    FROM {table('stop_times', ['trip_id', 'stop_sequence', 'stop_id', 'departure_time', 'arrival_time', 'pickup_type', 'drop_off_type'])} JOIN trip USING (trip_id)""")
con.execute(f"CREATE TABLE stop AS SELECT stop_id, stop_name, stop_lat::DOUBLE AS latitude, stop_lon::DOUBLE AS longitude FROM {table('stops', ['stop_id', 'stop_name', 'stop_lat', 'stop_lon'])} WHERE coalesce(stop_lat, '') <> ''")
con.execute(f"""CREATE TABLE coach AS SELECT trip_id FROM (SELECT trip_id, arg_min(stop_id, number) AS a, arg_max(stop_id, number) AS b FROM call GROUP BY trip_id)
    JOIN stop p ON p.stop_id = a JOIN stop q ON q.stop_id = b
    WHERE sqrt(((p.latitude - q.latitude) * 111.2) ** 2 + ((p.longitude - q.longitude) * 111.2 * cos(radians(p.latitude))) ** 2) >= {arguments.least_km}""")
facts = {trip: (line, operator, active[service]) for trip, line, operator, service in con.execute("SELECT trip_id, line, operator, service_id FROM trip JOIN coach USING (trip_id)").fetchall()}
place, title, calls = {}, {}, collections.defaultdict(list)
for trip, stop, leaves, on, off, name, latitude, longitude in con.execute("SELECT trip_id, stop_id, leaves, may_board, may_alight, stop_name, latitude, longitude FROM call JOIN coach USING (trip_id) JOIN stop USING (stop_id) ORDER BY trip_id, number").fetchall():
    place[stop], title[stop] = (latitude * 111.2, longitude * 111.2 * math.cos(math.radians(latitude))), name
    calls[trip].append((stop, leaves, on, off))
print("coach trips on the days from Monday on:", [sum(date in facts[trip][2] for trip in calls) for date in week], "| on your date:", sum(arguments.date in facts[trip][2] for trip in calls))
if any(not any(date in facts[trip][2] for trip in calls) for date in week):
    print("ATTENTION: a day of this week has no coach at all; does the file reach that far? Then take an earlier --monday")
print("operators:", collections.Counter(facts[trip][1] for trip in calls).most_common(8))
if len(place) < 2:
    raise SystemExit("MISSING: 0 pairs of towns, 0 trips (no coaches)")
stops = sorted(place)
# Kilometres east shrink towards the pole, so towns far north and south must not be compared with one another: the two values are only used close together.
town = dict(zip(stops, fcluster(linkage([place[stop] for stop in stops], "complete"), TOWN_KM, "distance").tolist()))


def start(trip):
    hours, minutes, *_ = next(call[1] for call in calls[trip] if call[1]).split(":")
    return int(hours) * 3600 + int(minutes) * 60


def same_tour(a, b):
    if facts[a][:2] != facts[b][:2] or abs(start(a) - start(b)) > SAME_TOUR_SECONDS:
        return False
    along, other = ([town[call[0]] for call in calls[trip]] for trip in (a, b))
    common = [other.index(here) for here in along if here in other]
    return len(common) > 1 and common[0] < common[-1]


rides, called = collections.defaultdict(set), {}
for trip, visits in calls.items():
    for number, (a, _, on, _) in enumerate(visits):
        called.setdefault(town[a], title[a])
        for b, _, _, off in visits[number + 1:] if on else ():
            if off and town[a] != town[b]:
                rides[town[a], town[b]].add(trip)
ours, by_line = {trip for trip in calls if arguments.date in facts[trip][2]}, collections.defaultdict(list)
for trip in ours:
    by_line[facts[trip][:2]].append(trip)
frequent, lacking, needed, twins, only_twins = 0, [], set(), set(), 0
for pair, trips in sorted(rides.items()):
    runs = {date: sorted(trip for trip in trips if date in facts[trip][2]) for date in week}
    if sum(map(bool, runs.values())) < NEEDED or not any(runs[date] for date in week[:4]):
        continue
    frequent += 1
    if trips & ours:
        continue
    lacking.append(pair)
    chosen = {start(trip): trip for trip in runs[next(date for date in nearest if runs[date])]}
    there = {trip for trip in chosen.values() if any(same_tour(trip, other) for other in by_line[facts[trip][:2]])}
    twins |= there
    needed |= set(chosen.values()) - there
    only_twins += there == set(chosen.values())
print(f"pairs of towns with a coach on {NEEDED} of the 7 days: {frequent}")
print(f"MISSING: {len(lacking)} pairs of towns without a coach on {arguments.date}, {only_twins} of them only by tours that run with other stops; to add: {len(needed)} trips")
for trip in sorted(needed, key=lambda trip: (facts[trip][:2], start(trip))) if arguments.list else ():
    print(f"  {facts[trip][0]} {facts[trip][1]}: {start(trip) // 3600:02}:{start(trip) % 3600 // 60:02} {title[calls[trip][0][0]]} - {title[calls[trip][-1][0]]}, trip {trip}, days {[int(date[6:]) for date in week if date in facts[trip][2]]}")
