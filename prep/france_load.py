"""Brings one timetable file into a common form, so that several hundred of them can be compared and joined.

  python3 -I prep/france_load.py <feeds folder> <output folder> [<resource id> ...]

Runs four files at a time. Per file <output>/<id>/: stops, routes, trips, active (service, date), times (parquet) and
counts.json (trips per date). Times are seconds. What the many publishers do differently is settled here:
  - stop events without a time get one between their neighbours (by distance travelled where given, else evenly);
  - frequencies.txt is written out as single trips;
  - trips that only have a time window (demand services without a timetable) have no times and drop out;
  - a file whose agency.txt names a zone with another clock (Trenitalia France: UTC) is put on the French clock;
  - a file without calendar.txt or without calendar_dates.txt is fine; extended route types become the basic ones.
Read as untrusted data: only the tables named here are unpacked, each into a new folder that is removed afterwards.
"""
import concurrent.futures
import datetime
import json
import os
import shutil
import subprocess
import sys
import tempfile
import zipfile
import zoneinfo

FIRST, LAST = "20261130", "20270214"              # the dates looked at
TABLES = {"agency": "agency_id agency_name agency_timezone", "stops": "stop_id stop_name stop_lat stop_lon parent_station location_type",
          "routes": "route_id agency_id route_short_name route_long_name route_type", "trips": "trip_id route_id service_id trip_headsign trip_short_name block_id",
          "stop_times": "trip_id arrival_time departure_time stop_id stop_sequence pickup_type drop_off_type shape_dist_traveled",
          "calendar": "service_id monday tuesday wednesday thursday friday saturday sunday start_date end_date",
          "calendar_dates": "service_id date exception_type", "frequencies": "trip_id start_time end_time headway_secs",
          "transfers": "from_stop_id to_stop_id transfer_type min_transfer_time from_route_id to_route_id from_trip_id to_trip_id"}


def load(source, output):
    import duckdb

    os.makedirs(output, exist_ok=True)
    folder = tempfile.mkdtemp(dir=output)
    connection = duckdb.connect(f"{folder}/work.duckdb")
    connection.execute("PRAGMA memory_limit='2500MB'; PRAGMA threads=1; PRAGMA preserve_insertion_order=false")
    connection.execute(f"PRAGMA temp_directory='{folder}/spill'")
    with zipfile.ZipFile(source) as archive:
        members = {}
        for name in archive.namelist():
            base = os.path.basename(name).lower()
            if base.endswith(".txt") and base[:-4] in TABLES and (base not in members or len(name) < len(members[base])):
                members[base] = name
        for table, columns in TABLES.items():
            path = f"{folder}/{table}.txt"
            have = []
            if f"{table}.txt" in members:
                with archive.open(members[f"{table}.txt"]) as inside, open(path, "wb") as outside:
                    first = inside.readline()
                    encoding = "utf-8"
                    outside.write(first.removeprefix(b"\xef\xbb\xbf"))
                    shutil.copyfileobj(inside, outside, 1 << 20)
                try:
                    with open(path, encoding="utf-8") as handle:
                        while handle.read(1 << 22):
                            pass
                except UnicodeDecodeError:
                    encoding = "latin-1"
                    with open(path, encoding="latin-1") as handle, open(path + "8", "w", encoding="utf-8") as target:
                        shutil.copyfileobj(handle, target, 1 << 20)
                    os.replace(path + "8", path)
                header = first.decode("utf-8-sig" if encoding == "utf-8" else encoding).strip()
                if header:
                    options = "header=true, all_varchar=true, delim=',', quote='\"', escape='\"', null_padding=true, strict_mode=false, parallel=false"
                    connection.execute(f"CREATE VIEW raw_{table} AS SELECT * FROM read_csv('{path}', {options})")
                    found = {row[0].strip().lower(): row[0] for row in connection.execute(f"DESCRIBE raw_{table}").fetchall()}
                    have = [column for column in columns.split() if column in found]
            fields = ", ".join(f"nullif(trim(\"{found[column]}\"), '') AS {column}" if column in have else f"NULL::VARCHAR AS {column}" for column in columns.split())
            connection.execute(f"CREATE TABLE {table} AS SELECT {fields} " + (f"FROM raw_{table}" if have else "WHERE false"))
    seconds = lambda column: f"(split_part({column},':',1)::INTEGER*3600 + split_part({column},':',2)::INTEGER*60 + coalesce(try_cast(split_part({column},':',3) AS DOUBLE)::INTEGER,0))"
    connection.execute(f"""CREATE TABLE dates AS SELECT strftime(d,'%Y%m%d') AS date, dayofweek(d) AS day FROM generate_series(DATE '{FIRST[:4]}-{FIRST[4:6]}-{FIRST[6:]}', DATE '{LAST[:4]}-{LAST[4:6]}-{LAST[6:]}', INTERVAL 1 DAY) t(d);
        CREATE TABLE active AS SELECT DISTINCT service_id, date FROM (
          SELECT c.service_id, d.date FROM dates d JOIN calendar c ON d.date BETWEEN c.start_date AND c.end_date
             AND ((day=1 AND monday='1') OR (day=2 AND tuesday='1') OR (day=3 AND wednesday='1') OR (day=4 AND thursday='1') OR (day=5 AND friday='1') OR (day=6 AND saturday='1') OR (day=0 AND sunday='1'))
             WHERE NOT EXISTS (SELECT 1 FROM calendar_dates x WHERE x.service_id=c.service_id AND x.date=d.date AND x.exception_type='2')
          UNION ALL SELECT service_id, date FROM calendar_dates WHERE exception_type='1' AND date BETWEEN '{FIRST}' AND '{LAST}');
        CREATE TABLE used AS SELECT DISTINCT trip_id FROM trips SEMI JOIN active USING(service_id);
        CREATE TABLE events AS SELECT trip_id, stop_id, stop_sequence::INTEGER AS place, {seconds('arrival_time')} AS arrival, {seconds('departure_time')} AS departure,
             coalesce(pickup_type,'0') AS pickup, coalesce(drop_off_type,'0') AS dropoff, try_cast(shape_dist_traveled AS DOUBLE) AS way FROM stop_times SEMI JOIN used USING(trip_id)""")
    zones = [row[0] for row in connection.execute("SELECT DISTINCT agency_timezone FROM agency WHERE agency_timezone IS NOT NULL").fetchall()]
    noons = [datetime.datetime.strptime(day, "%Y%m%d").replace(hour=12, tzinfo=datetime.timezone.utc) for day in (FIRST, LAST)]
    ahead = {int((noon.astimezone(zoneinfo.ZoneInfo("Europe/Paris")).utcoffset() - noon.astimezone(zoneinfo.ZoneInfo(zone)).utcoffset()).total_seconds()) for zone in zones for noon in noons} or {0}
    assert len(ahead) == 1, f"several clocks in one file: {zones}"
    shift = ahead.pop()                                              # one number for all dates looked at, none of which is in summer time
    if shift:                                                        # a trip past midnight keeps its date and gets times over 24:00; one before 0:00 would need the day before
        assert shift > 0
        connection.execute(f"UPDATE events SET arrival=arrival+{shift}, departure=departure+{shift}")
    connection.execute("UPDATE events SET arrival=coalesce(arrival,departure), departure=coalesce(departure,arrival) WHERE arrival IS NULL OR departure IS NULL")
    # times in between: by the way travelled if both ends have one, else by the number of stops
    connection.execute("""CREATE TABLE times AS WITH n AS (SELECT *, row_number() OVER w AS nr FROM events WINDOW w AS (PARTITION BY trip_id ORDER BY place)),
        b AS (SELECT *, last_value(CASE WHEN departure IS NOT NULL THEN nr END IGNORE NULLS) OVER before AS nr0, last_value(departure IGNORE NULLS) OVER before AS t0, last_value(CASE WHEN departure IS NOT NULL THEN way END IGNORE NULLS) OVER before AS w0,
                 first_value(CASE WHEN arrival IS NOT NULL THEN nr END IGNORE NULLS) OVER after AS nr1, first_value(arrival IGNORE NULLS) OVER after AS t1, first_value(CASE WHEN arrival IS NOT NULL THEN way END IGNORE NULLS) OVER after AS w1
              FROM n WINDOW before AS (PARTITION BY trip_id ORDER BY nr ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW), after AS (PARTITION BY trip_id ORDER BY nr ROWS BETWEEN CURRENT ROW AND UNBOUNDED FOLLOWING)),
        c AS (SELECT *, CASE WHEN arrival IS NOT NULL THEN NULL WHEN t0 IS NULL OR t1 IS NULL THEN NULL
                 WHEN w1 > w0 AND way BETWEEN w0 AND w1 THEN (t0 + (t1-t0)*(way-w0)/(w1-w0))::INTEGER ELSE (t0 + (t1-t0)*(nr-nr0)/(nr1-nr0))::INTEGER END AS between_time FROM b)
        SELECT trip_id, place, stop_id, coalesce(arrival,between_time) AS arrival, coalesce(departure,between_time) AS departure, pickup, dropoff, arrival IS NULL AS estimated FROM c
        WHERE coalesce(arrival,between_time) IS NOT NULL""")
    connection.execute("""CREATE TABLE trips_out AS SELECT t.* FROM trips t SEMI JOIN times USING(trip_id) SEMI JOIN active USING(service_id)""")
    repeated = connection.execute("SELECT count(DISTINCT trip_id) FROM frequencies SEMI JOIN trips_out USING(trip_id)").fetchone()[0]
    if repeated:
        connection.execute(f"""CREATE TABLE runs AS SELECT trip_id, unnest(generate_series({seconds('start_time')}, {seconds('end_time')}-1, greatest(headway_secs::INTEGER,30))) AS start FROM frequencies WHERE headway_secs::INTEGER > 0;
            CREATE TABLE copies AS SELECT DISTINCT trip_id, start, trip_id||'~'||start AS new_id FROM runs SEMI JOIN trips_out USING(trip_id);
            CREATE TABLE begins AS SELECT trip_id, min(departure) AS zero FROM times GROUP BY trip_id;
            INSERT INTO times SELECT new_id, place, stop_id, arrival-zero+start, departure-zero+start, pickup, dropoff, estimated FROM times JOIN copies USING(trip_id) JOIN begins USING(trip_id);
            INSERT INTO trips_out SELECT new_id, route_id, service_id, trip_headsign, trip_short_name, NULL FROM trips_out JOIN copies USING(trip_id);
            DELETE FROM times WHERE trip_id IN (SELECT trip_id FROM copies); DELETE FROM trips_out WHERE trip_id IN (SELECT trip_id FROM copies)""")
    connection.execute("""CREATE TABLE routes_out AS SELECT r.route_id, coalesce(a.agency_name, (SELECT any_value(agency_name) FROM agency), '') AS operator, coalesce(route_short_name,'') AS line, coalesce(route_long_name,'') AS line_name,
        CASE WHEN kind BETWEEN 100 AND 117 THEN 2 WHEN kind BETWEEN 200 AND 299 THEN 3 WHEN kind BETWEEN 300 AND 399 THEN 2 WHEN kind BETWEEN 400 AND 404 THEN 1 WHEN kind=405 THEN 12 WHEN kind BETWEEN 700 AND 899 THEN 3 WHEN kind BETWEEN 900 AND 999 THEN 0
             WHEN kind BETWEEN 1000 AND 1099 OR kind=1200 THEN 4 WHEN kind BETWEEN 1300 AND 1399 THEN 6 WHEN kind=1400 THEN 7 WHEN kind BETWEEN 1500 AND 1799 THEN 3 WHEN kind BETWEEN 1100 AND 1199 THEN 1100 ELSE kind END AS route_type, kind AS route_type_original
        FROM (SELECT *, coalesce(try_cast(route_type AS INTEGER),3) AS kind FROM routes) r LEFT JOIN agency a USING(agency_id)""")
    for table, query in {"stops": "SELECT * FROM stops", "routes": "SELECT * FROM routes_out", "trips": "SELECT * FROM trips_out", "times": "SELECT * FROM times ORDER BY trip_id, place",
                         "active": "SELECT * FROM active SEMI JOIN trips_out USING(service_id)", "transfers": "SELECT * FROM transfers"}.items():
        connection.execute(f"COPY ({query}) TO '{output}/{table}.parquet' (FORMAT parquet, COMPRESSION zstd)")
    counts = dict(connection.execute("SELECT date, count(*) FROM trips_out JOIN active USING(service_id) GROUP BY date ORDER BY date").fetchall())
    stops = connection.execute("""SELECT count(DISTINCT stop_id), min(try_cast(stop_lat AS DOUBLE)), max(try_cast(stop_lat AS DOUBLE)), min(try_cast(stop_lon AS DOUBLE)), max(try_cast(stop_lon AS DOUBLE)) FROM stops SEMI JOIN times USING(stop_id)""").fetchone()
    estimated = connection.execute("SELECT count(*) FILTER (WHERE estimated), count(*), count(*) FILTER (WHERE pickup='2') FROM times").fetchone()
    json.dump({"clock_shift": shift, "trips_by_date": counts, "stops": stops[0], "bounds": stops[1:], "times_estimated": estimated[0], "times": estimated[1], "times_on_request": estimated[2], "repeated_trips": repeated}, open(f"{output}/counts.json", "w"))
    connection.close()
    shutil.rmtree(folder)


if __name__ == "__main__":
    if sys.argv[1] == "one":
        load(sys.argv[2], sys.argv[3])
        sys.exit()
    feeds, target, *only = sys.argv[1:]
    wanted = [name for name in (only or sorted(os.listdir(feeds), key=lambda n: -os.path.getsize(f"{feeds}/{n}/feed.zip") if os.path.exists(f"{feeds}/{n}/feed.zip") else 0)) if os.path.exists(f"{feeds}/{name}/feed.zip") and not os.path.exists(f"{target}/{name}/counts.json")]

    def run(name):
        shutil.rmtree(f"{target}/{name}", ignore_errors=True)
        done = subprocess.run([sys.executable, "-I", os.path.abspath(__file__), "one", f"{feeds}/{name}/feed.zip", f"{target}/{name}"], capture_output=True, text=True)
        return name, done.returncode, done.stderr.strip().splitlines()[-1][:300] if done.stderr.strip() else ""

    with concurrent.futures.ThreadPoolExecutor(4) as pool:
        results = list(pool.map(run, wanted))
    print(f"{len(results)} files read, {sum(code == 0 for _, code, _ in results)} without an error")
    for name, code, message in results:
        if code:
            print(name, message)
