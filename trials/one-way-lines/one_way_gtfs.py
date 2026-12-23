"""The same question as one_way.py, straight from timetable files (GTFS zip), for any country.

    python3 one_way_gtfs.py YYYYMMDD FILE.zip [FILE.zip ...]      (needs duckdb)

First list: a line runs five or more times one way on that day and never back, although the source has five or more trips back on other days.
"any line" counts trips of all lines of the same file from near the last stop to near the first stop on that day.
Second list (--none adds it): no way back on any day, and no other line of the file does it.
"""
import datetime, os, sys, tempfile, zipfile
import duckdb

LEAST, KM = 5, 3
COLUMNS = {"agency": "agency_id agency_name", "routes": "route_id agency_id route_short_name route_long_name", "trips": "trip_id route_id service_id",
           "stops": "stop_id stop_name stop_lat stop_lon", "stop_times": "trip_id stop_id stop_sequence",
           "calendar": "service_id monday tuesday wednesday thursday friday saturday sunday start_date end_date", "calendar_dates": "service_id date exception_type", "frequencies": "trip_id"}


def load(db, path, scratch):
    with zipfile.ZipFile(path) as z:
        inside = {os.path.basename(n)[:-4]: n for n in z.namelist() if n.endswith(".txt")}
        for name, columns in COLUMNS.items():
            columns = columns.split()
            db.execute(f"create or replace table {name} ({', '.join(c + ' varchar' for c in columns)})")
            if name not in inside or z.getinfo(inside[name]).file_size == 0:
                continue
            target = os.path.join(scratch, name + ".txt")
            with z.open(inside[name]) as a, open(target, "wb") as b:
                while part := a.read(1 << 22):
                    b.write(part)
            source = f"read_csv('{target}', header=true, all_varchar=true, delim=',', quote='\"', escape='\"', null_padding=true, strict_mode=false, ignore_errors=true, parallel=false)"
            there = {r[0].strip().strip("\ufeff").strip('"').lower(): r[0] for r in db.execute(f"describe select * from {source}").fetchall()}
            pick = ", ".join(f'trim("{there[c]}")' if c in there else "null" for c in columns)
            db.execute(f"insert into {name} select {pick} from {source}")
            os.remove(target)


def check(path, day, none):
    d = datetime.datetime.strptime(day, "%Y%m%d")
    with tempfile.TemporaryDirectory(dir=os.environ.get("TMPDIR")) as scratch:
        db = duckdb.connect(os.path.join(scratch, "x.duckdb"))
        db.execute(f"set memory_limit='5GB'; set temp_directory='{scratch}'; set preserve_insertion_order=false")
        load(db, path, scratch)
        db.execute(f"""create table active as
          select service_id from calendar where {d.strftime('%A').lower()} = '1' and '{day}' between start_date and end_date
             and service_id not in (select service_id from calendar_dates where date = '{day}' and exception_type = '2')
          union select service_id from calendar_dates where date = '{day}' and exception_type = '1'""")
        # only services that run on some day from December on count as "in the source"
        db.execute("""create table living as select service_id from calendar where end_date >= '20261201' and '1' in (monday, tuesday, wednesday, thursday, friday, saturday, sunday)
                      union select service_id from calendar_dates where exception_type = '1' and date >= '20261201'""")
        db.execute("""create table place as select stop_id, stop_name, try_cast(stop_lat as double) lat, try_cast(stop_lon as double) lon from stops""")
        db.execute("""create table trip as
          with e as (select trip_id, arg_min(stop_id, stop_sequence::int) a, arg_max(stop_id, stop_sequence::int) b from stop_times group by 1)
          select e.trip_id, r.route_id, coalesce(nullif(r.route_short_name, ''), r.route_long_name, r.route_id) line, coalesce(g.agency_name, '') agency, x.stop_name a_name, y.stop_name b_name,
                 x.lat a_lat, x.lon a_lon, y.lat b_lat, y.lon b_lon, (y.lat - x.lat) * 111.2 dy, (y.lon - x.lon) * 111.3 * cos(radians(x.lat)) dx,
                 t.service_id in (select service_id from active) runs
          from e join trips t using (trip_id) join routes r using (route_id) left join (select agency_id, any_value(agency_name) agency_name from agency group by 1) g on g.agency_id is not distinct from r.agency_id
          join place x on x.stop_id = e.a join place y on y.stop_id = e.b where t.service_id in (select service_id from living)""")
        db.execute("""create table way as with m as (select route_id, arg_max(dx, abs(dx) + abs(dy)) mx, arg_max(dy, abs(dx) + abs(dy)) my from trip group by 1)
          select trip.*, sign(dx * mx + dy * my) side, sqrt(mx * mx + my * my) km from trip join m using (route_id)""")
        rows = db.execute(f"""select route_id, any_value(agency), any_value(line), any_value(km), count(*) filter (side = 1 and runs) p, count(*) filter (side = -1 and runs) q,
            count(*) filter (side = 1) pa, count(*) filter (side = -1) qa from way group by 1 having any_value(km) > {KM} and p + q >= {LEAST}""").fetchall()
        trips = db.execute("select count(*) from trip where runs").fetchone()[0]
        one = sorted((r for r in rows if min(r[4], r[5]) == 0), key=lambda r: -max(r[4], r[5]))
        first, second = [], []
        for route, agency, line, km, p, q, pa, qa in one:
            e = db.execute("select a_name, b_name, a_lat, a_lon, b_lat, b_lon from way where route_id = ? and side = ? and runs group by all order by count(*) desc, a_name limit 1", [route, 1 if p else -1]).fetchone()
            if abs(e[4] - e[2]) < 0.009 and abs(e[5] - e[3]) < 0.014:
                continue
            around = "(select stop_id from place where abs(lat - {}) < 0.009 and abs(lon - {}) < 0.014)"
            other, any_day = db.execute(f"""select count(distinct u.trip_id) filter (u.trip_id in (select trip_id from trip where runs)), count(distinct u.trip_id) from stop_times u join stop_times v on u.trip_id = v.trip_id and u.stop_sequence::int < v.stop_sequence::int
               where u.stop_id in {around.format(e[4], e[5])} and v.stop_id in {around.format(e[2], e[3])} and u.trip_id in (select trip_id from trip)""").fetchone()
            back = qa if p else pa
            if other == 0:        # some files enter each direction as a line of its own
                back = max(back, any_day)
            text = f"  {max(p, q):4} {agency[:30]} | {line[:24]} | {e[0]} -> {e[1]}, {km:.0f} km | any line back: {other} | back on other days: {back}"
            if back >= LEAST:
                first.append((other, text))
            elif other == 0:
                second.append(text)
        freq = db.execute("select count(*) from frequencies").fetchone()[0]
        print(f"{os.path.basename(path)}: {trips} trips on {day}, {len(rows)} lines looked at, {len(one)} one way; way back only on other days: {len(first)}, of these without any other line back: {sum(o == 0 for o, _ in first)};"
              f" no way back at all: {len(second)}" + (f"; {freq} trips by frequency only" if freq else ""), flush=True)
        for _, t in sorted(first, key=lambda r: r[0]):
            print(t)
        if none:
            print("  no way back at all:", *second[:40], sep="\n")


if __name__ == "__main__":
    a = [x for x in sys.argv[1:] if x != "--none"]
    for f in a[1:]:
        try:
            check(f, a[0], "--none" in sys.argv)
        except Exception as e:
            print(f"{os.path.basename(f)}: could not be read: {type(e).__name__} {str(e)[:200]}", flush=True)
