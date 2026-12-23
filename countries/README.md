# Countries that stand alone, built from several files

`BRIEF.md` is the task. This page says how such a country is built and how its files are read. One page per country holds its sources, days, gaps and checks.

## Build

```
./build_country_from_sources.sh slovakia cleared                     # the package that is pushed: country-data/slovakia
./build_country_from_sources.sh hungary complete                     # all files, kept here: data/hungary-complete/package
python3 -I checks/country_sources.py slovakia                        # every finished trip against the published files
python3 -I checks/country_regions.py slovakia                        # plausibility by region
```

For the complete package, name its folders: `checks/country_sources.py hungary data/hungary-complete/package data/hungary/raw/timetables`, `checks/country_regions.py hungary data/hungary-complete/package`.

The build needs, in `data/<country>/raw`: `timetables/<source>.zip` for every source in `countries/<country>-sources.json` (field `read_from`), `openstreetmap.osm.pbf` and `kontur_population.gpkg`.

`countries/<country>-sources.json` is the list of sources: address, licence, credit, `cleared`, and other days where a file does not cover the country's days. Its order decides which file keeps a trip that two of them hold.

## New files, joining before publishing

```
./update_country.sh <country> <folder with new zip files> --licence ... --licence-url ... --cleared -- <neighbour>=<package folder> ...
./join_packages.sh <workspace folder> <country>=<package folder> <country>=<package folder> ...
```

- **A place without any way out on our day from Monday to Thursday** gets trips of the nearest ordinary day. `checks/other_days.py` finds the lines and, with `--write`, puts them under `line_days` in the source list; `prep/line_days.py` has the rule and is used by all loaders (a country of one file: `line_days` in `countries.json`). `update_country.sh` does it by itself. Give the public holidays: `HOLIDAYS=20270101,... ./update_country.sh ...`. School holidays are not known to it, so read `other-days.txt`.
  - A line without a trip on our day takes all of that date. One that runs keeps its trips and gets only those that call at the place; no station may lose its only service.
  - Counted is what calls at the place: at least three days a week, one of them Monday to Thursday, two such dates or more, at most 14 days from ours. Services on request count if the file gives fixed times; school buses do not.
  - 21 December to 6 January never counts as ordinary, as weekend trains run daily then; only a file that ends by 6 January may use these days, and is named.
  - After such a change compare the walks with the earlier build (`walking/keep_earlier_walks.py`): stops with their first trips push better ones out of the tiles' lists.
- **Walks of an update:** `CHECK=1 GRAPH=<path map> EARLIER=<package of the published version> ./build_country_from_sources.sh <country> private walking`. The lists are chosen by line, then `walking/missing_stops.sh` adds the stops that tiles lack (ten rounds, as these countries are sparse), then walks that the new lists lost are put back. Use the path map of the published version, not a newer download: otherwise thousands of walks change by a few seconds or minutes in both directions, and nothing can be compared. A package that holds the whole map in `border-strip.bin` gives it: `walking/border_strip.py unpack`.
- **Coaches** that run on some of the four days only are listed there as well: route types 200 to 299, and the lines a source names under `"coaches"`. They are never moved by this script: a step shared by all countries, not here yet, adds them for places that would otherwise have none although one runs on at least two of the four days.
- `update_country.sh` does everything from new files to a tested page. `prep/replace_sources.py` is its first step; alone and without `--write` it only reports.
- `join_packages.sh` joins finished packages in a workspace of its own under `data/`, without touching the real data. Germany can be one of them. A finished link that a package brings along is taken as it is if the timetables fit. It needs `trip-facts-<kind>.tsv.gz` in every package; without `border-strip.bin` a country can only be joined to one it does not touch.
- `prep/published_package.py <country> docs data/packages/<country> <folder>` makes such a package of a country on the page, Germany too. The folder holds what the page does not carry: trip facts, `link-<neighbour>/link-relations-<kind>.json`, exact outline, border strip. The script stops if they belong to an older state.
- A border strip can be made anew from the public map: `extract_walk_graph`, `walking/make_tiles.py`, `walking/border_strip.py pack` (as in `build_country.sh`, step `tiles`).
- `"same_number_across": ["<neighbour>"]` in `countries.json`: both files end their trains at the last station before the border, so that they share no station. Trains with the same number are then put together (`link_countries.py`, `across_the_border`).
- The page check takes the values under `joined` once a country is linked to Germany. `EMPTY=0.3 node checks/site/country_check.js <country>` sets the share of tiles that may stay without a connection.
- `"coast": true` in a source list: homes on the shore keep their tile, paths of small islands count, no walk leads over the sea. Needs `pip install scipy`.

## Cleared and not cleared

- `cleared` takes only sources with `"cleared": true` and is the only way that writes into `country-data`.
- `private` takes the same sources but writes into `data`: for trying before publishing.
- `complete` takes all and writes into `data`, which git ignores. It must never be pushed: the repository is public.
- Every trip carries the number of its source (`trip_source` in `service-day-<kind>.bin`, the position in `sources.json`).

## Files of a package

| File | Content |
|---|---|
| `built/`, `tiles/`, `border-strip.bin`, `land.geojson` | As `BRIEF.md` says under "What the joining needs". |
| `timetable.zip` | The merged timetable everything was built from, as a GTFS file. Its calendar holds only the chosen days, under the country's dates: a trip that a file gives for another date stands under the country's date for that kind of day. |
| `sources.json` | The sources used, with trips and stations each adds. |

## Rules

- **Repeats.** A trip is left out when an earlier source has a trip that serves at least 70 % of its stops, and at least three, in the same minute within 400 m. Exact repeats inside one file (through coaches listed as trains of their own, for example) are kept once.
- **Kinds of vehicle.** Extended route types become 0 to 7. Suburban railways (109) and the tram-train of Szeged (403) count as trains, trolleybuses (11, 800) as buses.
- **Headways.** Trips given as "every 20 minutes" are written out one by one, at most one a minute.
- **Stations.** Platforms with the same name within 200 m are one station (400 m where trains stop), as in the Netherlands and Denmark. Each platform stays a stop of its own with that station as `parent_station`.
- **Size of a station.** Where a timetable does not say which platform a train uses, the change times cannot be counted from it. Then `platform_counts` in `countries.json` gives the platforms of the busiest stations; the country's page says where the numbers come from.
