"""Every town and village the page can list, web/alltowns.json: loaded only when somebody opens the list of towns.

  python3 -I prototype/all_towns.py <cities500.txt> <admin1CodesASCII.txt> <homes.bin>      (from the repository folder; needs numpy)

The towns of web/listtowns.json under the names they have there, and every place of the GeoNames file "cities500" in the page's countries
(https://download.geonames.org/export/dump/cities500.zip, CC BY 4.0) that is not among them yet. No smallest size of our own: the source holds places from 500 people and seats of municipalities of any size. Parts of a town are left out as in list_towns.py.
<homes.bin>: the residents of all tiles as the page has them, three 64-bit numbers each (latitude, longitude, people); made by prototype/homes.mjs.
Written per town: the inhabited tile nearest to its point (the middle of a town can be a park or a square where nobody lives; none within 1.5 km: left out), its people (GeoNames, three digits; 0: not known), the people within 1 km of its point (three digits), and for a name that occurs more than once its region."""
import collections, json, math, pathlib, sys, unicodedata
import numpy
here = pathlib.Path(__file__).resolve().parent; web = here.parent / "web"
source, regions, homes = sys.argv[1:4]
COUNTRIES = {"DE": "Germany", "LU": "Luxembourg", "NL": "Netherlands", "DK": "Denmark", "BE": "Belgium", "CZ": "Czechia", "SK": "Slovakia", "SI": "Slovenia", "IE": "Ireland", "FI": "Finland", "EE": "Estonia", "LV": "Latvia", "LT": "Lithuania", "SE": "Sweden",
             "NO": "Norway", "CY": "Cyprus", "IT": "Italy", "GB": "Great Britain", "FR": "France", "ES": "Spain", "RO": "Romania", "IS": "Iceland"}
NOT_A_TOWN = {"PPLX", "PPLH", "PPLQ", "PPLW", "PPLCH", "PPLR", "STLMT"}
CITY, SAME_NAME_KM, SAME_PLACE_KM, PEOPLE_PER_KM2, NEARBY_KM = 50000, 10, 1.2, 2500, 1
bare = lambda name: "".join(letter for letter in unicodedata.normalize("NFKD", name).lower() if letter.isalnum())
threeDigits = lambda number: int(float("%.3g" % number))
def kilometres(one, other): return math.hypot((one[0] - other[0]) * 0.1112, (one[1] - other[1]) * 0.1112 * math.cos(math.radians(one[0] / 1000)))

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
        nearest = min(same, key=lambda town: kilometres((north, east), town[2:4])); nearest[0], nearest[4], nearest[5] = people, country, region; given.add(id(nearest)); continue
    if any(bare(town[1]) in names and kilometres((north, east), town[2:4]) < SAME_PLACE_KM for town in around): continue      # the same place entered twice
    if country == "IT" and region != "17": continue
    if any(people * 3 <= one[0] and codes[:len(one[2])] == one[2] and kilometres((north, east), one[1]) < math.sqrt(one[0] / PEOPLE_PER_KM2 / math.pi) for one in large[country]): parts += 1; continue
    if country == "RO": name = name.translate(str.maketrans("şţŞŢ", "șțȘȚ"))
    town = [people, name, north, east, country, region]; add(town); given.add(id(town))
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
