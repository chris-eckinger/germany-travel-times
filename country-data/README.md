# Countries built elsewhere

Files of countries that were prepared on branches of their own, taken over as finished: `built/` (stations, the four kinds of day, change times), `tiles/`, `land.geojson` or `land.geojson.gz` (for the outline in the page). `package_countries.py` uses `data/<country>/` when it is there, else these. How each was made, its sources and licences: `countries/<country>.md`.

Left out here because the page does not need them, and still on the branch each country comes from: `timetable.zip`, `border-strip.bin` (both needed to join it to a neighbour), trip facts.

`groups/`: trains and coaches that run through three of these countries (`prep/link_groups.py`). Packaging reads them from `data/groups/`, so copy them there or build them again with all countries in use; without them these trips run twice.

| Country | Branch |
|---|---|
| Ireland and Northern Ireland, Great Britain | `claude/country-britain-ireland` |
| Finland, Estonia, Latvia, Lithuania | `claude/country-finland-baltics` |
| South Tyrol and Trentino, Slovenia | `claude/country-italy-slovenia` |
| Cyprus | `claude/country-romania-bulgaria-greece` |
| Sweden | `claude/country-sweden` |
| Norway, Iceland | `claude/country-norway-sweden` |
