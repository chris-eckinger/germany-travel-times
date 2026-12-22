"""Puts the finished files of France into the repository and writes the list of sources into the notes.

  python3 -I prep/france_pack.py <data/france> <output folder> <countries/france.md>

<output> gets the layout package_countries.py reads (built, tiles, work/land.geojson), plus for the joining with neighbours the joined
timetable of our four days as parquet (joining/, the tables of load_feed.py; france_unpack.py turns them back into feed.duckdb).
"""
import glob
import json
import os
import shutil
import sys

import duckdb

data, output, notes = sys.argv[1:4]
LARGEST, KINDS = 90_000_000, ["weekday", "friday", "saturday", "sunday"]
LICENCES = {"lov2": "Licence Ouverte 2.0", "fr-lo": "Licence Ouverte", "odc-odbl": "ODbL 1.0", "mobility-licence": "Licence Mobilités", "notspecified": "not named in the catalogue"}
shutil.rmtree(output, ignore_errors=True)
for folder in ("built", "tiles", "work", "joining"):
    os.makedirs(f"{output}/{folder}")
for path in [f"{data}/built/{name}.bin" for name in ("stations", "change-times", *(f"service-day-{kind}" for kind in KINDS))]:
    shutil.copy(path, f"{output}/built/")
for path in glob.glob(f"{data}/tiles/*"):
    shutil.copy(path, f"{output}/tiles/")
land = json.load(open(f"{data}/work/land.geojson"))
rounded = lambda value: [rounded(part) for part in value] if isinstance(value[0], (list, tuple)) else [round(value[0], 6), round(value[1], 6)]
land["geometry"]["coordinates"] = rounded(land["geometry"]["coordinates"])
json.dump(land, open(f"{output}/work/land.geojson", "w"), separators=(",", ":"))
connection = duckdb.connect(f"{data}/work/feed.duckdb", read_only=True)
connection.execute("PRAGMA memory_limit='5GB'; PRAGMA threads=2")
pack = lambda query, name: connection.execute(f"COPY ({query}) TO '{output}/joining/{name}.parquet' (FORMAT parquet, COMPRESSION zstd, COMPRESSION_LEVEL 15, ROW_GROUP_SIZE 1000000)")
connection.execute("CREATE TEMP TABLE t AS SELECT *, row_number() OVER (ORDER BY route_id, trip_id)::INTEGER AS number FROM trips; CREATE TEMP TABLE s AS SELECT *, row_number() OVER (ORDER BY stop_id)::INTEGER AS number FROM stops")
pack("SELECT number, trip_id, route_id FROM t ORDER BY number", "trips")
pack("SELECT number, stop_id, stop_name, stop_lat, stop_lon, parent_station FROM s ORDER BY number", "stops")
pack("SELECT * FROM routes ORDER BY route_id", "routes")
pack("SELECT * FROM agency ORDER BY agency_id", "agency")
pack("SELECT t.number AS trip, a.date FROM active a JOIN t USING(service_id) ORDER BY ALL", "active")
# times as differences to the event before pack to a fraction
pack("""SELECT t.number AS trip, s.number AS stop, e.stop_sequence::SMALLINT AS place, (e.arrival_seconds - coalesce(lag(e.departure_seconds) OVER w, 0))::INTEGER AS ride, (e.departure_seconds-e.arrival_seconds)::INTEGER AS dwell, e.can_board, e.can_alight
        FROM stop_times e JOIN t USING(trip_id) JOIN s USING(stop_id) WINDOW w AS (PARTITION BY e.trip_id ORDER BY e.stop_sequence) ORDER BY 1, 3""", "stop_times")

report = json.load(open(f"{data}/work/sources.json", encoding="utf-8"))
clean = lambda text: " ".join((text or "").replace("|", "/").split())
lines = ["| File | Network | Publisher | Licence | Updated | Mon–Thu | Fri | Sat | Sun | Dates other than 7–10 Jan |", "|---|---|---|---|---|---|---|---|---|---|"]
used = [entry for entry in report["files"] if any(entry["used"].values())]
for entry in used:
    other = [f"{kind} {date[6:]}.{date[4:6]}." for (kind, date), main in zip(entry["dates"].items(), KINDS) if date not in ("20270107", "20270108", "20270109", "20270110")]
    lines.append(f"| {entry['file']} | [{clean(entry['dataset_title'])}]({entry['page']}) | {clean(entry['publisher'])} | {LICENCES.get(entry['licence'], entry['licence'])} | {(entry['updated'] or '')[:10]} | " + " | ".join(f"{entry['used'][kind]:,}" for kind in KINDS) + f" | {', '.join(other)} |")
gone = ["| File | Network | Area | Why |", "|---|---|---|---|"] + [f"| {number} | [{clean(entry['dataset_title'])}]({entry['page']}) | {clean(', '.join(entry['area'] or []))[:80]} | {entry['reason']} |" for number, entry in report["left_out"].items() if entry["page"]]
missing = [entry for entry in json.load(open(f"{data}/raw/feeds/index.json")) if not os.path.exists(f"{data}/raw/feeds/{entry['resource']}/feed.zip")]
lacking = ["| File | Network | Area |", "|---|---|---|"] + [f"| {entry['resource']} | [{clean(entry['dataset_title'])}]({entry['page']}) | {clean(', '.join(entry['area'] or []))[:80]} |" for entry in missing]
text = open(notes, encoding="utf-8").read()
for name, table in (("sources", lines), ("left out", gone), ("missing", lacking)):
    start, end = f"<!-- {name}: written by prep/france_pack.py -->", f"<!-- end of {name} -->"
    before, rest = text.split(start)
    text = before + start + "\n" + "\n".join(table) + "\n" + end + rest.split(end)[1]
open(notes, "w", encoding="utf-8").write(text)
total = 0
for path in sorted(glob.glob(f"{output}/**/*", recursive=True)):
    if os.path.isfile(path):
        size = os.path.getsize(path)
        assert size <= LARGEST, path
        total += size
        print(f"{size:>12,}  {path}")
print(f"{total / 1e6:.1f} MB; {len(used)} files used, {len(report['left_out'])} left out, {len(missing)} not received")
