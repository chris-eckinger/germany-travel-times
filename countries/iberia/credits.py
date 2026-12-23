"""Writes the page with sources and licences for one country from its feed list: only files marked as cleared.

  python3 -I countries/iberia/credits.py <spain|portugal> <output.txt>

The page links to it as "licences-<country>.txt" (countries.json); it belongs into web/ when the country is published.
"""
import json
import sys

country, output = sys.argv[1:3]
NAMES = {"cc-by-4.0": "CC BY 4.0", "cc0": "CC0 1.0", "open-catalonia": "Open licence of Catalonia (Llicència oberta d'ús d'informació - Catalunya)"}
listed = json.load(open(f"countries/{country}-feeds.json", encoding="utf-8"))
lines = [f"Timetables of {country.capitalize()} on this map: sources and licences", "",
         "The files were merged and changed: four sample days (7, 8, 2 and 3 January 2027, some operators on another day nearby or in December 2026), trips given twice",
         "removed, times that cannot be true repaired, stops put together, travel times calculated from them. The publishers do not endorse this map.", ""]
for feed in listed["feeds"]:
    licence = listed["licences"][feed["licence"]]
    if not licence["cleared"]:
        continue
    credit = (feed.get("credit") or feed["publisher"]).split(" (with the date")[0]
    lines += [f"- {credit}", f"  Source: {feed['url']}",
              f"  Licence: {NAMES.get(feed['licence'], feed['licence'])}, {licence['url']}"]
    if feed["licence"] == "open-catalonia":
        lines.append("  Last update of the data: 21 December 2026")
lines += ["", "Large stations: numbers of platforms from OpenStreetMap, © OpenStreetMap contributors, ODbL 1.0, https://www.openstreetmap.org/copyright",
          "Walking paths: OpenStreetMap, as above. The walking tables are a derived database, offered under the ODbL 1.0, https://opendatacommons.org/licenses/odbl/1-0/"]
open(output, "w", encoding="utf-8").write("\n".join(lines) + "\n")
print(f"{output}: {sum(line.startswith('- ') for line in lines)} sources")
