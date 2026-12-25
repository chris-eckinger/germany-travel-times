"""Towns and cities of the background map (OpenFreeMap, OpenMapTiles, data from OpenStreetMap) as one small file, for "13 km north of Banbury":
    python3 -I towns.py FOLDER_OF_SQUARES towns.json        FOLDER_OF_SQUARES: the squares of zoom 9 that summit_names.py keeps ("9-x-y")
towns.json: { cities: [name, ...], at: [latitude, longitude in thousandths of a degree, one after the other as steps], towns: ..., atTowns: ... }"""
import sys, os, json, re, math
source = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'summit_names.py')).read(); scope = {'math': math}
exec(source[source.index('def fields(b):'):source.index('# How far a name reaches')], scope)       # fields, packed, places
found = {}
for f in os.listdir(sys.argv[1]):
    m = re.fullmatch(r'9-(\d+)-(\d+)', f)
    if not m: continue
    for kind, rank, name, a, o in scope['places'](open(os.path.join(sys.argv[1], f), 'rb').read(), 9, int(m[1]), int(m[2])):
        if kind in ('city', 'town'): found[(name, round(a, 2), round(o, 2))] = (kind, name, round(a * 1000), round(o * 1000))
out = {}; near = lambda one, others, km: any(abs(one[2] - v[2]) * .1112 < km and math.hypot((one[2] - v[2]) * .1112, (one[3] - v[3]) * .1112 * math.cos(math.radians(one[2] / 1000))) < km for v in others)
cities = [v for v in found.values() if v[0] == 'city']; found = {k: v for k, v in found.items() if v[0] == 'city' or not near(v, cities, 25)}      # nearer than that, the city is named anyway
for kind, key in (('city', 'cities'), ('town', 'towns')):
    rows = sorted({v for v in found.values() if v[0] == kind}, key=lambda v: (v[2] // 250, v[3])); steps = []; last = (0, 0)
    for _, _, a, o in rows: steps += [a - last[0], o - last[1]]; last = (a, o)
    out[key] = {'names': [r[1] for r in rows], 'steps': steps}
json.dump(out, open(sys.argv[2], 'w'), ensure_ascii=False, separators=(',', ':'))
import gzip; b = open(sys.argv[2], 'rb').read(); print(len(out['cities']['names']), 'cities', len(out['towns']['names']), 'towns', len(b), 'bytes,', len(gzip.compress(b)), 'packed'); print(out['cities']['names'][:12], out['towns']['names'][2000:2012])
