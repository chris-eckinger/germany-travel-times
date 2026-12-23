"""The outline of a country out of a map extract, as WKB: outline.py <file.osm.pbf> <number of the country's relation> <result.wkb>"""
import sys,osmium as o
from shapely.geometry import LineString
from shapely.ops import polygonize,unary_union
f,r,out=sys.argv[1],int(sys.argv[2]),sys.argv[3]
ways={m.ref for x in o.FileProcessor(f,o.osm.RELATION).with_filter(o.filter.IdFilter([r])) for m in x.members if m.type=='w' and m.role in('outer','')}
W={x.id:[n.ref for n in x.nodes] for x in o.FileProcessor(f,o.osm.WAY).with_filter(o.filter.IdFilter(ways))}
P={n.id:(n.lon,n.lat) for n in o.FileProcessor(f,o.osm.NODE).with_filter(o.filter.IdFilter({n for w in W.values() for n in w}))}
A=unary_union(list(polygonize(unary_union([LineString([P[n] for n in w if n in P]) for w in W.values()])))).simplify(.0005);open(out,'wb').write(A.wkb);print('ways',len(ways),'found',len(W),'square degrees',round(A.area,2))
