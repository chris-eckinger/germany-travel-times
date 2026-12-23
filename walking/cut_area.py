"""Cuts one area out of an OpenStreetMap extract and puts it into another one, for a small country that the larger extract cuts off.

  python3 -I walking/cut_area.py <extract to complete.osm.pbf> <extract that holds the rest.osm.pbf> <boundary relation> <output.osm.pbf>

The boundary may be spread over both extracts. From the second one come only the ways with a point inside the area (whole, so that paths
reach across the border), the water areas inside it, the boundary, and the nodes of all of these. Needs `pip install osmium shapely`.
"""
import os
import sys

import osmium
import shapely
from shapely.ops import polygonize, unary_union

base, other, relation, output = sys.argv[1], sys.argv[2], int(sys.argv[3]), sys.argv[4]
members, lines = set(), {}
for path in (base, other):
    for thing in osmium.FileProcessor(path, osmium.osm.RELATION).with_filter(osmium.filter.KeyFilter("boundary")):
        if thing.id == relation:
            members |= {member.ref for member in thing.members if member.type == "w"}
for path in (base, other):
    wanted = {}
    for way in osmium.FileProcessor(path, osmium.osm.WAY).with_filter(osmium.filter.IdFilter(members)):
        wanted[way.id] = [node.ref for node in way.nodes]
    needed, places = {node for nodes in wanted.values() for node in nodes}, {}
    for node in osmium.FileProcessor(path, osmium.osm.NODE).with_filter(osmium.filter.IdFilter(needed)):
        places[node.id] = (node.lon, node.lat)
    lines.update({way: shapely.LineString([places[node] for node in nodes]) for way, nodes in wanted.items() if all(node in places for node in nodes)})
pieces = list(polygonize(unary_union(list(lines.values()))))
if not pieces:
    sys.exit(f"STOPPED: the boundary {relation} does not close: {len(lines)} of {len(members)} ways found")
area = unary_union(pieces)
print(f"boundary: {len(lines)} of {len(members)} ways, bounds {', '.join(f'{value:.3f}' for value in area.bounds)}")
shapely.prepare(area)
west, south, east, north = area.bounds
inside = {node.id for node in osmium.FileProcessor(other, osmium.osm.NODE) if west <= node.lon <= east and south <= node.lat <= north and shapely.contains_xy(area, node.lon, node.lat)}
ways, waters = set(members), set()
for way in osmium.FileProcessor(other, osmium.osm.WAY):
    if any(node.ref in inside for node in way.nodes):
        ways.add(way.id)
for thing in osmium.FileProcessor(other, osmium.osm.RELATION).with_filter(osmium.filter.KeyFilter("natural")):
    parts = {member.ref for member in thing.members if member.type == "w"}
    if parts & ways:
        waters.add(thing.id)
        ways |= parts
nodes = set(inside)
for way in osmium.FileProcessor(other, osmium.osm.WAY).with_filter(osmium.filter.IdFilter(ways)):
    nodes |= {node.ref for node in way.nodes}
part = output + ".part.osm.pbf"
with osmium.SimpleWriter(part, overwrite=True) as writer:
    for thing in osmium.FileProcessor(other):
        if thing.id in (nodes if thing.is_node() else ways if thing.is_way() else waters | {relation}):
            writer.add(thing)
print(f"taken over: {len(nodes):,} nodes, {len(ways):,} ways, {os.path.getsize(part):,} bytes")
merged = osmium.MergeInputReader()
for path in (base, part):
    merged.add_file(path)
with osmium.SimpleWriter(output, overwrite=True) as writer:
    merged.apply(writer, simplify=True)
os.remove(part)
print(f"{output}: {os.path.getsize(output):,} bytes")
