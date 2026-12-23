"""Trips that are missing on the map because their calendar ends around New Year, before the day the map shows.

  python3 -I countries/finland-baltics/calendar_end.py <country> <folder with the source files> <database file of the build> <output.tsv> [--cleared-only]

A trip counts as ending if its calendar ends from 29 December to the day before the one shown, began by 28 December, and
covers that kind of day (Monday to Thursday: Thursdays, which is what the map shows). A service that only lists its dates needs
such a date; Monday to Thursday also counts if it ran on 28 December and on a Tuesday and a Wednesday of those weeks, because many
do not run on the two eves. It has a successor, and is no gap, if one trip of the
day shown rides direct from its first to its last stop, or over either half of its way: at most 15 minutes earlier or later,
from within 500 m, to within 900 m. The build must be one without the trips of year_end/ (merge_sources.py ... --without-year-end).
Lines that year_end.json names with "by_name" count from 18 December on (terms that end before Christmas), and only
the same ride from the first to the last stop is a successor for them, because parts of their way have no other service. Writes one line per trip and kind of day without a successor. Changes nothing.

The last column says whether the timetable was simply not carried on ("missing") or something else is more likely:
  holidays         the calendar began on 24 December or later, or it ends on 2 January or later after beginning in the week before
                   Christmas, or it has no date but public holidays and their eves: a timetable for the Christmas holidays
  new timetable    most of the trips of the line, and of its operator, that end have a successor: the line runs on, at other times
Whatever is "missing" still has to be compared with what the operators say; the outcome stands in year_end.json.
"""
import collections
import csv
import datetime
import json
import math
import os
import re
import sys
import tempfile
import zipfile

import duckdb

HERE = os.path.dirname(os.path.abspath(__file__))
WEEKDAYS = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"]
KINDS = {"weekday": 3, "friday": 4, "saturday": 5, "sunday": 6}
HOLIDAYS = {"20261224", "20261225", "20261226", "20261231", "20270101"}
EARLY_END, FIRST_END, LAST_START, SLACK, FROM_METRES, TO_METRES = "20261218", "20261229", "20261228", 900, 500, 900


def metres(a, b):
    return math.hypot((a[0] - b[0]) * 111200, (a[1] - b[1]) * 111200 * math.cos(math.radians(a[0])))


def seconds(text):
    hours, minutes, rest = (text.strip() + ":0").split(":")[:3]
    return int(hours) * 3600 + int(minutes) * 60 + int(rest or 0)


def calendars(db, have):
    """service id -> set of its dates from 1 December to 31 March; service id -> weekdays, first and last day of its calendar"""
    dates, flags = collections.defaultdict(set), {}
    first, last = datetime.date(2026, 12, 1), datetime.date(2027, 3, 31)
    days = [first + datetime.timedelta(n) for n in range((last - first).days + 1)]
    if "calendar" in have:
        for service, *on, start, end in db.execute(f"SELECT trim(service_id), {', '.join(WEEKDAYS)}, trim(start_date), trim(end_date) FROM calendar").fetchall():
            flags[service] = (tuple(value.strip() == "1" for value in on), start, end)
            dates[service] = {day.strftime("%Y%m%d") for day in days if flags[service][0][day.weekday()] and start <= day.strftime("%Y%m%d") <= end}
    if "calendar_dates" in have:
        for service, date, change in db.execute("SELECT trim(service_id), trim(date), trim(exception_type) FROM calendar_dates WHERE trim(date) BETWEEN '20261201' AND '20270331'").fetchall():
            (dates[service].add if change == "1" else dates[service].discard)(date)
    return dates, flags


def ending(dates, flags, shown, first_end):
    """service id -> the kinds of day on which its trips are missing"""
    found = {}
    for service, on in dates.items():
        if not on:
            continue
        pattern, start, end = flags.get(service, ((False,) * 7, "", ""))
        first, last = (min(start, *on), max(end, *on)) if any(pattern) else (min(on), max(on))
        # a service without a calendar has its last date up to three days (a weekend and an eve) before the end of the timetable
        if last < (first_end if any(pattern) else min(first_end, "20261226")) or first > LAST_START:
            continue
        weekdays = {datetime.datetime.strptime(day, "%Y%m%d").weekday() for day in on if day not in ("20261225", "20270101")}
        kinds = []
        for kind, day in KINDS.items():
            if last >= shown[kind]:
                continue
            if any(pattern):
                fits = pattern[day]
            else:
                fits = day in weekdays or kind == "weekday" and {0, 1, 2} <= weekdays and "20261228" in on
            if fits:
                kinds.append(kind)
        if kinds:
            found[service] = kinds
    return found


def ordinary(on, kind, regular):
    """whether the service ran on a day that is no public holiday and no eve; without a calendar, on such a day of this kind"""
    days = [day for day in on if day not in HOLIDAYS]
    return any(regular or min(max(datetime.datetime.strptime(day, "%Y%m%d").weekday(), 3), 6) == KINDS[kind] for day in days)


def main():
    country, folder, build, output = sys.argv[1:5]
    settings = json.load(open(f"{HERE}/sources.json", encoding="utf-8"))[country]
    nominal = json.load(open(f"{HERE}/../../countries.json", encoding="utf-8"))["neighbours"][country]["days"]
    sources = [source for source in settings["sources"] if source["cleared"] or "--cleared-only" not in sys.argv]
    named = [entry for entry in json.load(open(f"{HERE}/year_end.json", encoding="utf-8"))[country] if entry.get("by_name")]
    by_name = lambda operator, line, name: any((operator or "").startswith(entry["operator"]) and re.search(entry["line"], f"{line or ''} {name or ''}") for entry in named)
    built = duckdb.connect(build, read_only=True)
    places = {row[0]: (float(row[1]), float(row[2]), row[3]) for row in built.execute("SELECT stop_id, stop_lat, stop_lon, stop_name FROM stops").fetchall()}
    shown_trips, cells = {}, collections.defaultdict(list)                    # what the map shows, with the published times
    for trip, mask, stop, leaves, arrives in built.execute("""SELECT t.trip_id, substr(t.service_id, 3)::INTEGER, s.stop_id, s.departure_seconds, s.arrival_seconds
            FROM trips t JOIN stop_times s USING(trip_id) WHERE NOT t.trip_id LIKE '%@next' ORDER BY t.trip_id, s.stop_sequence""").fetchall():
        calls = shown_trips.setdefault(trip, (mask, []))[1]
        cells[int(places[stop][0] / .005), int(places[stop][1] / .01)].append((trip, len(calls)))
        calls.append((stop, leaves, arrives))

    def direct(start, end, leaves, bit, slack=SLACK):
        x, y = int(start[0] / .005), int(start[1] / .01)
        for i in (-1, 0, 1):
            for j in (-1, 0, 1):
                for trip, place in cells.get((x + i, y + j), ()):
                    mask, calls = shown_trips[trip]
                    if mask & bit and abs(calls[place][1] - leaves) <= slack and metres(places[calls[place][0]], start) <= FROM_METRES and any(metres(places[stop], end) <= TO_METRES for stop, _, _ in calls[place + 1:]):
                        return True
        return False

    january = collections.Counter()                                           # trips on the map per line and kind of day
    for operator, line, name, mask, number in built.execute("""SELECT coalesce(agency_name, ''), coalesce(route_short_name, ''), coalesce(route_long_name, ''), substr(service_id, 3)::INTEGER, count(*)
            FROM trips JOIN routes USING(route_id) LEFT JOIN agency USING(agency_id) WHERE NOT trip_id LIKE '%@next' GROUP BY ALL""").fetchall():
        for position, kind in enumerate(KINDS):
            january[kind, operator, line, name] += number if mask >> position & 1 else 0
    rows, looked_at, of_line, of_operator, lost_line, lost_operator = [], *(collections.Counter() for _ in range(5))
    for source in sources:
        with tempfile.TemporaryDirectory(dir=os.path.dirname(output) or ".") as unpacked:
            db, have, path = duckdb.connect(), set(), f"{folder}/{source['file']}"
            db.execute("PRAGMA memory_limit='4GB'")
            db.execute("PRAGMA threads=2")
            db.execute(f"PRAGMA temp_directory='{unpacked}'")
            archive = None if source.get("folder") else zipfile.ZipFile(path)
            for name in ("agency", "routes", "trips", "stops", "calendar", "calendar_dates", "stop_times"):
                if archive:
                    entry = next((entry for entry in archive.namelist() if entry.split("/")[-1] == name + ".txt"), None)
                    if not entry:
                        continue
                    with archive.open(entry) as data, open(f"{unpacked}/{name}.txt", "wb") as copy:
                        while block := data.read(1 << 22):
                            copy.write(block)
                    text = f"{unpacked}/{name}.txt"
                else:
                    text = f"{path}/{name}.txt"
                if os.path.exists(text):
                    db.execute(f"CREATE VIEW {name} AS SELECT * FROM read_csv('{text}', header=true, all_varchar=true, delim=',', quote='\"', escape='\"')")
                    have.add(name)
            dates, flags = calendars(db, have)
            days = source.get("days", nominal)
            columns = {row[0] for row in db.execute("DESCRIBE routes").fetchall()}
            extra = ", ".join(f"NULL::VARCHAR AS {wanted}" for wanted in ("competent_authority", "route_long_name", "agency_id") if wanted not in columns)
            rules = source.get("other_days", [])
            rule = "CASE " + " ".join(f"WHEN {entry['routes']} THEN {number}" for number, entry in enumerate(rules, 1)) + " ELSE 0 END" if rules else "0"
            db.execute(f"""CREATE TEMP TABLE own_routes AS SELECT *, {rule} AS rule FROM (SELECT r.*{', ' + extra if extra else ''}, a.agency_name FROM routes r
                LEFT JOIN agency a ON {'trim(a.agency_id) = trim(r.agency_id)' if 'agency_id' in columns else 'true'}) WHERE route_type::INTEGER NOT BETWEEN 1100 AND 1199 AND NOT ({source.get('leave_out', 'false')})""")
            lost, early = ([ending(dates, flags, dict(days, **(rules[number - 1]["days"] if number else {})), first_end) for number in range(len(rules) + 1)] for first_end in (FIRST_END, EARLY_END))
            db.execute("CREATE TEMP TABLE wanted (rule INTEGER, service VARCHAR)")
            pairs = [(number, service) for number, services in enumerate(early) for service in services]
            if not pairs:
                continue
            for at in range(0, len(pairs), 2000):
                db.execute("INSERT INTO wanted VALUES " + ", ".join("(%d, '%s')" % (number, service.replace("'", "''")) for number, service in pairs[at:at + 2000]))
            db.execute("""CREATE TEMP TABLE candidates AS SELECT trim(t.trip_id) AS trip_id, w.rule, w.service, r.agency_name, r.route_short_name, r.route_long_name, r.route_type
                FROM trips t JOIN own_routes r ON trim(r.route_id) = trim(t.route_id) JOIN wanted w ON w.rule = r.rule AND w.service = trim(t.service_id)""")
            stops = {row[0]: (float(row[1]), float(row[2]), row[3]) for row in db.execute("SELECT trim(stop_id), stop_lat, stop_lon, stop_name FROM stops").fetchall()}
            courses = collections.defaultdict(list)
            for trip, number, stop, leaves, arrives in db.execute("""SELECT trim(trip_id), trim(stop_sequence)::INTEGER, trim(stop_id), departure_time, arrival_time FROM stop_times
                    WHERE trim(trip_id) IN (SELECT trip_id FROM candidates)""").fetchall():
                courses[trip].append((number, stop, seconds(leaves or arrives)))
            for trip, number, service, operator, line, name, vehicle in db.execute("SELECT * FROM candidates ORDER BY ALL").fetchall():
                own = by_name(operator, line, name)
                calls = sorted(courses[trip])
                if len(calls) < 2:
                    continue
                first, middle, end = calls[0], calls[len(calls) // 2], calls[-1]
                a, m, b = (stops[call[1]] for call in (first, middle, end))
                for kind in (early if own else lost)[number].get(service, ()):
                    bit = 1 << list(KINDS).index(kind)
                    looked_at[source["key"], kind] += 1
                    same_line = kind, operator or "", line or "", name or ""
                    of_line[same_line] += 1
                    of_operator[same_line[:2]] += 1
                    if direct(a, b, first[2], bit) or not own and (direct(a, m, first[2], bit) or direct(m, b, middle[2], bit)):
                        continue
                    lost_line[same_line] += 1
                    lost_operator[same_line[:2]] += 1
                    on = sorted(dates[service])
                    rows.append([source["key"], kind, trip, operator or "", line or "", name or "", vehicle, "%02d:%02d" % (first[2] // 3600, first[2] % 3600 // 60), a[2],
                                 "%02d:%02d" % (end[2] // 3600, end[2] % 3600 // 60), b[2], len(calls), "".join(str(int(value)) for value in flags.get(service, ((),))[0]), on[0], max(on[-1], flags[service][2]) if service in flags and any(flags[service][0]) else on[-1], len(on),
                                 " ".join(day[4:] for day in on if "20261221" < day < "20270107"),
                                 "yes" if direct(a, b, first[2], bit, 86400) else "no", ordinary(on, kind, any(flags.get(service, ((),))[0]))])
    for row in rows:
        line = row[1], *row[3:6]
        workdays = row.pop()
        if by_name(*row[3:6]) and workdays:
            verdict = "missing"
        elif row[13] >= "20261224" or row[14] > "20270101" and row[13] > "20261218" or not workdays:
            verdict = "holidays"
        elif 2 * lost_line[line] < of_line[line] and 2 * lost_operator[line[:2]] < of_operator[line[:2]]:
            verdict = "new timetable"
        else:
            verdict = "missing"
        row += [f"{lost_line[line]}/{of_line[line]}", january[line], f"{lost_operator[line[:2]]}/{of_operator[line[:2]]}", verdict]
    with open(output, "w", encoding="utf-8", newline="") as handle:
        writer = csv.writer(handle, delimiter="\t")
        writer.writerow(["source", "kind", "trip_id", "operator", "line", "name", "vehicle", "leaves", "from", "arrives", "to", "stops", "calendar", "first_day", "last_day", "days", "days_around_new_year", "same_ride_at_another_time", "line_without_successor", "line_in_january", "operator_without_successor", "verdict"])
        writer.writerows(rows)
    for kind in KINDS:
        print(f"{country}, {kind}: {sum(number for (_, one), number in looked_at.items() if one == kind):,} trips end, {sum(row[1] == kind for row in rows):,} of them without a successor, {sum(row[1] == kind and row[-1] == 'missing' for row in rows):,} missing")


main()
