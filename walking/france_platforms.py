"""The numbers of the railway platforms on the map: one row [latitude, longitude, number] per stopping place of trains.

  python3 -I walking/france_platforms.py <openstreetmap.osm.pbf> <platforms.json>

The French timetables name no platforms, but the size of a station, and with it the change time, is counted from them.
"""
import json
import sys

import osmium

rows = []
for node in osmium.FileProcessor(sys.argv[1], osmium.osm.NODE).with_filter(osmium.filter.TagFilter(("railway", "stop"), ("public_transport", "stop_position"))):
    tags = dict(node.tags)
    number = tags.get("ref") or tags.get("local_ref")
    if number and tags.get("train") == "yes" and len(number) <= 4:
        rows.append([round(node.lat, 6), round(node.lon, 6), number])
json.dump(rows, open(sys.argv[2], "w"))
print(f"{len(rows):,} stopping places with a number")
