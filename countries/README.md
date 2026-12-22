# Countries that stand alone, built from several files

`BRIEF.md` is the task. This page says how such a country is built and how its files are read. One page per country holds its sources, days, gaps and checks.

## Build

```
./build_country_from_sources.sh hungary              # tiles, timetable, walking; about two minutes
python3 -I checks/country_sources.py hungary         # every finished trip against the published files
python3 -I checks/country_regions.py hungary         # plausibility by region
```

It needs, in `data/<country>/raw`: `timetables/<source>.zip` for every source in `countries/<country>-sources.json` (field `read_from`), `openstreetmap.osm.pbf` and `kontur_population.gpkg`.

`countries/<country>-sources.json` is the list of sources: address, licence, credit, `cleared`, and other days where a file does not cover the country's days. Its order decides which file keeps a trip that two of them hold.

## Leaving out files that are not cleared

- `CLEARED=1 ./build_country_from_sources.sh <country> timetable walking` builds the country from the cleared files alone, into `data/<country>-cleared`. This is the clean way: stations and walking lists fit. With very few stations left, as in Hungary today (289), the walking step takes far longer, because each tile's search reaches across the country; that run was tried up to there and not finished.
- To leave out single sources, set nothing but delete their entry from the source list, and build again.
- In the finished files every trip carries the number of its source (`trip_source`, the position in `sources.json`), so a reader can also skip trips. The walking lists then still name stations that lost their trips.

## Files in `country-data/<country>`

| File | Content |
|---|---|
| `stations.bin`, `service-day-<kind>.bin`, `tiles/` | As for the other countries (`prep/README.md`, `walking/README.md`). `service-day` has one more stream, `trip_source`. `trip_deutschlandticket` is 0 throughout. |
| `trip-facts-<kind>.bin` | Line, operator and train number of every trip, for joining countries. The page does not need it. |
| `sources.json` | The sources used, with trips and stations each adds. |
| `land.geojson` | The country's outline without the sea. |

`stations.raw.bin`, `hops-<kind>.bin` and `feed.duckdb`, which `prep/link_countries.py` reads, are made by the build and not kept here.

## Rules

- **Repeats.** A trip is left out when an earlier source has a trip that serves at least 70 % of its stops, and at least three, in the same minute within 400 m. Exact repeats inside one file (through coaches listed as trains of their own, for example) are kept once.
- **Kinds of vehicle.** Extended route types become the basic ones. Suburban railways and tram-trains (109, 403) count as trains, as the S-Bahn does in Germany.
- **Headways.** Trips given as "every 20 minutes" are written out one by one, at most one a minute.
- **Stations.** Platforms with the same name within 200 m are one station (400 m where trains stop), as in the Netherlands and Denmark.
- **Change times.** None of the files gives a minimum change time in seconds, so there is no `change-times.bin`.
