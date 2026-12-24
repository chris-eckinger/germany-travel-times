"""Decides which services of the British bus files run on the four chosen days, where their calendar alone gives a wrong answer.

  python3 -I countries/british-isles/choose_services.py <output.csv> <work folder> weekday=<date> friday=<date> saturday=<date> sunday=<date> monday=<date> before=<date> <file.zip> ...

The dates: the four chosen days, a Monday after the first week of January (old timetables end during that week), and an ordinary working day before the holidays. The files have three faults:
  1. The reduced timetable of the days around Christmas is also marked as valid on every normal Thursday (Friday, Saturday),
     on top of the regular one. Friday is the measure: where a route has over 10% and five trips more on the weekday, the services
     that ran in place of others at Christmas, or are marked for one to three working days only, are left out if at least
     70% of Friday's trips stay. Friday and Saturday lose the Christmas services if at least half of the route stays.
  2. The regular timetable stands only on some working days. Where Friday or the weekday has less than half of Monday's trips,
     it gets the trips of the other one or of Monday.
  3. The timetable of a company ends at New Year and the next one is missing. Where a route had over 1.66 times as many trips
     before the holidays, the old timetable goes on: weekday and Friday take the day before the holidays, Saturday and Sunday the
     expired services for that day of the week. Not where the company lost less than 15% of its trips this way or has as many as
     before under other route numbers, and not where another route with the same name serves half of the stops.
Output: route_id, service_id, bits, for load_files.py (services=<output.csv>). Trips are compared by first stop, start and last stop.
"""
import collections
import csv
import os
import shutil
import sys
import zipfile

import duckdb

output, work = sys.argv[1:3]
dates = dict(argument.split("=") for argument in sys.argv[3:9])
files = sys.argv[9:]
year_end = ("20261224", "20270103")          # the days with holiday timetables
connection = duckdb.connect()
connection.execute("SET memory_limit='9GB'; SET threads=4; SET preserve_insertion_order=false")
connection.execute(f"SET temp_directory='{work}/tmp'")
fields = {"agency": "agency_id, agency_name", "routes": "route_id, agency_id, route_short_name", "trips": "trip_id, route_id, service_id",
          "calendar": "service_id, monday||tuesday||wednesday||thursday||friday||saturday||sunday AS pattern, start_date, end_date",
          "calendar_dates": "service_id, date, exception_type"}
for number, path in enumerate(files):
    folder = f"{work}/unpacked-services"
    os.makedirs(folder, exist_ok=True)
    with zipfile.ZipFile(path) as archive:
        for table in [*fields, "stop_times"]:
            archive.extract(f"{table}.txt", folder)
    source = lambda table: f"read_csv('{folder}/{table}.txt', header=true, all_varchar=true, quote='\"', escape='\"', delim=',')"
    for table, wanted in fields.items():
        connection.execute((f"CREATE TABLE {table} AS " if number == 0 else f"INSERT INTO {table} ") + f"SELECT {wanted} FROM {source(table)}")
    connection.execute(("CREATE TABLE ends AS " if number == 0 else "INSERT INTO ends ") + f"""SELECT trip_id, arg_min(stop_id, stop_sequence::INT) AS first, arg_max(stop_id, stop_sequence::INT) AS last,
        arg_min(departure_time, stop_sequence::INT) AS start, list(DISTINCT stop_id) AS stops FROM {source('stop_times')} GROUP BY 1""")
    shutil.rmtree(folder)
patterns = {service: (pattern, start, end) for service, pattern, start, end in connection.execute("SELECT DISTINCT * FROM calendar").fetchall()}
exceptions = collections.defaultdict(dict)
for service, date, kind in connection.execute("SELECT DISTINCT * FROM calendar_dates").fetchall():
    exceptions[service][date] = kind
weekday_of = lambda date: connection.execute(f"SELECT isodow(strptime('{date}', '%Y%m%d'))").fetchone()[0] - 1
holidays = {f"{day}": weekday_of(day) for day in [*range(20261224, 20261232), 20270101, 20270102, 20270103]}
dow = {kind: weekday_of(date) for kind, date in dates.items()}


def runs(service, date, day):
    kind = exceptions[service].get(date)
    if kind:
        return kind == "1"
    pattern, start, end = patterns.get(service, ("0" * 7, "", ""))
    return start <= date <= end and pattern[day] == "1"


running = {(kind, service): runs(service, date, dow[kind]) for kind, date in dates.items() for service in {*patterns, *exceptions}}
info = {route: (company, line) for route, company, line in connection.execute("SELECT DISTINCT route_id, agency_name, route_short_name FROM routes JOIN agency USING (agency_id)").fetchall()}
keys = collections.defaultdict(lambda: collections.defaultdict(set))
for route, service, found in connection.execute("""SELECT route_id, service_id, list(DISTINCT hash(first, start, last)) FROM (SELECT DISTINCT * FROM trips) JOIN (SELECT DISTINCT ON (trip_id) * FROM ends) USING (trip_id) GROUP BY 1, 2""").fetchall():
    keys[route][service] = set(found)

def ended(service):
    """Does it not run on any day of the four weeks from 4 January 2027, a Monday?"""
    return not any(runs(service, str(20270104 + number), number % 7) for number in range(28))


chosen, report, expired, fills = {}, collections.Counter(), [], []
for route, services in keys.items():
    count = lambda some: len(set().union(*(services[service] for service in some)))
    plan = {kind: {service for service in services if running[kind, service]} for kind in dates}

    def replaces(service, days):
        """Does this service run on a holiday in place of others that normally run on that day of the week?"""
        pattern, start, end = patterns.get(service, ("0" * 7, "", ""))
        return any(day in days and pattern[day] == "1" and exceptions[service].get(date) == "1" and start <= date <= end and
                   any(other in patterns and (patterns[other][0][day] == "1" or day < 4 and "1" in patterns[other][0][:4]) and exceptions[other].get(date) == "2" for other in services)
                   for date, day in holidays.items())

    christmas = {service for service in services if replaces(service, range(7))}
    copies = [services[service] for service in christmas]
    like_christmas = lambda service: any(len(services[service] & other) >= 0.9 * len(services[service]) for other in copies)
    usual = count({service for service in plan["weekday"] if not replaces(service, range(4))})
    for kind in ("friday", "saturday"):
        rest = {service for service in plan[kind] if not (replaces(service, [dow[kind]]) or kind == "friday" and patterns.get(service, ("",))[0] == "0000100" and like_christmas(service))}
        # as many trips as the weekday has without its Christmas services, and far fewer afterwards: these are ordinary ones (First Berkshire 7)
        ordinary = kind == "friday" and count(rest) < 0.8 * usual and count(plan[kind]) <= 1.1 * usual
        if rest != plan[kind] and count(rest) >= 0.5 * count(plan[kind]) and count(plan[kind]) >= count(rest) + 5 and not ordinary:
            report[f"{kind}: routes without the Christmas timetable"] += 1
            plan[kind] = rest
    monday = {service for service in plan["monday"] if not replaces(service, range(4))}
    monday = monday if count(monday) >= 0.5 * count(plan["monday"]) else plan["monday"]
    measure, all_trips = count(plan["friday"]), count(plan["weekday"])
    without = {service for service in plan["weekday"] if not replaces(service, range(4))}
    broad = {service for service in without if sum(map(int, patterns.get(service, ("1" * 7,))[0][:5])) > 3}
    if measure and all_trips > 1.1 * measure and all_trips >= measure + 5:
        best = min((some for some in (without, broad) if count(some) >= 0.7 * measure), key=lambda some: abs(count(some) - measure), default=plan["weekday"])
        if best != plan["weekday"]:
            report["weekday: routes without the Christmas timetable"] += 1
            plan["weekday"] = best
    if count(monday) >= 8:
        if measure < 0.5 * count(monday) and count(without) < 0.5 * count(monday):
            fills += [(route, "weekday", monday), (route, "friday", monday)]
        elif measure < 0.5 * count(monday) and measure < 0.5 * count(plan["weekday"]):
            fills.append((route, "friday", plan["weekday"]))
        elif count(plan["weekday"]) < 0.5 * min(count(monday), measure):
            fills.append((route, "weekday", monday))
    plan["monday"] = monday
    chosen[route] = plan
    old = {service for service in plan["before"] if ended(service)}
    if count(plan["before"]) >= 4 and count(plan["weekday"]) < 0.6 * count(plan["before"]) and count(old) >= 0.6 * count(plan["before"]):
        expired.append(route)

total = lambda route, some: len(set().union(*(keys[route][service] for service in some)))
names = {info[route][1].upper() for route in expired + [fill[0] for fill in fills] if info[route][1]}
connection.execute("CREATE TABLE wanted (route_id VARCHAR)")
connection.executemany("INSERT INTO wanted VALUES (?)", [(route,) for route in keys if info[route][1] and info[route][1].upper() in names])
stops = {route: set(found) for route, found in connection.execute("SELECT route_id, list(DISTINCT stop) FROM (SELECT route_id, unnest(stops) AS stop FROM trips JOIN wanted USING (route_id) JOIN ends USING (trip_id)) GROUP BY 1").fetchall()}
same_name = collections.defaultdict(list)
for route in stops:
    same_name[info[route][1].upper()].append(route)


def runs_elsewhere(route, wanted, kind, reference):
    """Does another route with the same name serve half of the stops on this day, and does it not on the day the trips come from?"""
    here = stops.get(route, set())
    return any(other != route and len(stops[other] & here) >= 0.5 * len(here) and total(other, chosen[other][kind]) >= 0.5 * total(route, wanted)
               and (info[other][0] == info[route][0] and kind != reference and reference == "before" or total(other, chosen[other][kind]) > 1.5 * total(other, chosen[other][reference])) for other in same_name[(info[route][1] or "-").upper()])


# 2. days without the regular timetable; not where the company has all its trips on that day under other route numbers
sums = {kind: collections.Counter() for kind in dates}
for route, plan in chosen.items():
    for kind in dates:
        sums[kind][info[route][0]] += total(route, plan[kind])
fills = [fill for fill in fills if not runs_elsewhere(fill[0], fill[2], fill[1], "monday")]
gain = collections.Counter()
for route, kind, wanted in fills:
    gain[info[route][0], kind] += total(route, wanted) - total(route, chosen[route][kind])
filled = collections.defaultdict(list)
for route, kind, wanted in fills:
    company = info[route][0]
    if sums[kind][company] + gain[company, kind] <= 1.03 * max(sums["monday"][company], sums["weekday"][company] if kind == "friday" else 0) + 5:
        chosen[route][kind] = wanted
        filled[company, kind].append(info[route][1] or "-")
print("filled from another day:", "; ".join(f"{company} {kind}: {' '.join(sorted(lines))}" for (company, kind), lines in sorted(filled.items())))

# 3. expired timetables
company_before, company_lost = collections.Counter(), collections.Counter()
for route, plan in chosen.items():
    company_before[info[route][0]] += total(route, plan["before"])
for route in expired:
    company_lost[info[route][0]] += total(route, chosen[route]["before"]) - total(route, chosen[route]["weekday"])
company_now = collections.Counter()
for route, plan in chosen.items():
    company_now[info[route][0]] += total(route, plan["weekday"])
# a company that has as many trips as before has its new timetable already, under new route numbers
expired = [route for route in expired if company_lost[info[route][0]] >= 0.15 * company_before[info[route][0]]
           and company_now[info[route][0]] + company_lost[info[route][0]] <= 1.15 * company_before[info[route][0]]]
again, replaced = collections.defaultdict(list), []
for route in expired:
    trips_of = lambda other, kind: set().union(*(keys[other][service] for service in chosen[other][kind]))
    twice = any(other != route and len(trips_of(other, "weekday") & trips_of(route, "before")) >= 0.7 * total(route, chosen[route]["before"]) for other in same_name[info[route][1].upper()])
    if twice or runs_elsewhere(route, chosen[route]["before"], "weekday", "before"):       # twice: a second company names the same trips (Heathrow's hotel buses)
        replaced.append(route)
        continue
    plan = chosen[route]
    plan["weekday"] = plan["friday"] = plan["before"]
    for kind in ("saturday", "sunday"):
        old = {service for service in keys[route] if patterns.get(service, ("0" * 7,))[0][dow[kind]] == "1" and patterns[service][2] < dates["weekday"] and exceptions[service].get(dates[kind]) != "1"}
        if total(route, plan[kind]) < 0.6 * total(route, old):
            plan[kind] = old
    again[info[route][0]].append(info[route][1])
with open(output, "w", newline="") as file:
    writer = csv.writer(file)
    writer.writerow(["route_id", "service_id", "bits"])
    for route, plan in chosen.items():
        for service in sorted(set().union(*(plan[kind] for kind in list(dates)[:4]))):
            writer.writerow([route, service, sum(1 << bit for bit, kind in enumerate(list(dates)[:4]) if service in plan[kind])])
for name, number in sorted(report.items()):
    print(f"{name}: {number}")
print("replaced by another route of the same name:", " ".join(f"{info[route][0]} {info[route][1]}," for route in replaced))
print("expired timetables that go on:", "; ".join(f"{company}: {len(lines)} routes ({' '.join(sorted(lines)[:60])})" for company, lines in sorted(again.items())))
raw = lambda kind: {route: {service for service in keys[route] if running[kind, service]} for route in keys}
by_company = collections.defaultdict(list)
for kind in list(dates)[:4]:
    old = raw(kind)
    print(f"{kind}: {sum(total(route, old[route]) for route in keys):,} different trips before, {sum(total(route, chosen[route][kind]) for route in keys):,} after")
    sums = collections.defaultdict(lambda: [0, 0])
    for route in keys:
        sums[info[route][0]][0] += total(route, old[route])
        sums[info[route][0]][1] += total(route, chosen[route][kind])
    for company, pair in sums.items():
        by_company[company] += pair
print("company: weekday, Friday, Saturday, Sunday, each before > after")
for company, numbers in sorted(by_company.items(), key=lambda item: -sum(abs(a - b) for a, b in zip(item[1][::2], item[1][1::2]))):
    if any(a != b for a, b in zip(numbers[::2], numbers[1::2])):
        print(f"  {company} ({company_before[company]} before the holidays): " + ", ".join(f"{a} > {b}" for a, b in zip(numbers[::2], numbers[1::2])))
