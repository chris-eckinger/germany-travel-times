# South Tyrol and Trentino

State: 23 December 2026. Ready, joined to Germany (`link-germany/`, for the German files stations d4ba85e360, weekday db042fd2a9); not joined to Austria or Switzerland. Built from cleared sources only. Files: `country-data/south-tyrol-trentino/`, with `timetable.zip` and `border-strip.bin` for the joining. Meant to be replaced by all of Italy once its sources are cleared: then take this entry out, or its tiles and trips are there twice.

Build, from the operators' files to the links: `PARTNERS=germany ./build_joined_country_of_many_files.sh south-tyrol-trentino cleared`, about 15 minutes. After a change of the walk program `walking check` behind it is enough, 6 minutes. Tried on 23 December 2026: every file byte for byte as before.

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

- **Long-distance trains inside Italy are missing:** Frecciarossa, Italo. The Railjets Munich–Verona, Venice and Bologna come from the German file, so they appear only while Germany is switched on.
- **Austria is not joined:** local trains and buses there only as far as the files of Germany and South Tyrol hold them.
- **The Valsugana line** (Trento–Bassano) has almost no train in the files, so times to Pergine, Levico and Borgo by train are too long.
- Buses across the border to Veneto and Lombardy only as far as these operators run them.

## Checks

- `walking/check_tables.py`: no problems. 40 random tiles calculated again independently: 226 entries, no difference (20 of the tiles skipped because their lists reach beyond 3 km).
- `checks/site/country_check.js`: passed with Germany at laptop size (20 checks) and phone size (21): Munich to Bolzano 6 h 26, to Trento 6 h 49, waiting included. Every hourly value of every tile for one place in Bolzano on a weekday is that of the native program.
- Fastest trains on a weekday: Bolzano–Trento 36 minutes, Bolzano–Merano 40, Trento–Verona 66, Brenner–Innsbruck 38.
- Not checked: single bus times against the operators' own pages.
- Joining with Germany: no trip lost or slower on any of the four days (`checks/countries_lost.py`), no walk shorter than the straight line (`checks/countries_walks.py`).
- Five Railjets each way per day go through as one train. The German file cuts them at Kufstein and Brenner; `through_trains` in `countries.json` puts them together. ÖBB's page names the line Munich–Innsbruck–Bolzano–Verona; that the trains to Venice and Bologna also run through is taken from the times in the file, not confirmed by a page.
- Walks chosen by line (`walking/README.md`), 23 December 2026: 263,373 walks from tiles before, 339,993 now, none lost and none with another time; 16,182 walks between stops before, 31,852 now. Tiles 1.13 MB before, 1.35 MB now. 20 tiles and 20 stations calculated again independently: no difference.
- Impossible times (`checks/wrong_stations_live.py`): none.
- Missing stops (`walking/README.md`), 23 December 2026, for the next update: 339,993 walks from tiles before, 408,448 now, none lost, none with another time; tiles 1.35 MB before, 1.53 MB now. Residents 10 minutes or more too slow against another tile plus the way there (12 random places, both directions): for an average place 56,000 before, 9,400 now; for at least one place 264,000 before, 110,000 now. The program counts everyone twice, in the coarse and in the fine tiles; these figures are halved. Not thinned yet. 25 of the added walks calculated again by another program: 24 the same, one between that program's results for the path points around (it starts at another one). The link with Germany has to be made again.
