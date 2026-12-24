"""The towns of the trial "townlist" (web/listtowns.json): one rule for all countries of the page.

  python3 -I prototype/list_towns.py <cities5000.txt> [least number of people, 5000]      (from the repository folder)

Every town of web/towns.json (OpenStreetMap, English names as on the map), and every place of GeoNames (https://download.geonames.org/export/dump/cities5000.zip,
CC BY 4.0) from that many people in the page's countries that is not among them yet. towns.json alone leaves out nearly all of Romania and single towns
such as Kladno. Parts of a town are left out: what GeoNames calls one, and what lies in the same administrative unit
as a place three times as large, within the circle a city of that many people fills (Balham in London, Braník in Prague). Same form as towns.json. Only needed again when a country is added.
"""
import collections, json, math, pathlib, sys, unicodedata

COUNTRIES = {"DE", "LU", "NL", "DK", "BE", "CZ", "SK", "SI", "IE", "FI", "EE", "LV", "LT", "SE", "NO", "CY", "IT", "GB", "FR", "ES", "RO", "IS"}
ITALY = {"17"}                                              # the page has Trentino-South Tyrol only
NOT_A_TOWN = {"PPLX", "PPLH", "PPLQ", "PPLW", "PPLCH", "PPLR", "STLMT"}      # parts of a town, former places
SAME_PLACE_KM, SAME_NAME_KM, PEOPLE_PER_KM2 = 1.2, 10, 2500
web = pathlib.Path(__file__).resolve().parent.parent / "web"
source, least = sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else 5000
bare = lambda name: "".join(letter for letter in unicodedata.normalize("NFKD", name).lower() if letter.isalnum())

known, groups = [], json.loads((web / "towns.json").read_text())
for kind, held in groups.items():
    north = east = 0
    for number, name in enumerate(held["names"]):
        north += held["steps"][2 * number]; east += held["steps"][2 * number + 1]; known.append((kind, name, north, east))
cells = collections.defaultdict(list)
cell_of = lambda north, east: (north // 200, east // 300)
def add(town): cells[cell_of(town[2], town[3])].append(town)
def near(north, east):
    row, column = cell_of(north, east)
    return [town for r in range(row - 1, row + 2) for c in range(column - 1, column + 2) for town in cells[r, c]]
def kilometres(one, other): return math.hypot((one[0] - other[0]) * 0.1112, (one[1] - other[1]) * 0.1112 * math.cos(math.radians(one[0] / 1000)))
for town in known: add(town)

found, added, parts, large = [], collections.Counter(), [], collections.defaultdict(list)
for line in open(source, encoding="utf-8"):
    field = line.rstrip("\n").split("\t")
    if field[8] not in COUNTRIES or field[7] in NOT_A_TOWN or int(field[14]) < least or (field[8] == "IT" and field[10] not in ITALY): continue
    found.append((int(field[14]), field[1], round(float(field[4]) * 1000), round(float(field[5]) * 1000), {bare(name) for name in [field[1], field[2], *field[3].split(",")]}, field[8], [code for code in field[10:14] if code]))
for people, name, north, east, names, country, codes in sorted(found, key=lambda one: -one[0]):      # the larger of two at one spot stays
    if people >= 50000 and (len(codes) > 1 or country == "CZ"): large[country].append((people, (north, east), codes))      # one code alone is a region; only Prague is a region itself
    if any(kilometres((north, east), town[2:4]) < SAME_PLACE_KM or (bare(town[1]) in names and kilometres((north, east), town[2:4]) < SAME_NAME_KM) for town in near(north, east)): continue
    if any(people * 3 <= one[0] and codes[:len(one[2])] == one[2] and kilometres((north, east), one[1]) < math.sqrt(one[0] / PEOPLE_PER_KM2 / math.pi) for one in large[country]): parts.append(name); continue
    if country == "RO": name = name.translate(str.maketrans("şţŞŢ", "șțȘȚ"))      # GeoNames mixes the old letters with the right ones
    town = ("towns", name, north, east); add(town); known.append(town); added[country] += 1

answer = {}
for kind in ("cities", "towns"):
    names, steps, north, east = [], [], 0, 0
    for _, name, own_north, own_east in sorted((town for town in known if town[0] == kind), key=lambda town: (town[2] // 500, town[3])):
        names.append(name); steps += [own_north - north, own_east - east]; north, east = own_north, own_east
    answer[kind] = {"names": names, "steps": steps}
(web / "listtowns.json").write_text(json.dumps(answer, ensure_ascii=False, separators=(",", ":")))
print(len(parts), "parts of towns left out, such as", ", ".join(parts[::max(1, len(parts) // 40)])); print(len(known), "towns; added:", dict(added.most_common()), "; places read:", dict(collections.Counter(one[5] for one in found).most_common()))
