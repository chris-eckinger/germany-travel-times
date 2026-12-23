"""Load the unzipped timetable feed into a DuckDB file.

Usage: python3 -I prep/load_feed.py <feed_folder> <database_file> <temporary_folder> [<version>]
       python3 -I prep/load_feed.py <name>=<feed_folder>,<name>=<feed_folder>,... <database_file> <temporary_folder> [<version>]

The second form reads the files of several operators into one database. All ids then begin with "<name>:", so that
the same id in two files stays two things.

<version> names the feed where it has no feed_info.txt (neighbouring countries).

Creates the tables agency, routes, trips, stops, calendar, calendar_dates, feed_info,
stop_times (clock times as seconds) and active (which service runs on which date,
for every date the feed covers).
"""
import os
import sys
import time

import duckdb

feed_folder, database_file, temporary_folder = sys.argv[1:4]
version = sys.argv[4] if len(sys.argv) > 4 else None
started = time.time()
connection = duckdb.connect(database_file)
connection.execute(f"PRAGMA memory_limit='{os.environ.get('PREP_MEMORY', '5GB')}'")
connection.execute("PRAGMA threads=2")
connection.execute(f"PRAGMA temp_directory='{temporary_folder}'")
connection.execute("PRAGMA preserve_insertion_order=false")

# (prefix of the ids, folder); one feed alone keeps its ids
feeds = [(name + ":", folder) for name, folder in (entry.split("=", 1) for entry in feed_folder.split(","))] if "=" in feed_folder else [("", feed_folder)]
IDENTIFIERS = {"agency_id", "route_id", "trip_id", "service_id", "stop_id", "parent_station"}

# stated, never guessed: with a # in a trip number the database took the rest of the line for a comment, and stop times vanished
FORMAT = """delim=',', quote='"', escape='"', comment=''"""


def table_of(prefix, folder, name):
    """SELECT over one file of one feed, with the prefix before every id."""
    source = f"read_csv('{folder}/{name}.txt', header=true, all_varchar=true, {FORMAT})"
    if not prefix:
        return f"SELECT * FROM {source}"
    columns = [row[0] for row in connection.execute(f"DESCRIBE SELECT * FROM {source}").fetchall()]
    changed = ", ".join(f"'{prefix}' || nullif({column}, '') AS {column}" for column in columns if column in IDENTIFIERS)
    return f"SELECT * REPLACE ({changed}) FROM {source}" if changed else f"SELECT * FROM {source}"


EMPTY = {"calendar": "SELECT " + ", ".join(f"''::VARCHAR AS {column}" for column in ("service_id", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday", "start_date", "end_date")) + " WHERE false",
         "calendar_dates": "SELECT ''::VARCHAR AS service_id, ''::VARCHAR AS date, ''::VARCHAR AS exception_type WHERE false"}
for name in ["agency", "routes", "trips", "stops", "calendar", "calendar_dates", "feed_info"]:
    present = [(prefix, folder) for prefix, folder in feeds if os.path.exists(f"{folder}/{name}.txt")]
    if name == "feed_info" and (len(feeds) > 1 or not present):
        connection.execute("CREATE OR REPLACE TABLE feed_info AS SELECT ? AS feed_version, '' AS feed_publisher_name", [version])
        continue
    parts = [table_of(prefix, folder, name) for prefix, folder in present] or [EMPTY[name]]
    connection.execute(f"CREATE OR REPLACE TABLE {name} AS " + " UNION ALL BY NAME ".join(parts))
    print(name, connection.execute(f"SELECT count(*) FROM {name}").fetchone()[0], "rows", flush=True)


def seconds(column):
    return (
        f"(split_part({column},':',1)::INTEGER*3600 + split_part({column},':',2)::INTEGER*60"
        f" + split_part({column},':',3)::INTEGER)"
    )


def may_use(folder, column):
    """"pickup_type" and "drop_off_type" may be missing in a file (Slovenia): then everybody may get on and off at every stop."""
    with open(f"{folder}/stop_times.txt", encoding="utf-8-sig") as file:
        present = [name.strip().strip('"') for name in file.readline().split(",")]
    return f"coalesce({column},'0') <> '1'" if column in present else "true"


connection.execute("CREATE OR REPLACE TABLE stop_times AS " + " UNION ALL ".join(
    f"""
SELECT '{prefix}' || trip_id AS trip_id, '{prefix}' || stop_id AS stop_id, stop_sequence::INTEGER AS stop_sequence,
       {seconds('arrival_time')} AS arrival_seconds, {seconds('departure_time')} AS departure_seconds,
       {may_use(folder, 'pickup_type')} AS can_board, {may_use(folder, 'drop_off_type')} AS can_alight
FROM read_csv('{folder}/stop_times.txt', header=true, all_varchar=true, {FORMAT})
""" for prefix, folder in feeds)
)
print("stop_times", connection.execute("SELECT count(*) FROM stop_times").fetchone()[0], "rows",
      round(time.time() - started), "s", flush=True)

first_date, last_date = connection.execute(
    """SELECT min(d), max(d) FROM (SELECT start_date AS d FROM calendar UNION ALL SELECT end_date FROM calendar
       UNION ALL SELECT date FROM calendar_dates WHERE exception_type = '1')"""
).fetchone()
connection.execute(
    f"""
CREATE OR REPLACE TABLE dates AS
SELECT strftime(d, '%Y%m%d') AS date, dayofweek(d) AS day_of_week
FROM generate_series(strptime('{first_date}', '%Y%m%d'), strptime('{last_date}', '%Y%m%d'), INTERVAL 1 DAY) t(d)
"""
)
connection.execute(
    """
CREATE OR REPLACE TABLE active AS
WITH regular AS (
  SELECT d.date, c.service_id FROM dates d JOIN calendar c
    ON d.date BETWEEN c.start_date AND c.end_date
   AND ((d.day_of_week=1 AND c.monday='1') OR (d.day_of_week=2 AND c.tuesday='1') OR (d.day_of_week=3 AND c.wednesday='1')
     OR (d.day_of_week=4 AND c.thursday='1') OR (d.day_of_week=5 AND c.friday='1') OR (d.day_of_week=6 AND c.saturday='1')
     OR (d.day_of_week=0 AND c.sunday='1'))
), removed AS (SELECT date, service_id FROM calendar_dates WHERE exception_type='2'),
added AS (SELECT date, service_id FROM calendar_dates WHERE exception_type='1')
SELECT * FROM regular WHERE (date, service_id) NOT IN (SELECT date, service_id FROM removed)
UNION SELECT * FROM added WHERE date IN (SELECT date FROM dates)
"""
)
print("feed version:", connection.execute("SELECT feed_version FROM feed_info").fetchone()[0])
print("calendar covers:", first_date, "to", last_date)
print("done in", round(time.time() - started), "s")
