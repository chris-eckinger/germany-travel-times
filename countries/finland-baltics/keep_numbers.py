"""Keeps stations and their numbers as before the trips of year_end/ came in: stations that only these trips serve get the last numbers.

  python3 -I countries/finland-baltics/keep_numbers.py aside <database file>                                   before prep/prepare_country.py
  python3 -I countries/finland-baltics/keep_numbers.py back <database file> <country>                          after it
  python3 -I countries/finland-baltics/keep_numbers.py mark <database file>                                    after drop_doubles.py, before german_clock.py
  python3 -I countries/finland-baltics/keep_numbers.py build <database file> <temporary folder> <built folder> [<station-ids.txt>]     instead of prep/build_stations.py

The table year_end also holds the trips that line_days of countries.json adds. station-ids.txt is that of the published build: its stations keep
their numbers, those that came behind the others then as well, and the new ones follow. It stops if a published station would change its number.

Tiles, walks and links name stations by number, and prep/build_stations.py numbers along a curve over the map: one new stop would
move the numbers of all behind it. A new platform would also move the middle of its station, or join two stations into one. So "aside"
hides the stops that only these trips use while platforms are merged; "back" gives each to the nearest station with a platform of the
same name within platforms_metres, and merges the rest among themselves by the same rule. "mark" notes which stations have a trip that is not from year_end/. "build" runs build_stations.py for
the trips from before alone, then adds the others behind them and brings the marks for trains and kinds of day up to date.
"""
import math
import os
import shutil
import subprocess
import sys
from collections import defaultdict

import duckdb
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "..", "prep"))
from container import read_container, write_container
from country_settings import country_settings

BITS = "CASE kind WHEN 'weekday' THEN 1 WHEN 'friday' THEN 2 WHEN 'saturday' THEN 4 ELSE 8 END"
mode, database = sys.argv[1:3]
db = duckdb.connect(database)
db.execute("PRAGMA memory_limit='5GB'")
db.execute("PRAGMA threads=3")
if mode == "aside":
    db.execute("""CREATE OR REPLACE TABLE stops_as_published AS SELECT s.*, s.stop_id IN (SELECT stop_id FROM own) OR s.stop_id IN
        (SELECT p.parent_station FROM own JOIN stops p USING(stop_id) WHERE p.parent_station IS NOT NULL) AS before
        FROM (SELECT * FROM stops) s, (SELECT 1) one""".replace("FROM own", """FROM (SELECT DISTINCT stop_id FROM stop_times JOIN trips t USING(trip_id)
        LEFT JOIN year_end y USING(trip_id) WHERE substr(t.service_id, 3)::INTEGER & ~coalesce(y.kinds, 0) > 0) own"""))
    db.execute("DELETE FROM stops WHERE stop_id IN (SELECT stop_id FROM stops_as_published WHERE NOT before)")
    print(f"{db.execute('SELECT count(*) FROM stops_as_published WHERE NOT before').fetchone()[0]:,} stops that only trips of year_end/ use set aside")
    sys.exit()
if mode == "back":
    limit = country_settings(sys.argv[3])["platforms_metres"]
    station_of = dict(db.execute("SELECT stop_id, coalesce(parent_station, stop_id) FROM stops").fetchall())
    groups, found, own = defaultdict(list), {}, []
    for stop, name, latitude, longitude, parent, before in db.execute("SELECT stop_id, stop_name, stop_lat::DOUBLE, stop_lon::DOUBLE, parent_station, before FROM stops_as_published ORDER BY before DESC, stop_id").fetchall():
        if not parent:
            groups[" ".join((name or "").lower().split())].append((stop, latitude, longitude, before))
        elif not before:
            found[stop] = parent
    metres = lambda a, b: math.hypot((a[1] - b[1]) * 111195, (a[2] - b[2]) * 111195 * math.cos(math.radians(a[1])))
    for members in groups.values():
        loose = []
        for stop in (member for member in members if not member[3]):
            near = min(((metres(stop, other), station_of[other[0]]) for other in members if other[3]), default=(math.inf, None))
            if near[0] <= limit:
                found[stop[0]] = near[1]
            else:
                joined = [station for station in loose if any(metres(stop, other) <= limit for other in station)]
                loose = [station for station in loose if station not in joined] + [sum(joined, []) + [stop]]
        own += loose
    db.execute("INSERT INTO stops SELECT * EXCLUDE (before) FROM stops_as_published WHERE NOT before")
    changes = [(parent, None, None, stop) for stop, parent in found.items()]
    for station in own:
        first = min(member[0] for member in station)
        middle = [str(sum(member[axis] for member in station) / len(station)) for axis in (1, 2)]
        changes += [(None, *middle, first)] + [(first, None, None, member[0]) for member in station if member[0] != first]
    if changes:
        db.executemany("UPDATE stops SET parent_station = ?, stop_lat = coalesce(?, stop_lat), stop_lon = coalesce(?, stop_lon) WHERE stop_id = ?", changes)
    print(f"{len(found):,} of these stops belong to stations that are there already, the others make {len(own):,} stations")
    sys.exit()
if mode == "mark":
    db.execute(f"""CREATE OR REPLACE TABLE stations_before AS SELECT DISTINCT unnest([departure_station_id, arrival_station_id]) AS station_id
        FROM service_day_hops h LEFT JOIN year_end y USING(trip_id) WHERE coalesce(y.kinds, 0) & ({BITS}) = 0""")
    sys.exit()
temporary, built = sys.argv[3:5]
published = open(sys.argv[5], encoding="utf-8").read().splitlines() if len(sys.argv) > 5 else []
assert db.execute("SELECT count(*) FROM year_end WHERE trip_id || '@next' IN (SELECT trip_id FROM service_day_hops)").fetchone()[0] == 0, "a trip of year_end/ starts before 01:00: not provided for"
db.execute("ALTER TABLE service_day_hops RENAME TO every_hop")
db.execute(f"CREATE TABLE service_day_hops AS SELECT h.* FROM every_hop h LEFT JOIN year_end y USING(trip_id) WHERE coalesce(y.kinds, 0) & ({BITS}) = 0")
db.close()
try:
    subprocess.run([sys.executable, "-I", os.path.join(HERE, "..", "..", "prep", "build_stations.py"), database, temporary, built], check=True)
finally:
    db = duckdb.connect(database)
    db.execute("PRAGMA memory_limit='5GB'")
    db.execute("PRAGMA threads=3")
    db.execute("DROP TABLE service_day_hops")
    db.execute("ALTER TABLE every_hop RENAME TO service_day_hops")
db.execute("CREATE TEMP TABLE published (station_id VARCHAR, place INTEGER)")
if published:
    db.executemany("INSERT INTO published VALUES (?, ?)", list(zip(published, range(len(published)))))
shutil.copy(f"{built}/stations.raw.bin", f"{built}/stations-before.raw.bin")      # for keep_walks.py
old = db.execute("SELECT count(*) FROM stations").fetchone()[0]
assert old == db.execute("SELECT count(*) FROM stations_before").fetchone()[0]
db.execute(f"""CREATE TEMP TABLE used AS SELECT station_id, bit_or(bit)::INTEGER AS served_days, bool_or(route_type = 2) AS train_station FROM (
    SELECT unnest([departure_station_id, arrival_station_id]) AS station_id, {BITS} AS bit, route_type FROM service_day_hops) GROUP BY 1""")
db.execute("UPDATE stations SET served_days = u.served_days, train_station = u.train_station FROM used u WHERE u.station_id = stations.station_id")
db.execute(f"""INSERT INTO stations BY NAME SELECT ({old} + row_number() OVER (ORDER BY p.place NULLS LAST, s.stop_lon::DOUBLE, s.stop_lat::DOUBLE, u.station_id) - 1)::INTEGER AS station_index, u.station_id,
    trim(replace(replace(coalesce(s.stop_name, ''), chr(10), ' '), chr(13), ' ')) AS stop_name, s.stop_lat::DOUBLE AS latitude, s.stop_lon::DOUBLE AS longitude, u.train_station, u.served_days
    FROM used u JOIN stops s ON s.stop_id = u.station_id LEFT JOIN published p ON p.station_id = u.station_id WHERE u.station_id NOT IN (SELECT station_id FROM stations)""")
if published:      # published stations first, in their order; one without any trip now stays, as a place where nothing calls
    without = [(place, station) for place, station in enumerate(published) if not db.execute("SELECT count(*) FROM stations WHERE station_id = ?", [station]).fetchone()[0]]
    for place, station in without:
        name, latitude, longitude = db.execute("SELECT stop_name, stop_lat::DOUBLE, stop_lon::DOUBLE FROM stops WHERE stop_id = ? UNION ALL SELECT stop_name, stop_lat::DOUBLE, stop_lon::DOUBLE FROM stops_as_published WHERE stop_id = ?", [station, station]).fetchone()
        db.execute("INSERT INTO stations BY NAME SELECT -1 AS station_index, ? AS station_id, ? AS stop_name, ?::DOUBLE AS latitude, ?::DOUBLE AS longitude, false AS train_station, 0 AS served_days", [station, name, latitude, longitude])
    print(f"published stations without a trip now: {len(without)} {[station for _, station in without[:5]]}")
    db.execute("""CREATE OR REPLACE TABLE stations AS SELECT * REPLACE ((row_number() OVER (ORDER BY place NULLS LAST, station_index) - 1)::INTEGER AS station_index)
        FROM (SELECT s.*, p.place FROM stations s LEFT JOIN published p USING(station_id))""")
    db.execute("ALTER TABLE stations DROP COLUMN place")
db.execute("CREATE OR REPLACE TABLE stations AS SELECT * FROM stations ORDER BY station_index")
rows = db.execute("SELECT * FROM stations ORDER BY station_index").fetchall()
assert [row[0] for row in rows] == list(range(len(rows))) and len(rows) == db.execute("SELECT count(*) FROM used").fetchone()[0] + (len(without) if published else 0)
moved = [(number, station) for number, station in enumerate(published) if number >= len(rows) or rows[number][1] != station]
assert not moved, f"{len(moved)} published stations would change their number, the first: {moved[:3]}"
names = [row[2].encode() if row[2] else b"" for row in rows]
streams = {"latitude_e7": np.round(np.array([row[3] for row in rows]) * 1e7).astype("<i4"), "longitude_e7": np.round(np.array([row[4] for row in rows]) * 1e7).astype("<i4"),
           "train_station": np.array([row[5] for row in rows], dtype="<u1"), "served_days": np.array([row[6] for row in rows], dtype="<u1"),
           "name_offsets": np.r_[0, np.cumsum([len(name) for name in names])].astype("<u4"), "names_utf8": np.frombuffer(b"".join(names), dtype="<u1")}
first = read_container(f"{built}/stations.raw.bin")[1]
assert published or all(np.array_equal(first[name], streams[name][:old]) for name in ("latitude_e7", "longitude_e7"))
for name, packed in (("stations.bin", True), ("stations.raw.bin", False)):
    write_container(f"{built}/{name}", "stations", streams, packed, station_count=len(rows))
with open(f"{built}/station-ids.txt", "w", encoding="utf-8") as handle:
    handle.write("".join(f"{row[1]}\n" for row in rows))
print(f"stations: {len(published) or old:,} as before, {len(rows) - (len(published) or old):,} behind them")
