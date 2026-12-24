# Countries built elsewhere

Files of countries that were prepared on branches of their own, taken over as finished: `built/` (stations, the four kinds of day, change times), `tiles/`, `land.geojson` or `land.geojson.gz` (for the outline in the page). `package_countries.py` uses `data/<country>/` when it is there, else these. How each was made, its sources and licences: `countries/<country>.md`.

Left out here because the page does not need them, and still on the branch each country comes from: `timetable.zip`, trip facts.

## Border strips: not in the repository, made again in minutes

`<country>/border-strip*.bin`, `germany/paths/*.bin` and `romania/paths/german-stops.bin` hold the paths near borders, ports and far coach stops. They are needed to make walks and links, never by the page. All 34 together are 1.1 GB and change with every map, so only their small `.cells` files are kept (58 KB): which squares of 0.02 degrees each one covers.

    ./rebuild_paths.sh <country> ...

fetches the map, compares it with the checksum in `trials/walk-maps.tsv`, fetches the heights, makes the paths and writes the strips of that country. The same map gives the same strips on every machine, byte for byte. Measured on 4 cores and 15 GB of memory: Luxembourg under a minute, Sweden 7 minutes, Spain 8, Germany 17 with the download.

- The state of the maps is 23 December 2026 for most countries (`trials/walk-maps.tsv` names each one). Their servers keep only the newest file. With a newer map the program stops; then enter the new checksums and make the strips of ALL countries again, so that both sides of a border fit.
- Romania, Lithuania, Latvia, Iceland, Slovenia, Estonia and Cyprus were cut from one file of Europe and have no address in that list: put the map into `data/<country>/raw/openstreetmap.osm.pbf` yourself.
- `great-britain/border-strip-paris.bin` holds French paths, for British coaches to Paris; it is written when France is made.
- A country with a new border or port gets its first strip with `walking/border_strip.py pack`, then `border_strip.py cells`.

`groups/`: trains and coaches that run through three of these countries (`prep/link_groups.py`). Packaging reads them from `data/groups/`, so copy them there or build them again with all countries in use; without them these trips run twice.

| Country | Branch |
|---|---|
| Ireland and Northern Ireland, Great Britain | `claude/country-britain-ireland` |
| Finland, Estonia, Latvia, Lithuania | `claude/country-finland-baltics` |
| South Tyrol and Trentino | `claude/country-italy-slovenia` |
| Cyprus | `claude/country-romania-bulgaria-greece` |
| Sweden | `claude/country-sweden` |
| Norway, Iceland | `claude/country-norway-sweden` |
