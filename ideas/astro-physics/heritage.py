"""python3 -I heritage.py ANSWER.json towns.json heritage.json : the World Heritage sites of Europe as points, from Wikidata (CC0).
ANSWER.json is the answer of query.wikidata.org to: SELECT ?i ?iLabel ?w ?c ?cc ?n WHERE { ?i wdt:P757 ?w; wdt:P625 ?c; wikibase:sitelinks ?n. OPTIONAL{?i wdt:P17/wdt:P297 ?cc.} SERVICE wikibase:label { bd:serviceParam wikibase:language "en,mul,de,fr". } }
One point for a site at one spot. A site of many parts: its parts with an article in 12 languages or more, six at most. Sites without one clear spot are left out.
heritage.json: [[name, latitude, longitude, number of Wikipedia languages], ...], the best known first."""
import json, re, sys, collections
items, sites, left_out = {}, collections.defaultdict(set), []
for row in json.load(open(sys.argv[1], encoding="utf-8"))["results"]["bindings"]:
    spot = re.match(r"^Point\((-?[\d.]+) (-?[\d.]+)\)$", row["c"]["value"], re.I)
    if not spot: continue
    east, north = map(float, spot.groups())
    if not (34 < north < 72 and -11 < east < 32): continue
    key, code, name = row["i"]["value"], row["w"]["value"], row["iLabel"]["value"]
    if re.match(r"^Q\d+$", name): continue
    one = items.setdefault(key, {"name": name[:1].upper() + name[1:], "spots": set(), "links": int(row["n"]["value"]), "isPart": False, "countries": set()}); one["spots"].add((round(north, 4), round(east, 4)))
    if "cc" in row: one["countries"].add(row["cc"]["value"])
    if "-" in code: one["isPart"] = True
    sites[re.match(r"\d*", code).group() or code].add(key)
def spot_of(one):
    north, east = zip(*one["spots"])
    return (sum(north) / len(north), sum(east) / len(east)) if max(north) - min(north) < 0.05 and max(east) - min(east) < 0.08 else None
towns = []
for found in json.load(open(sys.argv[2], encoding="utf-8")).values():
    north = east = 0
    for at, town in enumerate(found["names"]): north += found["steps"][2 * at]; east += found["steps"][2 * at + 1]; towns.append((town, north / 1000, east / 1000))
# Short names: "Town of Bamberg" -> "Bamberg"; "Old Synagogue" says nothing without its town. Only a town whose middle is within 3 km is named.
GENERAL = set("collegiate liebfrauenkirche hanseatic old new great town city castle church synagogue cemetery jewish cathedral abbey palace royal medieval mikveh courtyard bridge tower gate basilica monastery museum island park garden gardens house villa roman theatre amphitheatre baths temple arena university library hall market square national historic the of and st st. saint our lady mary mary's peter's michael's chapel convent fort fortress".split())
def short(name, north, east):
    name = re.split(r"[:,–]| and its | with its | with the | in the Style", re.sub(r"^(The )?((Historic|Old|Medieval|Hanseatic) )?(Town|City|Centre|Center|Centres|Site|Quarter) (Centre )?of (the )?(City of )?", "", name))[0].strip(); name = name[:1].upper() + name[1:]
    if all(word.lower() in GENERAL for word in name.split()):
        town, away = min(((town, ((north - a) * 111) ** 2 + ((east - b) * 70) ** 2) for town, a, b in towns), key=lambda one: one[1])
        if away < 9 and town not in name: name += ", " + town
    return name
points = {}
for code, keys in sites.items():
    ranked = sorted((items[key] for key in keys), key=lambda one: -one["links"]); parts = [one for one in ranked if one["isPart"] and one["links"] >= 12 and spot_of(one)][:6]
    chosen = parts or [one for one in ranked if not one["isPart"] and len(one["countries"]) < 3 and spot_of(one)][:1]
    if not parts and sum(one["isPart"] for one in ranked) > 8: chosen = []         # scattered, and no part is well known
    if not chosen: left_out.append(ranked[0]["name"])
    for one in chosen: north, east = spot_of(one); points[(round(north, 3), round(east, 3))] = [short(one["name"], north, east), round(north, 4), round(east, 4), one["links"]]
points = sorted(points.values(), key=lambda point: -point[3])
json.dump(points, open(sys.argv[3], "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
print(len(sites), "sites,", len(points), "points,", len(left_out), "sites left out:", "; ".join(left_out[:12]))
