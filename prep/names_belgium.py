"""Station names in the language of the place. The Belgian railway and STIB-MIVB give French names everywhere, the others in translations.txt.

Usage: python3 -I prep/names_belgium.py <openstreetmap.osm.pbf> <feed.duckdb> <folder with nmbssncb.zip and stibmivb.zip>

Run after prepare_country.py (which merges platforms by the French names). Railway stations: Dutch in Flanders, both languages in
Brussels, otherwise as they are; the country code behind foreign stations goes. STIB-MIVB: both languages where they differ.
Needs `pip install osmium shapely`.
"""
import csv
import io
import re
import sys
import zipfile

import duckdb
import osmium
import shapely
from shapely.ops import polygonize, unary_union

REGIONS = {"flanders": 53134, "brussels": 54094}               # OpenStreetMap boundary relations
pbf, database, raw_folder = sys.argv[1:4]
railway_zip, stib_zip = f"{raw_folder}/nmbssncb.zip", f"{raw_folder}/stibmivb.zip"


def outlines():
    ways = {name: set() for name in REGIONS}
    for relation in osmium.FileProcessor(pbf, osmium.osm.RELATION):
        for name, number in REGIONS.items():
            if relation.id == number:
                ways[name] = {member.ref for member in relation.members if member.type == "w" and member.role in ("outer", "inner", "")}
    wanted = set().union(*ways.values())
    nodes_of = {way.id: [node.ref for node in way.nodes] for way in osmium.FileProcessor(pbf, osmium.osm.WAY).with_filter(osmium.filter.IdFilter(wanted))}
    needed = {node for nodes in nodes_of.values() for node in nodes}
    places = {node.id: (node.location.lon, node.location.lat) for node in osmium.FileProcessor(pbf, osmium.osm.NODE).with_filter(osmium.filter.IdFilter(needed))}
    for name, members in ways.items():
        lines = [shapely.LineString([places[node] for node in nodes_of[way]]) for way in members if way in nodes_of]
        # Brussels is a hole in Flanders: polygonize gives it as a face of its own, so the hole is taken out again below
        yield name, unary_union(list(polygonize(unary_union(lines))))


def dutch(path):
    with zipfile.ZipFile(path) as archive:
        rows = csv.DictReader(io.TextIOWrapper(archive.open("translations.txt"), "utf-8-sig"))
        return {row["field_value"]: row["translation"] for row in rows if row["table_name"] == "stops" and row["field_name"] == "stop_name" and row["language"] == "nl"}


area = dict(outlines())
print({name: round(shape.area, 3) for name, shape in area.items()})
connection = duckdb.connect(database)
connection.execute("PRAGMA threads=1")
translated, changes, counts = {"sncb": dutch(railway_zip), "stib": dutch(stib_zip)}, [], {"dutch": 0, "both": 0, "code taken off": 0}
for stop, name, latitude, longitude in connection.execute("SELECT stop_id, stop_name, stop_lat::DOUBLE, stop_lon::DOUBLE FROM stops WHERE stop_id LIKE 'sncb:%' OR stop_id LIKE 'stib:%'").fetchall():
    operator, new = stop.split(":", 1)[0], name
    other = translated[operator].get(name, name)
    if other.lower() != name.lower():
        point = shapely.Point(longitude, latitude)
        if operator == "stib" or area["brussels"].contains(point):
            new = f"{name} / {other}"
            counts["both"] += 1
        elif area["flanders"].contains(point):
            new = other
            counts["dutch"] += 1
    plain = re.sub(r" \((AT|DE|FR|LU|NL)\)$", "", new)
    counts["code taken off"] += plain != new
    if plain != name:
        changes.append((plain, stop))
connection.execute("CREATE OR REPLACE TEMP TABLE renamed (name VARCHAR, id VARCHAR)")
connection.execute("INSERT INTO renamed SELECT unnest(?), unnest(?)", [list(column) for column in zip(*changes)])
connection.execute("UPDATE stops SET stop_name = r.name FROM renamed r WHERE r.id = stop_id")
print(counts, changes[::max(1, len(changes) // 15)])
