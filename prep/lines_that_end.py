"""Lines that stop at the end of the year in a timetable file (GTFS) without a successor, although they probably go on.

  python3 lines_that_end.py FILE [FILE ...] [--all] [--days=20261219-20261222,20270109-20270112]        FILE: a GTFS zip or an unpacked folder. Needs duckdb.

Files that serve the same area belong in one call: a successor may stand in another file. A line is listed when
  - it runs in the week of 14 to 20 December 2026,
  - it has no trip after 6 January 2027,
  - its stops lose their buses: at least half of its calls have no replacement in January by any line, or
  - for at least half of its trips no single January trip has 60% of their places at about the same time (within an hour). This finds lines whose
    stops keep other buses, as in a town, although nobody can make the same journey any more. (--all lists the others too.)
"Line" is a route of the file; parts of a route that share no stop (line 1 of ten towns under one route) count separately.
"lost" compares all calls at a place (squares of about 200 m) in the December week with the fullest January week, and gives the share of the line's calls
that is missing. "nothing within 500 m": places where no line of these files stops within 500 m in January; the most serious gaps. Marks: "new in December": began after 24 November although the file goes back further, perhaps a Christmas service;
"in place of trains": the name looks like a replacement service. Both usually must NOT be carried on.
"run on": the same bus goes on under another line or without a number; carrying it on would show it twice.
Lines of which at least 80% of the trips run on are only counted (--all lists them).
--days: the days to compare, first and last, December and then January, for a file that has no ordinary week in December (Germany).
A timetable with far fewer trips on 15 and 16 December than on 23 December begins too late; then 22 and 23 December, or the 23rd alone, are used, and the output says so.
The list is a question, not an answer: look at the operator's page before a line is carried on. It does not see lines that keep a few trips
(prep/thinned_lines.py does), nor trips given only as a frequency beyond the first one (frequencies.txt; said when present).
"""
import collections, csv, datetime, os, sys, tempfile, zipfile
import duckdb

D = datetime.date
DECEMBER, LAST, NEW = (D(2026, 12, 14), D(2026, 12, 20)), D(2027, 1, 6), D(2026, 11, 24)
JANUARY = [(D(2027, 1, d), D(2027, 1, d + 6)) for d in (7, 11, 18, 25)]
# files that begin later: Tuesday and Wednesday, 22 and 23 December, or the Wednesday alone, against the same days of the week in January
WEDNESDAYS = [D(2027, 1, 13), D(2027, 1, 20), D(2027, 1, 27), D(2027, 2, 3)]
CHOICES = [(DECEMBER, JANUARY, "in the week"), ((D(2026, 12, 22), D(2026, 12, 23)), [(w - datetime.timedelta(1), w) for w in WEDNESDAYS], "on the two days"),
           ((D(2026, 12, 23), D(2026, 12, 23)), [(w, w) for w in WEDNESDAYS], "on the day")]
FEWER, SAME_BUS, SAME_TIME, SAME_JOURNEY, JOURNEY_TIME = 0.7, 0.6, 15 * 60, 0.6, 60 * 60
CHOSEN = None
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
               "stop_times": ("trip_id", "stop_id", "arrival_time", "departure_time"), "calendar": ("service_id", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday", "start_date", "end_date"),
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
        con = duckdb.connect(os.path.join(scratch, "work.duckdb"), config={"memory_limit": os.environ.get("PREP_MEMORY", "5GB"), "threads": 2}); load(con, paths, scratch)
        days = {s: d for s, d in running_days(con).items() if d}
        inside = lambda d, week: sum(week[0] <= x <= week[1] for x in d)
        con.execute("CREATE TABLE services (service_id VARCHAR, first DATE, last DATE, december INT, january0 INT, january1 INT, january2 INT, january3 INT)")
        trips_of = dict(con.execute("SELECT service_id, count(*) FROM trips GROUP BY service_id").fetchall())
        def begins(prefix):                              # 0: the week of 14 December will do; 1: 22 and 23 December; 2: the 23rd alone
            on = [sum(trips_of.get(s, 0) for s, x in days.items() if s.startswith(prefix) and D(2026, 12, d) in x) for d in (15, 16, 22, 23)]
            return (0 if min(on[:2]) >= FEWER * on[3] else 1 if on[2] >= FEWER * on[3] else 2), on
        late, on = begins("") if not CHOSEN else (0, [])
        december, januaries, span = CHOSEN or CHOICES[late]
        for number in range(0 if CHOSEN else len(paths)):
            need, mine = begins(f"{number}:")
            if not any(mine):
                print(f"WARNING: file {number} has no trip on 15, 16, 22 or 23 December; its lines cannot be judged")
            elif need > late:
                print(f"WARNING: file {number} begins too late for the days compared here (trips on 15, 16, 22 and 23 December: {', '.join(map(str, mine))}); run it once more alone")
        if late:
            print(f"NOTE: trips on 15, 16, 22 and 23 December: {', '.join(map(str, on))}. The timetable begins too late for the week of 14 December, so {' and '.join(str(d) for d in sorted(set(december)))} "
                  "is compared with the same days of the week in January. Lines that ended earlier are missing here, and a holiday timetable may already apply.")
        rows = [(s, min(d), max(d), inside(d, december), *(inside(d, w) for w in januaries)) for s, d in days.items()]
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
        # does the same bus run on under another name? a January trip that calls at half or more of the trip's places within 15 minutes
        seconds = "coalesce(nullif(departure_time, ''), nullif(arrival_time, ''))"
        con.execute(f"""CREATE TABLE timed AS SELECT trip_id, y, x, min(split_part({seconds}, ':', 1)::INT * 3600 + split_part({seconds}, ':', 2)::INT * 60) AS clock FROM stop_times JOIN place USING(stop_id)
                        JOIN t USING(trip_id) WHERE {seconds} IS NOT NULL AND (y, x) IN (SELECT (y, x) FROM gone_calls) AND (january > 0 OR trip_id IN (SELECT trip_id FROM trip_part JOIN gone USING(part))) GROUP BY ALL""")
        con.execute(f"""CREATE TABLE runs_on AS WITH ended AS (SELECT trip_id, part, y, x, clock, count(*) OVER (PARTITION BY trip_id) AS places FROM timed JOIN trip_part USING(trip_id) JOIN gone USING(part) JOIN t USING(trip_id) WHERE december > 0),
              pairs AS (SELECT e.part, e.trip_id, o.trip_id AS other, any_value(places) AS places, count(*) AS same FROM ended e JOIN timed o ON o.y = e.y AND o.x = e.x AND abs(o.clock - e.clock) <= {SAME_TIME}
                        JOIN t ON t.trip_id = o.trip_id AND t.january > 0 GROUP BY ALL HAVING count(*) >= greatest(2, {SAME_BUS} * any_value(places)))
              SELECT part, trip_id, arg_max(other, same) AS other FROM pairs GROUP BY part, trip_id""")
        con.execute(f"""CREATE TABLE journeys AS WITH ended AS (SELECT trip_id, part, y, x, clock, count(*) OVER (PARTITION BY trip_id) AS places FROM timed JOIN trip_part USING(trip_id) JOIN gone USING(part) JOIN t USING(trip_id) WHERE december > 0),
              pairs AS (SELECT e.part, e.trip_id, o.trip_id AS other, any_value(places) AS places, count(*) AS same FROM ended e JOIN timed o ON o.y = e.y AND o.x = e.x AND abs(o.clock - e.clock) <= {JOURNEY_TIME}
                        JOIN t ON t.trip_id = o.trip_id AND t.january > 0 GROUP BY ALL HAVING count(*) >= greatest(2, {SAME_JOURNEY} * any_value(places)))
              SELECT part, count(DISTINCT trip_id) AS n FROM pairs GROUP BY part""")
        kept = dict(con.execute("SELECT part, n FROM journeys").fetchall())
        again = {part: (n, name) for part, n, name in con.execute("""SELECT part, count(*), mode(coalesce(nullif(route_short_name, ''), nullif(route_long_name, ''), 'without a number'))
                                                                    FROM runs_on JOIN trips ON trips.trip_id = other JOIN routes USING(route_id) GROUP BY part""").fetchall()}
        found = con.execute("""WITH g AS (SELECT y, x, sum(n) AS n FROM gone_calls GROUP BY y, x),
              s AS (SELECT y, x, least(1, greatest(0, (december - january) / nullif(g.n, 0))) AS lost, january FROM at_place JOIN g USING(y, x))
              SELECT coalesce(agency_name, '(no name)'), coalesce(nullif(route_short_name, ''), route_long_name, '?'), coalesce(route_type, ''), trips, runs, count(*) AS stops, count(*) FILTER (s.january = 0) AS empty,
                     sum(c.n * lost) / nullif(sum(c.n), 0) AS share, first, last, arg_max(stop_name, c.n), arg_max(lat, c.n), arg_max(lon, c.n), split_part(gone.route_id, ':', 1), count(alone.y), gone.part
              FROM gone JOIN gone_calls c USING(part) JOIN s USING(y, x) LEFT JOIN alone ON alone.y = c.y AND alone.x = c.x JOIN routes USING(route_id) LEFT JOIN (SELECT agency_id, any_value(agency_name) AS agency_name FROM agency GROUP BY agency_id) a ON a.agency_id = routes.agency_id
              GROUP BY ALL ORDER BY runs DESC""").fetchall()
        single = {str(i): r[0] for i in range(len(paths)) for r in con.execute(f"SELECT any_value(agency_name) FROM agency WHERE agency_name IS NOT NULL AND (agency_id LIKE '{i}:%' OR agency_id IS NULL) HAVING count(*) = 1").fetchall()}
        starts = {str(i): min((min(d) for s, d in days.items() if s.startswith(f"{i}:")), default=NEW) for i in range(len(paths))}
        companies = collections.defaultdict(list); replaced = renamed = 0
        for r in found:
            if r[15] in again and again[r[15]][0] >= .8 * r[3] and not everything:
                renamed += 1
            elif (r[7] or 0) >= .5 or kept.get(r[15], 0) < .5 * r[3] or everything:
                companies[single.get(r[13], r[0]) if r[0] == "(no name)" else r[0]].append(r)
            else:
                replaced += 1
        shown = [r for v in companies.values() for r in v]
        print(f"compared: {december[0]} to {december[1]} with {januaries[week][0]} to {januaries[week][1]}")
        print(f"{len(shown)} lines end without a successor, {sum(r[4] for r in shown):.0f} trips {span}, at {len(companies)} companies; {replaced} more end and are replaced, {renamed} run on under another line at about the same times")
        for name, lines in sorted(companies.items(), key=lambda v: -sum(r[4] for r in v[1])):
            print(f"\n{name}: {len(lines)} lines, {sum(r[4] for r in lines):.0f} trips {span}, {sum(r[6] for r in lines)} places without any trip in January, {sum(r[14] for r in lines)} with nothing within 500 m")
            for _, line, kind, trips, runs, stops, empty, share, first, last, stop, y, x, file, alone, part in lines:
                marks = (["new in December"] if not late and first > NEW and starts[file] <= NEW - datetime.timedelta(14) else []) + (["in place of trains"] if any(w in line.upper() for w in ("SEV", "BUS TIL TOG", "ERSATZ", "RAIL REPLACEMENT", "NAD")) else [])
                if part in again:
                    marks.append(f"{again[part][0]} of {trips} trips run on in January within 15 minutes, mostly as line {again[part][1][:40]}: do NOT carry these on")
                if (share or 0) < .5 and kept.get(part, 0) < .5 * trips:
                    marks.append(f"other buses stop there, but only {kept.get(part, 0)} of {trips} trips have a single January trip like them")
                print(f"  {line[:40]} (type {kind}): {runs:.0f} trips {span}, {stops} places, {empty} of them empty in January, {alone} with nothing within 500 m, lost {share or 0:.0%}, last day {last}; most calls at {stop} {y:.3f},{x:.3f}" + (f"  [{', '.join(marks)}]" if marks else ""))


if __name__ == "__main__":
    if len(sys.argv) < 2 or sys.argv[1].startswith("-h"):
        sys.exit(__doc__)
    for option in (a for a in sys.argv if a.startswith("--days=")):
        spans = [tuple(datetime.datetime.strptime(d, "%Y%m%d").date() for d in part.split("-")) for part in option[7:].split(",")]
        CHOSEN = (spans[0], [spans[1]] * 4, "on these days")
    main([a for a in sys.argv[1:] if a != "--all" and not a.startswith("--days=")], "--all" in sys.argv)
