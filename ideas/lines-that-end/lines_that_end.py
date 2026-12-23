"""Lines that stop at the end of the year in a timetable file (GTFS) without a successor, although they probably go on.

  python3 lines_that_end.py FILE [FILE ...] [--all]        FILE: a GTFS zip or an unpacked folder. Needs duckdb.

Files that serve the same area belong in one call: a successor may stand in another file. A line is listed when
  - it runs in the week of 14 to 20 December 2026,
  - it has no trip after 6 January 2027,
  - its stops lose their buses: at least half of its calls have no replacement in January by any line (--all lists the others too).
"Line" is a route of the file; parts of a route that share no stop (line 1 of ten towns under one route) count separately.
"lost" compares all calls at a place (squares of about 200 m) in the December week with the fullest January week, and gives the share of the line's calls
that is missing. "nothing within 500 m": places where no line of these files stops within 500 m in January; the most serious gaps. Marks: "new in December": began after 24 November although the file goes back further, perhaps a Christmas service;
"in place of trains": the name looks like a replacement service. Both usually must NOT be carried on.
The list is a question, not an answer: look at the operator's page before a line is carried on. It does not see lines that keep a few trips
(prep/thinned_lines.py does), nor trips given only as a frequency beyond the first one (frequencies.txt; said when present).
"""
import collections, csv, datetime, os, sys, tempfile, zipfile
import duckdb

D = datetime.date
DECEMBER, LAST, NEW = (D(2026, 12, 14), D(2026, 12, 20)), D(2027, 1, 6), D(2026, 11, 24)
JANUARY = [(D(2027, 1, d), D(2027, 1, d + 6)) for d in (7, 11, 18, 25)]
FILES = ("agency", "routes", "trips", "stops", "stop_times", "calendar", "calendar_dates", "frequencies")


def table(con, number, folder, name, columns):
    """One table over all files; missing columns are empty, ids get the file's number in front."""
    path = os.path.join(folder, name + ".txt")
    if not os.path.exists(path) or os.path.getsize(path) == 0:
        return
    source = f"read_csv('{path.replace(chr(39), chr(39) * 2)}', header=true, all_varchar=true, delim=',', quote='\"', escape='\"', null_padding=true, strict_mode=false)"
    there = {row[0].strip().strip("\ufeff").lower(): row[0] for row in con.execute(f"DESCRIBE SELECT * FROM {source}").fetchall()}
    pick = ", ".join((f"'{number}:' || trim(\"{there[c]}\")" if c.endswith("_id") or c == "parent_station" else f"trim(\"{there[c]}\")") + f" AS {c}" if c in there else f"NULL::VARCHAR AS {c}" for c in columns)
    con.execute(f"INSERT INTO {name} SELECT {pick} FROM {source}")


def load(con, paths, scratch):
    columns = {"agency": ("agency_id", "agency_name"), "routes": ("route_id", "agency_id", "route_short_name", "route_long_name", "route_type"),
               "trips": ("trip_id", "route_id", "service_id"), "stops": ("stop_id", "stop_name", "stop_lat", "stop_lon"),
               "stop_times": ("trip_id", "stop_id"), "calendar": ("service_id", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday", "start_date", "end_date"),
               "calendar_dates": ("service_id", "date", "exception_type"), "frequencies": ("trip_id",)}
    for name in FILES:
        con.execute(f"CREATE TABLE {name} ({', '.join(c + ' VARCHAR' for c in columns[name])})")
    for number, path in enumerate(paths):
        folder = path
        if not os.path.isdir(path):
            folder = os.path.join(scratch, str(number)); os.mkdir(folder)
            with zipfile.ZipFile(path) as z:
                for name in z.namelist():
                    base = os.path.basename(name)
                    if base[:-4] in FILES and base.endswith(".txt"):
                        with z.open(name) as a, open(os.path.join(folder, base), "wb") as b:
                            while part := a.read(1 << 22):
                                b.write(part)
        for name in FILES:
            table(con, number, folder, name, columns[name])


def fill(con, scratch, name, rows):
    path = os.path.join(scratch, name + ".rows.csv")
    with open(path, "w", encoding="utf-8", newline="") as f:
        csv.writer(f).writerows(rows)
    con.execute(f"INSERT INTO {name} SELECT * FROM read_csv('{path}', header=false, all_varchar=true, delim=',', quote='\"', escape='\"')")


def running_days(con):
    """service -> set of dates"""
    date = lambda t: datetime.datetime.strptime(t, "%Y%m%d").date()
    days = collections.defaultdict(set)
    for service, *week, start, end in con.execute("SELECT * FROM calendar").fetchall():
        a, b = date(start), date(end)
        a = max(a, D(2026, 6, 1)); b = min(b, D(2027, 12, 31))
        while a <= b:
            if week[a.weekday()] == "1":
                days[service].add(a)
            a += datetime.timedelta(1)
    for service, day, kind in con.execute("SELECT * FROM calendar_dates").fetchall():
        (days[service].add if kind == "1" else days[service].discard)(date(day))
    return days


def main(paths, everything):
    with tempfile.TemporaryDirectory() as scratch:
        con = duckdb.connect(os.path.join(scratch, "work.duckdb")); load(con, paths, scratch)
        days = {s: d for s, d in running_days(con).items() if d}
        inside = lambda d, week: sum(week[0] <= x <= week[1] for x in d)
        con.execute("CREATE TABLE services (service_id VARCHAR, first DATE, last DATE, december INT, january0 INT, january1 INT, january2 INT, january3 INT)")
        rows = [(s, min(d), max(d), inside(d, DECEMBER), *(inside(d, w) for w in JANUARY)) for s, d in days.items()]
        if not rows:
            sys.exit("no running days found")
        fill(con, scratch, "services", rows)
        for number, path in enumerate(paths):
            mine = [d for s, d in days.items() if s.startswith(f"{number}:")]
            if mine:
                first, last = min(map(min, mine)), max(map(max, mine))
                print(f"file {number}: {os.path.basename(path.rstrip('/'))}, days {first} to {last}" + ("  THE WHOLE FILE ENDS BEFORE 7 JANUARY" if last <= LAST else ""))
        if n := con.execute("SELECT count(DISTINCT trip_id) FROM frequencies").fetchone()[0]:
            print(f"note: {n} trips stand for a frequency and are counted once")
        week = max(range(4), key=lambda i: con.execute(f"SELECT coalesce(sum(january{i}), 0) FROM trips JOIN services USING(service_id)").fetchone()[0])
        con.execute(f"""CREATE TABLE t AS SELECT trip_id, route_id, first, last, december, january{week} AS january FROM trips JOIN services USING(service_id)
                        WHERE december > 0 OR january{week} > 0 OR last > DATE '{LAST}'""")
        con.execute("""CREATE TABLE place AS SELECT stop_id, stop_name, round(try_cast(stop_lat AS DOUBLE) / 0.0018)::BIGINT AS y,
                       round(try_cast(stop_lon AS DOUBLE) * cos(radians(round(try_cast(stop_lat AS DOUBLE)))) / 0.0018)::BIGINT AS x, try_cast(stop_lat AS DOUBLE) AS lat, try_cast(stop_lon AS DOUBLE) AS lon FROM stops WHERE try_cast(stop_lat AS DOUBLE) IS NOT NULL""")
        con.execute("CREATE TABLE calls AS SELECT trip_id, route_id, y, x, any_value(stop_name) AS stop_name, any_value(lat) AS lat, any_value(lon) AS lon, count(*) AS n FROM stop_times JOIN t USING(trip_id) JOIN place USING(stop_id) GROUP BY ALL")
        # only routes with a trip that ends; parts of a route that share no place count separately
        ending = f"route_id IN (SELECT route_id FROM t WHERE december > 0 AND last <= DATE '{LAST}')"
        above = {}
        def top(k):
            while above.setdefault(k, k) != k:
                above[k] = above[above[k]]; k = above[k]
            return k
        for r, a, b, c, e in con.execute(f"SELECT DISTINCT route_id, f.y, f.x, c.y, c.x FROM (SELECT trip_id, min(y * 10000000 + x) AS k, arg_min(y, y * 10000000 + x) AS y, arg_min(x, y * 10000000 + x) AS x FROM calls WHERE {ending} GROUP BY trip_id) f JOIN calls c USING(trip_id)").fetchall():
            above[top((r, a, b))] = top((r, c, e))
        con.execute("CREATE TABLE part (route_id VARCHAR, y BIGINT, x BIGINT, part INT)")
        number = {}
        if above:
            fill(con, scratch, "part", [(*k, number.setdefault(top(k), len(number))) for k in list(above)])
        con.execute("CREATE TABLE trip_part AS SELECT DISTINCT trip_id, part FROM calls JOIN part USING(route_id, y, x)")
        con.execute(f"""CREATE TABLE gone AS SELECT part, any_value(route_id) AS route_id, count(*) FILTER (december > 0) AS trips, sum(december) AS runs, min(first) AS first, max(last) AS last
                        FROM trip_part JOIN t USING(trip_id) GROUP BY part HAVING max(last) <= DATE '{LAST}' AND sum(december) > 0""")
        con.execute("""CREATE TABLE gone_calls AS SELECT part, y, x, any_value(stop_name) AS stop_name, any_value(lat) AS lat, any_value(lon) AS lon, sum(n * december) AS n FROM calls JOIN trip_part USING(trip_id) JOIN gone USING(part) JOIN t USING(trip_id) GROUP BY part, y, x""")
        con.execute("CREATE TABLE at_place AS SELECT y, x, sum(n * december) AS december, sum(n * january) AS january, avg(lat) AS lat, avg(lon) AS lon FROM calls JOIN t USING(trip_id) GROUP BY y, x")
        # places of the ended lines with no January service within 500 m (looked for in the squares around; squares are about 200 m)
        con.execute("""CREATE TABLE alone AS WITH g AS (SELECT DISTINCT a.y, a.x, a.lat, a.lon FROM at_place a JOIN gone_calls USING(y, x)), around AS (SELECT * FROM range(-3, 4) dy(dy), range(-4, 5) dx(dx))
                       SELECT y, x FROM g EXCEPT SELECT g.y, g.x FROM g, around JOIN at_place b ON b.y = g.y + dy AND b.x = g.x + dx
                       WHERE b.january > 0 AND sqrt(((b.lat - g.lat) * 111200) ** 2 + ((b.lon - g.lon) * 111200 * cos(radians(g.lat))) ** 2) <= 500""")
        found = con.execute("""WITH g AS (SELECT y, x, sum(n) AS n FROM gone_calls GROUP BY y, x),
              s AS (SELECT y, x, least(1, greatest(0, (december - january) / nullif(g.n, 0))) AS lost, january FROM at_place JOIN g USING(y, x))
              SELECT coalesce(agency_name, '(no name)'), coalesce(nullif(route_short_name, ''), route_long_name, '?'), coalesce(route_type, ''), trips, runs, count(*) AS stops, count(*) FILTER (s.january = 0) AS empty,
                     sum(c.n * lost) / nullif(sum(c.n), 0) AS share, first, last, arg_max(stop_name, c.n), arg_max(lat, c.n), arg_max(lon, c.n), split_part(gone.route_id, ':', 1), count(alone.y)
              FROM gone JOIN gone_calls c USING(part) JOIN s USING(y, x) LEFT JOIN alone ON alone.y = c.y AND alone.x = c.x JOIN routes USING(route_id) LEFT JOIN (SELECT agency_id, any_value(agency_name) AS agency_name FROM agency GROUP BY agency_id) a ON a.agency_id = routes.agency_id
              GROUP BY ALL ORDER BY runs DESC""").fetchall()
        single = {str(i): r[0] for i in range(len(paths)) for r in con.execute(f"SELECT any_value(agency_name) FROM agency WHERE agency_name IS NOT NULL AND (agency_id LIKE '{i}:%' OR agency_id IS NULL) HAVING count(*) = 1").fetchall()}
        starts = {str(i): min((min(d) for s, d in days.items() if s.startswith(f"{i}:")), default=NEW) for i in range(len(paths))}
        companies = collections.defaultdict(list); replaced = 0
        for r in found:
            if (r[7] or 0) >= .5 or everything:
                companies[single.get(r[13], r[0]) if r[0] == "(no name)" else r[0]].append(r)
            else:
                replaced += 1
        shown = [r for v in companies.values() for r in v]
        print(f"compared: 14 to 20 December with {JANUARY[week][0]} to {JANUARY[week][1]}")
        print(f"{len(shown)} lines end without a successor, {sum(r[4] for r in shown):.0f} trips in that week, at {len(companies)} companies; {replaced} more end and are replaced")
        for name, lines in sorted(companies.items(), key=lambda v: -sum(r[4] for r in v[1])):
            print(f"\n{name}: {len(lines)} lines, {sum(r[4] for r in lines):.0f} trips in the week, {sum(r[6] for r in lines)} places without any trip in January, {sum(r[14] for r in lines)} with nothing within 500 m")
            for _, line, kind, trips, runs, stops, empty, share, first, last, stop, y, x, file, alone in lines:
                marks = (["new in December"] if first > NEW and starts[file] <= NEW - datetime.timedelta(14) else []) + (["in place of trains"] if any(w in line.upper() for w in ("SEV", "BUS TIL TOG", "ERSATZ", "RAIL REPLACEMENT", "NAD")) else [])
                print(f"  {line[:40]} (type {kind}): {runs:.0f} trips a week, {stops} places, {empty} of them empty in January, {alone} with nothing within 500 m, lost {share or 0:.0%}, last day {last}; most calls at {stop} {y:.3f},{x:.3f}" + (f"  [{', '.join(marks)}]" if marks else ""))


if __name__ == "__main__":
    if len(sys.argv) < 2 or sys.argv[1].startswith("-h"):
        sys.exit(__doc__)
    main([a for a in sys.argv[1:] if a != "--all"], "--all" in sys.argv)
