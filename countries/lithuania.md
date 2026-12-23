# Lithuania

State: 23 December 2026. Ready, complete, cleared (CC BY 4.0). Files in `country-data/lithuania/`, with the link to Latvia. The link to Poland is tried and ready to repeat, but not delivered: it follows with Poland's Warsaw version.

## Sources

| What | Address | Licence |
|---|---|---|
| Timetable, whole country: trains, long-distance, regional and city buses, trolleybuses, ferries | `https://www.visimarsrutai.lt/gtfs/gtfs_all.zip`, fetched 22 December 2026 | CC BY 4.0 |
| Walking paths, outline, water | OpenStreetMap, Europe file of 21 December 2026, cut to the three Baltic states | ODbL, "© OpenStreetMap contributors" |
| Residents | Kontur Population, Lithuania | CC BY 4.0, name Kontur |

**Credit line:** Lietuvos transporto saugos administracija (Lithuanian Transport Safety Administration), CC BY 4.0, timetable changed (selected days, stations merged, German clock).

**Where the licence stands.** The file and its folder name none. The record of Lithuania's open data portal does: dataset 1929, "Viešojo transporto kelionių duomenys", creator Lietuvos transporto saugos administracija, publisher Valstybės duomenų agentūra, entry "Duomenys GTFS formatu" with the address `https://www.visimarsrutai.lt/gtfs/` and the licence `https://creativecommons.org/licenses/by/4.0/deed.lt`. Read on 23 December 2026 in the copy of the European portal, <https://data.europa.eu/data/datasets/https-data-gov-lt-datasets-1929-> (record changed 20 October 2026); data.gov.lt itself answered with an error. SHA-256 of the record as read (`https://data.europa.eu/api/hub/search/datasets/https-data-gov-lt-datasets-1929-`): `7e7a1f048d10f4723000129b618a24566810f183bde4536470be1787db68ea5b`. The publisher's own page also calls the data open and names apps and businesses as users.

## Days

Thursday 7, Friday 8, Saturday 2, Sunday 3 January 2027. For the local buses of the districts Tauragė, Šilutė and Jurbarkas 17, 18, 19 and 20 December, because their calendars end on 31 December. `prep/check_closures.py`: 0.00% of the train calls missing on all four.

## Result

| | Mon–Thu | Fri | Sat | Sun |
|---|---|---|---|---|
| Trips | 30,124 | 30,408 | 17,966 | 16,876 |
| Trains | 202 | 214 | 203 | 199 |
| Buses | 25,433 | 25,703 | 14,663 | 13,579 |
| Trolleybuses | 4,371 | 4,373 | 2,982 | 2,980 |
| Ferries | 118 | 118 | 118 | 118 |

- 10,972 stations, 122 of them with trains. 211,815 tiles on the map (84,681 large, 127,134 small), 2,719,223 residents.
- 11,483 tiles have neither residents nor a stop within an hour's walk. 107,025 people live more than an hour's walk from any stop. 104 tiles (719 residents) have no walk to a stop.
- 11 stops far from the path network have a link of their own. Homes on the shore whose tile has its centre in the sea are included.
- Together 32 MB, of which `border-strip.bin` 17 MB and `timetable.zip` 8 MB.

**Clock.** The source uses Lithuanian time; the finished files use the German clock, one hour earlier. Trips that start before 01:00 moved to the kind of day before. `timetable.zip` keeps Lithuanian times.

**Platforms and change times.** The source names no platforms and gives no change times, so a change from train to train takes 5 minutes everywhere. Vilnius has 150 trains on a weekday, just enough for a large station, but OpenStreetMap shows five numbered platforms, fewer than the eight needed.

## Joined with Latvia and Poland

| | Latvia (this branch) | Poland (branch `claude/country-poland`, c3c9d61, without Warsaw's city transport) |
|---|---|---|
| Same station | Jelgava, Turmantas | Vilnius, Kaunas, Mockava and five more |
| Trains across the border, weekday | Vilnius–Rīga, one each way (Lithuania's file); Rīga–Turmantas, one each way (Latvia's file) | Vilnius–Kraków, –Białystok, –Zielona Góra, one each way (Poland's file) |
| Buses across the border | none in either file | none in either file |

- No trip had to be put together or taken out: neither file holds a train of the other completely.
- In Rīga the two files put the main station 231 m apart. They stay two stations, with a walk of just under 4 minutes between them.
- **Two trains stand in both files** and are kept apart, because the times differ: Vilnius 11:35 (Poland's file) and 11:24 (Lithuania's) to Mockava, and Mockava 14:07 to Vilnius 16:25. This makes no trip faster than published.

**To join again,** for example when Poland's Warsaw version is there (about a minute). The link in `country-data/lithuania/link-latvia/` fits only the files named in its `built-for.json`.

```
countries/finland-baltics/join.sh lithuania country-data/lithuania poland=<Poland's country-data folder> latvia=<Latvia's, from this branch>
```

It needs the joining programs of the published branch (tried on 5ab3ea4) and from this branch `prep/unpack_built.py`, `countries/finland-baltics/` and Lithuania's entry in `countries.json`, placed after Poland and Latvia. **Building the country again** needs the same, and `WALKING_TOOL=<build_walking_tables compiled from this branch>`, because the published version does not know `--island-component-nodes`.

## Checks

- `check_trips.py`: all trips of the four kinds of day are in the published file with the same times. 564 trips that stood twice are in once.
- Page, on the published version 5ab3ea4: `country_check.js lithuania` laptop 22 of 22, phone 20 of 20. All 24 hourly values of 211,815 tiles equal the native program's (402 of them without the walk across water). The check needs this line in `COUNTRIES`, and `lithuania: "LT"` among its country codes:
  `lithuania: { name: "Lithuania", apart: true, main: [54.6705, 25.2846, "Vilnius"], near: [49.7567, 6.6518, "Trier Hbf"], inside: [54.8867, 23.9306, "Kaunas"], minutes: [60, 200], search: "Vilnius" },`
- Joined with Latvia: `countries_join` identical hop by hop on all four kinds of day. With Latvia and Poland: `countries_lost.py` 0, no walk shorter than the straight line, `countries_doubles.py` only the two trains named above. From Vilnius the page reaches Rīga, Daugavpils, Suwałki, Białystok and Warszawa.
- No tile is slower with the other country on: tried from Rīga, Daugavpils, Jelgava, Bauska, Vilnius, Šiauliai, Turmantas and Klaipėda, on all tiles of the country the place lies in.
- `countries_seams.py` was not run: it needs the databases of the neighbours, and there is no seam.
- Trains Kraków–Vilnius: arrival in Vilnius is 16:25 on the German clock in both railways' files.

Not checked: buses against a planner; `countries_join` with Poland; Poland–Germany (not joined on this side).
