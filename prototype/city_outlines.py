"""The outlines of the cities, web/cities.json, for the city in front of a stop that does not name it ("München, Marienplatz"):
    osmium tags-filter -o admin.osm.pbf europe-latest.osm.pbf r/boundary=administrative       (any extracts that hold the cities)
    python3 -I prototype/city_outlines.py admin.osm.pbf [working folder]
Needs osmium-tool and the Python packages osmium, shapely and numpy. Only for new cities or new boundaries; for new timetables names_by_region.mjs is enough.
For every city of known_towns.json (and "more" of cities_by_hand.json): the municipal boundary that carries its name and holds its middle, cut back
  - by 270 m on every side, so that nothing beyond the boundary is ever inside, whatever is lost by the rounding,
  - to what is nearer to it than to any other town of known_towns.json: a village inside a large municipality keeps its own name,
  - to 9 km around the middle where a municipality has more than 500 square kilometres.
A city without such a boundary is left out: a missing city is better than a wrong one.
From OpenStreetMap: © OpenStreetMap contributors, Open Database License 1.0. The result stays in a file of its own."""
import json, math, pathlib, re, subprocess, sys, tempfile, unicodedata
import numpy as np, osmium, shapely, shapely.affinity, shapely.wkb
CUT_BACK, CORNERS, RURAL_RADIUS, RURAL_AREA = 0.27, 0.19, 9, 500          # km, km, km, square km
here = pathlib.Path(__file__).resolve().parent; web = here.parent / "web"
source = pathlib.Path(sys.argv[1]).resolve(); work = pathlib.Path(sys.argv[2] if len(sys.argv) > 2 else tempfile.mkdtemp())
hand, towns = json.loads((here / "cities_by_hand.json").read_text()), json.loads((here / "known_towns.json").read_text())


def plain(text):
    text = "".join(one for one in unicodedata.normalize("NFD", text.lower()) if not unicodedata.combining(one))
    for one, other in (("ø", "o"), ("æ", "ae"), ("ß", "ss"), ("ł", "l"), ("đ", "d")): text = text.replace(one, other)
    return re.sub(r"[^\w]+", " ", text).strip()


OFFICE = re.compile(r"\b(city of|city and county of|city|greater|stadt|hansestadt|landeshauptstadt|freie und|kreisfreie|gemeente|comune di|commune de|kommun|kommune|municipality of|municipality|municipiul|municipio de|municipio|grad|opcina|opstina|obshtina|hlavni mesto|hlavne mesto|mesto|obec|miasto|gmina|powiat miejski|linn|pilseta|miesto savivaldybe|miesto|savivaldybe|valstspilseta|capitale|concelho de|council|district|borough of|sr|sssr|metropolitan)\b")
def keys(text): bare = re.sub(" +", " ", OFFICE.sub(" ", plain(text))).strip(); return {plain(text), bare, re.sub(r"s$", "", bare)} - {""}
halves = lambda text: re.split(r"\s+[-/]\s+|;", text)
places = lambda kind: (np.array(towns[kind]["steps"]).reshape(-1, 2).cumsum(0) / 1000).tolist()
names, middles = list(towns["cities"]["names"]), places("cities")
for name, middle in hand["more"].items():
    if name not in names: names.append(name); middles.append(middle)
everyName, every = names + towns["towns"]["names"], np.array(middles + places("towns")); none = set(hand["none"])

# 1. The boundaries that carry the name of a city.
wanted = {}
for number, name in enumerate(names):
    for one in [name, *hand["names"].get(name, []), *hand["boundary_names"].get(name, []), *halves(name)]:
        for key in keys(one): wanted.setdefault(key, set()).add(number)
found, joined, joinedNames = {}, {}, {one: name for name, ones in hand["joined"].items() for one in ones}
for relation in osmium.FileProcessor(str(source), osmium.osm.RELATION):
    tags = relation.tags
    if tags.get("boundary") != "administrative" or tags.get("type") not in ("boundary", "multipolygon") or tags.get("admin_level") not in tuple("3456789"): continue
    if tags.get("name") in joinedNames: joined[relation.id] = joinedNames[tags["name"]]
    cities = set()
    for tag in tags:
        if tag.k in ("name", "official_name", "short_name", "alt_name", "int_name") or re.fullmatch(r"name:[a-z]{2}", tag.k):
            for half in halves(tag.v):
                for key in keys(half): cities |= wanted.get(key, set())
    if cities: found[relation.id] = (int(tags["admin_level"]), tags.get("name", ""), sorted(cities), {tag.k: tag.v for tag in tags if tag.k.startswith("name")})

# 2. Their areas.
(work / "ids.txt").write_text("\n".join(f"r{number}" for number in {**found, **joined}))
got = subprocess.run(["osmium", "getid", "-r", "-t", "--overwrite", "--no-progress", "-o", work / "named.osm.pbf", source, "-i", work / "ids.txt"])
if got.returncode > 1: sys.exit("osmium getid did not work")            # 1: a boundary at the edge of the extract is not whole; it gives no area and is left out
areas, writer = {}, osmium.geom.WKBFactory()
for one in osmium.FileProcessor(str(work / "named.osm.pbf")).with_areas():
    if one.is_area() and not one.from_way() and (one.orig_id() in found or one.orig_id() in joined): areas[one.orig_id()] = shapely.make_valid(shapely.wkb.loads(writer.create_multipolygon(one), hex=True))
candidates = {}
for identifier, (level, name, cities, _) in found.items():
    if identifier not in areas: continue
    around = areas[identifier].buffer(0.004)
    for number in cities:
        latitude, longitude = middles[number]
        if around.contains(shapely.Point(longitude, latitude)): candidates.setdefault(number, []).append((level, areas[identifier].area * 111.2 ** 2 * math.cos(math.radians(latitude)), name, identifier))


# The municipal level is 8 nearly everywhere, 7 in Portugal (8 are its parishes); in the north 8 is the built-up town, which is even better.
def boundary_of(number):
    ones, (latitude, longitude) = sorted(candidates.get(number, []), key=lambda one: one[1]), middles[number]
    if names[number] in hand["levels"]: return next((one for one in ones if one[0] == hand["levels"][names[number]]), None)
    isPortugal = longitude < -6.1 and 36.8 < latitude < 42.2 and any(one[0] == 7 for one in ones) and names[number] not in ("Vigo", "Pontevedra", "Ourense")
    for level in (7,) if isPortugal else (8, 7, 6, 5, 4, 9):
        alike = [one for one in ones if one[0] == level]
        if alike: return alike[-1]


# 3. The outlines.
cities, leftOut = [], []
for number, name in enumerate(names):
    boundary = None if name in none else boundary_of(number)
    if not boundary: leftOut.extend([] if name in none else [name]); continue
    (latitude, longitude), (_, size, _, identifier) = middles[number], boundary; narrow = 111.2 * math.cos(math.radians(latitude))
    flat = lambda shape: shapely.affinity.affine_transform(shape, [narrow, 0, 0, 111.2, -longitude * narrow, -latitude * 111.2])
    whole = flat(areas[identifier]).buffer(0)
    for other, city in joined.items():
        if city == name: whole = whole.buffer(0.02).union(flat(areas[other]).buffer(0.02))
    area = whole.intersection(shapely.Point(0, 0).buffer(40 if name in hand["whole"] or size < RURAL_AREA else RURAL_RADIUS))
    others = np.c_[(every[:, 1] - longitude) * narrow, (every[:, 0] - latitude) * 111.2]; distances = np.hypot(*others.T)
    for other in np.where((distances > 0.8) & (distances < 80))[0]:
        if everyName[other] in none or name == "London": continue
        way = others[other] / distances[other]; half = others[other] / 2; across = np.array([-way[1], way[0]]) * 60
        area = area.intersection(shapely.Polygon([half + across, half - across, half - across - way * 90, half + across - way * 90]))
    area = area.buffer(-CUT_BACK).simplify(CORNERS); rings = []
    for part in [area] if area.geom_type == "Polygon" else getattr(area, "geoms", []):
        if part.geom_type != "Polygon" or part.area < 0.6: continue
        for ring in [part.exterior, *(hole for hole in part.interiors if shapely.Polygon(hole).area > 0.15)]:
            corners = np.array(ring.coords)[:-1]; corners = np.round(np.c_[(corners[:, 1] / 111.2 + latitude) * 1000, (corners[:, 0] / narrow + longitude) * 1000]).astype(int)
            corners = corners[np.any(corners != np.roll(corners, 1, 0), 1)]
            if len(corners) > 2: rings.append(np.diff(corners, axis=0, prepend=0).ravel().tolist())
    if not rings: leftOut.append(name); continue
    # The names by which a stop already says its city: as people there write it, in a few more languages, and without "am Main".
    own, tags, others = hand["names"].get(name, [name]), found[identifier][3], []
    for text in [*own, name, *(value for key, value in tags.items() if re.fullmatch(r"name(:(en|de|fr|nl|sv|fi|it|es|ca|eu|gl|cy|ga))?", key))]:
        for half in re.split(r"\s+[-/]\s+|/", text):
            half = re.sub(r"\b(kommun|kommune|gemeente|stadt|city of|region de|grad|linn|municipality|city)\b", "", plain(half)).strip()
            if len(half) > 2 and not any(half.startswith(one) for one in others): others.append(half)
    river = re.search(r" (an der|am|im|in der|upon|\()", own[0]); short = plain(own[0][:river.start()]) if river else ""
    others = [one for one in ([short] if len(short) > 4 else []) + others if not one.startswith(plain(own[0]))]
    others = [one for one in dict.fromkeys(others) if not any(one != other and one.startswith(other) for other in others)]
    cities.append([own[0], others, rings] + ([hand["codes"][own[0]]] if own[0] in hand["codes"] else []))
note = "Outlines of cities, worked out from boundaries in OpenStreetMap. © OpenStreetMap contributors, Open Database License 1.0, https://www.openstreetmap.org/copyright"
(web / "cities.json").write_text(json.dumps({"source": note, "cities": cities}, ensure_ascii=False, separators=(",", ":")))
print(f"{len(cities)} cities, {sum(len(ring) // 2 for city in cities for ring in city[2])} corners; left out: {', '.join(leftOut)}")
