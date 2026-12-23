# Trial: bus lines of the open map without a trip of ours

Result: `ideas/genetics-search.md`, "Bus lines of the open map" (first trial) and "The same for whole countries". `WORK` = folder with `docs/data/`; needs numpy, scipy, osmium, shapely.

**Whole countries** (one map extract per country, fetched once and deleted afterwards; about 5 minutes and 5 GB of memory for Germany):

1. `python3 extract.py <file.osm.pbf> <lines.json>`: all bus and tram lines with their stops, and the towns.
2. `python3 outline.py <file.osm.pbf> <relation> <outline.wkb>`: the country's outline (number in `countries.json`, `outline_relation`). The French extract lacks overseas pieces of the outline, so France, and Great Britain without Northern Ireland, need the `land.geojson` of `country-data/` instead.
3. `python3 country.py <country> <lines.json> <missing.tsv> <outline.wkb>`: the lines without a trip, by town. For France `france,set-paris-lyon`.
4. `python3 towns.py <missing.tsv ...>`: the towns where it is clear enough for the note on the card.

`missing/<country>.tsv`: the result, computed on 23 December 2026 with the timetables on `claude/common-rebuild`. In brackets behind each line: the share of its stops that our best trip calls at, and the share of its stops where nothing of ours leaves or arrives on a weekday.

**One town at a time** (first trial): `python3 lines.py <country> <town list> <address of an Overpass server> <folder for the answers>`. No long scans on a public server: after about 60 towns the answers stopped.

- Everything in `missing/` and the `towns-*.tsv` holds data © OpenStreetMap contributors and is under the ODbL.
- Left out: night, school, replacement and long-distance lines by name, on-demand lines, lines with fewer than 5 stops (first trial: 4 near the town).
