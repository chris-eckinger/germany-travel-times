# South Tyrol and Trentino

State: 23 December 2026. Ready, standing alone, not joined to any neighbour. Files: `country-data/south-tyrol-trentino/`, with `timetable.zip` and `border-strip.bin` for the joining. Meant to be replaced by all of Italy once its sources are cleared: then take this entry out, or its tiles and trips are there twice.

Build: `./build_country_of_many_files.sh south-tyrol-trentino cleared`, about 15 minutes, half of it reading the OpenStreetMap file of all Italy.

## Sources (the same files as in `italy-sources.json`, only cleared ones)

| What | Address | Licence |
|---|---|---|
| South Tyrol, buses and trains, some trains into Trentino, Verona, Bologna and Austria (STA) | <https://gtfs.api.opendatahub.com/v1/dataset/sta-time-tables/raw> | CC0 1.0 |
| Trentino, regional buses and the Trento–Malé railway | <https://www.trentinotrasporti.it/opendata/google_transit_extraurbano_tte.zip> | CC BY 4.0 |
| Trentino, city buses | <https://www.trentinotrasporti.it/opendata/google_transit_urbano_tte.zip> | CC BY 4.0 |
| Walking paths | <https://download.openstreetmap.fr/extracts/europe/italy-latest.osm.pbf> | ODbL, © OpenStreetMap contributors |
| Residents | Kontur population | CC BY 4.0 |

Outline: OpenStreetMap relation 45757, the region of the two provinces.

## Figures

| | Thu 7 Jan | Fri 8 Jan | Sat | Sun |
|---|---|---|---|---|
| Trips | 14,786 | 14,777 | 12,038 | 7,229 |

- Trains 7, 8, 2 and 3 January, buses 7, 8, 9 and 10 January 2027. `check_closures.py` against STA's file: nothing missing on the four train dates.
- 18,519 coarse and 26,628 fine tiles, 1.09 million residents; 6,567 stops, 165 of them railway stations.
- Names are in both languages in South Tyrol (“Bozen / Bolzano”), German in Austria, Italian elsewhere (`prep/names_south-tyrol-trentino.py`).
- No station has 8 platforms or more inside the region, so none counts as large. The six in `platform_counts` lie outside it (Lombardy, Verona, Bologna).

## Gaps

- **Long-distance trains are missing:** EuroCity Munich–Verona, Frecciarossa, Italo. The German file holds the EuroCity trains; joining with Germany should bring them.
- **The Valsugana line** (Trento–Bassano) has almost no train in the files, so times to Pergine, Levico and Borgo by train are too long.
- Buses across the border to Veneto and Lombardy only as far as these operators run them.

## Checks

- `walking/check_tables.py`: no problems. 40 random tiles calculated again independently: 226 entries, no difference (20 of the tiles skipped because their lists reach beyond 3 km).
- `checks/site/country_check.js`: passed at laptop size (22 checks) and phone size (20). Every hourly value of every tile for one place in Bolzano on a weekday is that of the native program.
- Fastest trains on a weekday: Bolzano–Trento 36 minutes, Bolzano–Merano 40, Trento–Verona 66, Brenner–Innsbruck 38.
- Not checked: single bus times against the operators' own pages, and anything about joining.
