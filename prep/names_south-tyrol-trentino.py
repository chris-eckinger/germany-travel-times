"""Stop names in the languages of the place: both in South Tyrol ("Bozen / Bolzano"), German in Austria, Italian elsewhere.

  python3 -I prep/names_south-tyrol-trentino.py <openstreetmap.osm.pbf (not used)> <feed.duckdb> <folder with sta.zip>

Run after prepare_country.py, which merges platforms by the Italian names. STA gives the German names in translations.txt, by stop and
not for stations, which take the commonest name of their platforms.
"""
import collections
import csv
import io
import sys
import zipfile

import duckdb

database, raw_folder = sys.argv[2:4]
with zipfile.ZipFile(f"{raw_folder}/sta.zip") as archive:
    rows = csv.DictReader(io.TextIOWrapper(archive.open("translations.txt"), "utf-8-sig"))
    german = {"sta:" + row["record_id"]: row["translation"].strip() for row in rows
              if row["table_name"] == "stops" and row["field_name"] == "stop_name" and row["language"] == "de" and row["translation"].strip()}
connection = duckdb.connect(database)
stops = connection.execute("SELECT stop_id, stop_name, parent_station FROM stops WHERE stop_id LIKE 'sta:%' ORDER BY stop_id").fetchall()
of_station = collections.defaultdict(collections.Counter)
for stop, name, station in stops:
    if station and stop in german:
        of_station[station][german[stop]] += 1
changes, counts, missing = [], collections.Counter(), []
for stop, name, station in stops:
    place = stop.lower()
    south_tyrol, austria = "it:22021:" in place, "at:" in place
    if not south_tyrol and not austria:
        continue
    other = german.get(stop) or (max(sorted(of_station[stop]), key=of_station[stop].get) if stop in of_station else None)
    if not other:
        missing.append(name)
        continue
    if "," not in name:                       # the Italian name of a railway station says nothing of a station either
        other = other.removesuffix(", Bahnhof")
    new = other if austria or other.lower() == name.lower() else f"{other} / {name}"
    counts["German only" if austria else "both" if new != other else "the same in both"] += 1
    if new != name:
        changes.append((new, stop))
connection.execute("CREATE OR REPLACE TEMP TABLE renamed (name VARCHAR, id VARCHAR)")
connection.execute("INSERT INTO renamed SELECT unnest(?), unnest(?)", [list(column) for column in zip(*changes)])
connection.execute("UPDATE stops SET stop_name = r.name FROM renamed r WHERE r.id = stop_id")
print(dict(counts), "without a German name:", len(missing), missing[:10], changes[::max(1, len(changes) // 12)])
