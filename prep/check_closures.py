"""Which dates are good for the trains of the four kinds of day: finds closures and large works before dates are chosen.

Usage: python3 -I prep/check_closures.py <database_file> [<chosen date> ...] [--holidays YYYYMMDD,...]

Run it on every new timetable, after prep/load_feed.py (and prep/prepare_country.py), before the dates go into the commands
or into countries.json. For every date of the feed it compares the trains that call at each station with what is usual there:
the number reached on a quarter of the comparable dates (Monday to Thursday, Fridays, Saturdays, Sundays; without the
holidays; Monday to Friday together where the timetable has fewer than four such Fridays). S-Bahn and other trains are counted apart, stations with fewer than 40 usual calls are left out. A station
is short with less than four fifths of its usual calls; the share is the missing calls of all short stations.

Without chosen dates: one line per date, and the best date of each kind of day. With chosen dates: also every station that is
short on them, for the notes, and the result is an error when a chosen date misses more than LIMIT of the trains.
A share cannot show works that last as long as the feed: they are what is usual then.
"""
import collections
import datetime
import sys

import duckdb

LEAST_CALLS, SHORT, LIMIT = 40, 0.8, 0.010
SUBURBAN_LINE = "^S ?[0-9]"

arguments = sys.argv[1:]
holidays = set()
if "--holidays" in arguments:
    place = arguments.index("--holidays")
    holidays = set(arguments[place + 1].split(","))
    del arguments[place:place + 2]
database_file, chosen = arguments[0], arguments[1:]
connection = duckdb.connect(database_file, read_only=True)
connection.execute("PRAGMA threads=3")
connection.execute("PRAGMA memory_limit='5GB'")
rows = connection.execute(f"""
    SELECT coalesce(nullif(p.parent_station, ''), p.stop_id) AS station, any_value(p.stop_name), a.date::VARCHAR AS day,
           coalesce(regexp_matches(r.route_short_name, '{SUBURBAN_LINE}'), false) AS suburban, count(DISTINCT x.trip_id)
    FROM stop_times x JOIN stops p USING (stop_id) JOIN trips USING (trip_id) JOIN routes r USING (route_id) JOIN active a USING (service_id)
    WHERE r.route_type::INTEGER = 2 OR r.route_type::INTEGER BETWEEN 100 AND 199 GROUP BY 1, 3, 4""").fetchall()


def kind_of(day):
    number = datetime.datetime.strptime(day, "%Y%m%d").weekday()
    return "weekday" if number < 4 else ("friday", "saturday", "sunday")[number - 4]


calls, names = collections.defaultdict(dict), {}
for station, name, day, suburban, count in rows:
    calls[station, suburban][day] = count
    names[station] = name
days = sorted({row[2] for row in rows})
fridays_apart = sum(kind_of(day) == "friday" and day not in holidays for day in days) >= 4
group = lambda day: "weekday" if kind_of(day) == "friday" and not fridays_apart else kind_of(day)
usual, total = {}, collections.Counter()
for kind in ("weekday", "friday", "saturday", "sunday"):
    comparable = [day for day in days if group(day) == kind and day not in holidays]
    for key, by_day in calls.items():
        numbers = sorted(by_day.get(day, 0) for day in comparable)
        usual[kind, key] = numbers[int(len(numbers) * 0.75)] if numbers else 0
        if usual[kind, key] >= LEAST_CALLS:
            total[kind] += usual[kind, key]

share, short = {}, {}
for day in days:
    kind = group(day)
    short[day] = sorted(((usual[kind, key] - by_day.get(day, 0), key, by_day.get(day, 0), usual[kind, key]) for key, by_day in calls.items()
                         if usual[kind, key] >= LEAST_CALLS and by_day.get(day, 0) < SHORT * usual[kind, key]), reverse=True)
    share[day] = sum(entry[0] for entry in short[day]) / max(total[kind], 1)
label = lambda entry: f"{names[entry[1][0]]}{' (S-Bahn)' if entry[1][1] else ''} {entry[2]} of {entry[3]}"
for day in days:
    print(f"{day} {kind_of(day):8s} {share[day]:7.2%} of the train calls missing, {len(short[day])} stations short{' (holiday)' if day in holidays else ''}: {', '.join(map(label, short[day][:4]))}")
for kind in ("weekday", "friday", "saturday", "sunday"):
    best = sorted((share[day], day) for day in days if kind_of(day) == kind and day not in holidays)[:4]
    print(f"best for {kind}: " + ", ".join(f"{day} ({value:.2%})" for value, day in best))
bad = [day for day in chosen if share[day] > LIMIT]
for day in chosen:
    print(f"\nchosen {day} ({kind_of(day)}), {share[day]:.2%} missing, short stations: " + "; ".join(map(label, short[day])))
if bad:
    sys.exit(f"FAILED: more than {LIMIT:.0%} of the train calls are missing on {', '.join(bad)}: choose other dates for the trains")
