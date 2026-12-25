"""Every town and village the page can list, web/alltowns.json: loaded only when somebody opens the list of towns.
And the circles that say which town a tile belongs to, web/townareas.json: loaded only when somebody uses the filter "Size of town or city" (townareas.js holds the rule).

  python3 -I prototype/all_towns.py <cities500.txt> <admin1CodesASCII.txt> <homes.bin> <districts.txt>      (from the repository folder; needs numpy)

The towns of web/listtowns.json under the names they have there, and every place of the GeoNames file "cities500" in the page's countries
(https://download.geonames.org/export/dump/cities500.zip, CC BY 4.0) that is not among them yet. No smallest size of our own: the source holds places from 500 people and seats of municipalities of any size. Parts of a town are left out as in list_towns.py.
<homes.bin>: the residents of all tiles as the page has them, three 64-bit numbers each (latitude, longitude, people); made by prototype/homes.mjs.
<districts.txt>: the lines with the code PPLX (a part of a town) of the country files, https://download.geonames.org/export/dump/DE.zip and so on.
Written per town: the inhabited tile nearest to its point (the middle of a town can be a park or a square where nobody lives; none within 1.5 km: left out), its people (GeoNames, three digits; 0: not known), the people within 1 km of its point (three digits; town_tiles.mjs, to be run afterwards, puts the count of the filter "People within 1 km" in its place), and for a name that occurs more than once its region."""
import collections, json, math, pathlib, sys, unicodedata
import numpy
here = pathlib.Path(__file__).resolve().parent; web = here.parent / "web"
source, regions, homes, districts = sys.argv[1:5]
COUNTRIES = {"DE": "Germany", "LU": "Luxembourg", "NL": "Netherlands", "DK": "Denmark", "BE": "Belgium", "CZ": "Czechia", "SK": "Slovakia", "SI": "Slovenia", "IE": "Ireland", "FI": "Finland", "EE": "Estonia", "LV": "Latvia", "LT": "Lithuania", "SE": "Sweden",
             "NO": "Norway", "CY": "Cyprus", "IT": "Italy", "GB": "Great Britain", "FR": "France", "ES": "Spain", "RO": "Romania", "IS": "Iceland"}
NOT_A_TOWN = {"PPLX", "PPLH", "PPLQ", "PPLW", "PPLCH", "PPLR", "STLMT"}
CITY, SAME_NAME_KM, SAME_PLACE_KM, PEOPLE_PER_KM2, NEARBY_KM = 50000, 10, 1.2, 2500, 1
bare = lambda name: "".join(letter for letter in unicodedata.normalize("NFKD", name).lower() if letter.isalnum())
threeDigits = lambda number: int(float("%.3g" % number))
def kilometres(one, other): return math.hypot((one[0] - other[0]) * 0.1112, (one[1] - other[1]) * 0.1112 * math.cos(math.radians(one[0] / 1000)))

codesOf, partsLeftOut = {}, []
towns, cells = [], collections.defaultdict(list)          # a town: [people, name, north, east, country, region]
def add(town): towns.append(town); cells[town[2] // 200, town[3] // 300].append(town)
def near(north, east): return [town for row in range(north // 200 - 1, north // 200 + 2) for column in range(east // 300 - 1, east // 300 + 2) for town in cells[row, column]]
for held in json.loads((web / "listtowns.json").read_text()).values():
    north = east = 0
    for number, name in enumerate(held["names"]): north += held["steps"][2 * number]; east += held["steps"][2 * number + 1]; add([0, name, north, east, "", ""])
places = []
for line in open(source, encoding="utf-8"):
    field = line.rstrip("\n").split("\t")
    if field[6] == "P" and field[7] not in NOT_A_TOWN and field[8] in COUNTRIES: places.append((int(field[14]), field[1], round(float(field[4]) * 1000), round(float(field[5]) * 1000), {bare(name) for name in [field[1], field[2], *field[3].split(",")]} - {""}, field[8], [code for code in field[10:14] if code]))
places.sort(key=lambda one: -one[0]); large = collections.defaultdict(list); parts = 0; before = len(towns); given = set()
for people, name, north, east, names, country, codes in places:
    if people >= CITY and (len(codes) > 1 or country == "CZ"): large[country].append((people, (north, east), codes))
    around = near(north, east); region = codes[0] if codes else ""
    # A village a kilometre from a town is a place of its own: only the same name makes them one, or a town of the first list that has no number yet at that very spot.
    same = [town for town in around if bare(town[1]) in names and kilometres((north, east), town[2:4]) < SAME_NAME_KM and id(town) not in given]
    if not same: same = [town for town in around if id(town) not in given and not town[0] and not town[4] and kilometres((north, east), town[2:4]) < SAME_PLACE_KM and people >= 5000]
    if same:
        nearest = min(same, key=lambda town: kilometres((north, east), town[2:4])); nearest[0], nearest[4], nearest[5] = people, country, region; codesOf[id(nearest)] = codes; given.add(id(nearest)); continue
    if any(bare(town[1]) in names and kilometres((north, east), town[2:4]) < SAME_PLACE_KM for town in around): continue      # the same place entered twice
    if country == "IT" and region != "17": continue
    if any(people * 3 <= one[0] and codes[:len(one[2])] == one[2] and kilometres((north, east), one[1]) < math.sqrt(one[0] / PEOPLE_PER_KM2 / math.pi) for one in large[country]): parts += 1; partsLeftOut.append((people, north, east, country, codes)); continue
    if country == "RO": name = name.translate(str.maketrans("şţŞŢ", "șțȘȚ"))
    town = [people, name, north, east, country, region]; codesOf[id(town)] = codes; add(town); given.add(id(town))
# The people within a kilometre: the middles of the tiles lie sorted by fields of 0.05 degrees.
home = numpy.fromfile(homes).reshape(-1, 3); field = numpy.floor(home[:, 0] / 0.05).astype(int) * 10000 + numpy.floor((home[:, 1] + 30) / 0.05).astype(int); order = numpy.argsort(field, kind="stable"); home, field = home[order], field[order]
def around(north, east, reach):          # the tiles within so many kilometres, and how far each is
    wide = 111.2 * math.cos(math.radians(north)); every = []
    for row in range(math.floor((north - reach / 111.2) / 0.05), math.floor((north + reach / 111.2) / 0.05) + 1):
        first, last = (numpy.searchsorted(field, row * 10000 + math.floor((east + side * reach / wide + 30) / 0.05), side="left" if side < 0 else "right") for side in (-1, 1)); found = home[first:last]
        far = numpy.hypot((found[:, 0] - north) * 111.2, (found[:, 1] - east) * wide); every.append(numpy.column_stack([found, far])[far <= reach])
    return numpy.concatenate(every)
# The point of the source is the middle of a town, and stays: the busiest quarter is often kilometres away (London, Berlin). Only a point where hardly anybody lives, less than a tenth of the
# people at the most lived-in spot of the town, moves to that spot (Salzgitter lies on a field between its quarters).
FEW, moved = 0.1, []
def livedIn(town):
    north, east = town[2] / 1000, town[3] / 1000; wide = 111.2 * math.cos(math.radians(north)); reach = max(1, math.sqrt(town[0] / 1000 / math.pi)); tiles = around(north, east, reach + NEARBY_KM); inside = numpy.flatnonzero(tiles[:, 3] <= reach)
    if not len(inside): return
    if len(inside) > 250: inside = inside[numpy.argsort(-tiles[inside, 2])[:250]]
    y, x = (tiles[:, 0] - north) * 111.2, (tiles[:, 1] - east) * wide; near = [tiles[(x - x[at]) ** 2 + (y - y[at]) ** 2 <= NEARBY_KM ** 2, 2].sum() for at in inside]; most = int(numpy.argmax(near))
    if tiles[tiles[:, 3] <= NEARBY_KM, 2].sum() < FEW * near[most]: town[2], town[3] = (round(tiles[inside[most], at] * 1000) for at in (0, 1)); moved.append((town[0], town[1]))
for town in towns: livedIn(town)
nowhere = []
for town in towns:
    tiles = around(town[2] / 1000, town[3] / 1000, 1.5)
    if not len(tiles): nowhere.append(town[1]); town.append(None); continue
    town.append(threeDigits(tiles[tiles[:, 3] <= NEARBY_KM, 2].sum())); best = tiles[tiles[:, 3].argmin()]; town[2], town[3] = round(best[0] * 1000), round(best[1] * 1000)
towns = sorted((town for town in towns if town[6] is not None), key=lambda town: (town[2] // 250, town[3]))
nameOfRegion = {code: name for code, name, *_ in (line.rstrip("\n").split("\t") for line in open(regions, encoding="utf-8"))}
often = {name for name, count in collections.Counter(town[1] for town in towns).items() if count > 1}
regionNames, ofRegion, steps, north, east = [""], [], [], 0, 0
for town in towns:
    steps += [town[2] - north, town[3] - east]; north, east = town[2:4]
    said = ", ".join(filter(None, [nameOfRegion.get(town[4] + "." + town[5], ""), COUNTRIES.get(town[4], "")])) if town[1] in often else ""
    if said not in regionNames: regionNames.append(said)
    ofRegion.append(regionNames.index(said))
answer = {"names": [town[1] for town in towns], "steps": steps, "people": [threeDigits(town[0]) for town in towns], "nearby": [town[6] for town in towns], "regions": regionNames, "ofRegion": ofRegion}
(web / "alltowns.json").write_text(json.dumps(answer, ensure_ascii=False, separators=(",", ":")))
print(before, "towns before,", len(towns), "now;", sum(not town[0] for town in towns), "without a number;", parts, "parts of towns left out;", len(often), "names more than once,", len(regionNames), "regions;", len(nowhere), "without an inhabited tile near:", nowhere[:8], len(moved), "moved to where people live:", sorted(moved, reverse=True)[:12])

# ---- the circles ----------------------------------------------------------------------------------------------------------
# How large a town counts: its own people, or those of the largest city it has grown together with. Grown together: on a grid of 200 m inhabited land (500 people per km² around a cell)
# leads from one to the other, gaps up to about 1 km such as a river closed, and the town is near enough: 0.7 of the radius the city would have at 1,000 people per km², and 1.5 km more.
# So Bad Vilbel, Offenbach and Saint-Denis count as the city; Potsdam, Hanau and Ludwigsburg do not, and the Ruhr does not become one.
from scipy import ndimage, spatial
CELL, INHABITED, GAP, NEAR, MORE_KM, LEAST_CITY = 0.2, 500, 2, 0.7, 1.5, 1000
def grownTogether(places):          # places: [people, name, north, east, ...]; for each the number of the city it joined, or -1
    joined = [-1] * len(places); tree = spatial.cKDTree([(place[2] * 0.1112, place[3] * 0.06) for place in places]); near = numpy.ogrid[-GAP:GAP + 1, -GAP:GAP + 1]; disk = near[0] ** 2 + near[1] ** 2 <= GAP * GAP + 1
    for city in sorted(range(len(places)), key=lambda at: -places[at][0]):
        people, north, east = places[city][0], places[city][2] / 1000, places[city][3] / 1000
        if people < LEAST_CITY: break
        reach = NEAR * math.sqrt(people / 1000 / math.pi) + MORE_KM; wide = 111.2 * math.cos(math.radians(north)); half = reach + 1; width = int(2 * half / CELL) + 1
        others = [at for at in tree.query_ball_point((north * 111.2, east * 60), reach * 1.8) if joined[at] < 0 and places[at][0] < people and math.hypot((places[at][2] / 1000 - north) * 111.2, (places[at][3] / 1000 - east) * wide) <= reach]
        if not others: continue
        tiles = around(north, east, half * 1.4); row = numpy.floor(((tiles[:, 0] - north) * 111.2 + half) / CELL).astype(int); column = numpy.floor(((tiles[:, 1] - east) * wide + half) / CELL).astype(int); fits = (row >= 0) & (column >= 0) & (row < width) & (column < width)
        grid = numpy.bincount(row[fits] * width + column[fits], tiles[fits, 2], width * width).reshape(width, width); land = ndimage.label(ndimage.binary_dilation(ndimage.uniform_filter(grid, 3, mode="constant") / CELL ** 2 >= INHABITED, disk), numpy.ones((3, 3)))[0]
        def landAt(at, beside=2):
            row, column = int(((places[at][2] / 1000 - north) * 111.2 + half) / CELL), int(((places[at][3] / 1000 - east) * wide + half) / CELL); found = land[max(0, row - beside):row + beside + 1, max(0, column - beside):column + beside + 1]; found = found[found > 0]
            return int(numpy.bincount(found).argmax()) if len(found) else 0
        own = landAt(city) or landAt(city, int(reach / CELL / 2))
        for at in others:
            if own and landAt(at) == own: joined[at] = city
    for at in range(len(places)):          # joined to a town that has itself joined a larger one
        while joined[at] >= 0 and joined[joined[at]] >= 0: joined[at] = joined[joined[at]]
    return joined
# As large as it must be for the people of the town to live in it, never thinner than 1,000 people per km², in tenths of a kilometre.
SIZES = [500, 1000, 2000, 5000, 10000, 20000, 50000, 100000, 200000, 500000, 1000000]          # townSizes in web/settings.js
BEYOND, INNER, LEAST_KM, DISTRICT_KM, FAR = 1.3, 0.4, 0.4, 0.7, 2.5
def radiusOf(people, north, east):
    most = max(1, math.sqrt(people / 1000 / math.pi)); tiles = around(north, east, most); tiles = tiles[tiles[:, 3].argsort()]; sums = tiles[:, 2].cumsum(); at = numpy.searchsorted(sums, people)
    return max(LEAST_KM, tiles[at, 3] if at < len(sums) else most)
tenths = lambda kilometres: max(1, round(kilometres * 10))
sizeOf = lambda people: sum(threeDigits(people) >= step for step in SIZES)
people = [town for town in towns if town[0]]; joined = grownTogether(people)
circles = [(town[2], town[3], number, tenths(radiusOf(town[0], town[2] / 1000, town[3] / 1000)), town) for number, town in enumerate(people)]
fields = collections.defaultdict(list)
for circle in circles: fields[circle[4][4], circle[0] // 200, circle[1] // 300].append(circle)
reached = collections.defaultdict(list)          # the circles that touch a field of 0.05 x 0.1 degrees
for circle in circles:
    high = BEYOND * circle[3] / 10 / 0.1112; wide = high / math.cos(math.radians(circle[0] / 1000))
    for row in range(int(circle[0] - high) // 50, int(circle[0] + high) // 50 + 1):
        for column in range(int(circle[1] - wide) // 100, int(circle[1] + wide) // 100 + 1): reached[row, column].append(circle)
# A district gets a circle of its own only if its middle would not be in its town. Its town: the largest of the same administrative unit, three times as large, not further than 2.5 radii.
known, extra = 0, []
lines = [(int(field[14]), round(float(field[4]) * 1000), round(float(field[5]) * 1000), field[8], [code for code in field[10:14] if code]) for field in (line.rstrip("\n").split("\t") for line in open(districts, encoding="utf-8")) if field[8] in COUNTRIES and (field[8] != "IT" or field[10] == "17")]
for size, north, east, country, codes in lines + partsLeftOut:
    best = None
    for row in (-1, 0, 1):
        for column in (-1, 0, 1):
            for circle in fields[country, north // 200 + row, east // 300 + column]:
                town = circle[4]; own = codesOf.get(id(town), [])
                if not own or town[0] < max(3 * size, 3000) or codes[:len(own)] != own or (len(own) < 2 and country != "CZ") or kilometres((north, east), circle[:2]) > FAR * circle[3] / 10: continue
                if best is None or (len(own), town[0]) > best[0]: best = ((len(own), town[0]), circle)
    if best is None: continue
    known += 1; near = [(kilometres((north, east), circle[:2]) / (circle[3] / 10), id(circle[4])) for circle in reached[north // 50, east // 100]]; deepest = min(near, default=(9, 0))
    if deepest[1] != id(best[1][4]) or deepest[0] >= BEYOND: extra.append((north, east, best[1][2], tenths(radiusOf(size, north / 1000, east / 1000) if size else DISTRICT_KM)))
extra.sort(key=lambda one: (one[0] // 250, one[1])); steps, north, east = [], 0, 0; every = [circle[:4] for circle in circles] + extra
for circle in every: steps += [int(circle[0] - north), int(circle[1] - east)]; north, east = circle[:2]
(web / "townareas.json").write_text(json.dumps({"steps": steps, "sizes": [sizeOf(people[number if joined[number] < 0 else joined[number]][0]) for number in range(len(people))], "radii": [circle[3] for circle in every], "districtOf": [circle[2] for circle in extra], "joined": [part for number, city in enumerate(joined) if city >= 0 for part in (number, city)]}, separators=(",", ":")))
print(sum(city >= 0 for city in joined), "towns count as a larger city;", len(circles), "circles of towns,", known, "districts with a town,", len(extra), "of them with a circle of their own")
