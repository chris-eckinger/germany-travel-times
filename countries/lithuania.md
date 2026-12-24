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

**The trains are those of the old timetable.** The trains in the national file are the timetable of 23 May 2026. A new one is in force since 13 December. No open source of it was found on 23 December: the operator's own site refuses automated access, and lists made by others name no licence that allows the use. As soon as the national file has the new trains, build again.

**Calendars that end at New Year** (repaired on 23 December): 366 trips on Monday to Thursday, 362 on Friday, 234 on Saturday and 65 on Sunday, nearly all of the districts Jonava and Vilkaviškis, are shown with their December times. What was added, left out and checked: `countries/finland-baltics/YEAR-END.md`. The old station numbers stay; new stops stand at the end.

**Places without a way out on our Thursday** (23 December, rule in `DECISIONS.md`, found with `checks/other_days.py`). 28 lines at 35 places run on at least three days a week, but not there on Thursday 7 January. They take the nearest day from Monday to Thursday that has service, 11 to 13 January: `line_days` in `countries.json`. 41 trips are new, 3 were replaced by the same tour of the other day; all other trips and the other three days are unchanged. About 3,300 people live within 1 km of these places, and each has buses now. Places with service on one or two days a week stay as they are.

- The trips were added to the finished files, not by a new build: they come from the national file of 23 December, the rest from that of 22 December. 25 of the 28 lines had no trip on our day; for the other three `prep/line_days.py` compared the tours. Then every added trip was compared with all trips of the same operator: one more was replaced (line 16, Zarasai). Six trips of line M6 (Anykščiai) stand beside almost the same tour of our day with the same times, because that one also serves Mačionys, Gečionys and Aniūnai; nobody arrives earlier through this. The same conversion repeated 29,619 of our own trips exactly; four differ.
- Two stops are new, at the end of the list: Valkininkų gimnazija and Kriaunėnai. Other stops of these trips joined the station of the same name within 120 m.
- Walks to stops that the new ones pushed out of the lists are put back (`walking/keep_earlier_walks.py`): none is gone or longer.
- Lines that end at New Year without a successor: 186 in the file, 184 of them were already shown with their December times. Left out: 201 in Vilnius and M56-1 Ukmergė–Pagiriai (one trip).

## Result

| | Mon–Thu | Fri | Sat | Sun |
|---|---|---|---|---|
| Trips | 30,528 | 30,770 | 18,200 | 16,941 |
| Trains | 202 | 214 | 203 | 199 |
| Buses | 25,837 | 26,065 | 14,897 | 13,644 |
| Trolleybuses | 4,371 | 4,373 | 2,982 | 2,980 |
| Ferries | 118 | 118 | 118 | 118 |

- 11,278 stations, 122 of them with trains. 211,815 tiles on the map (84,681 large, 127,134 small), 2,719,223 residents.
- 10,844 tiles have neither residents nor a stop within an hour's walk. 84,353 people live more than an hour's walk from any stop. 104 tiles (719 residents) have no walk to a stop.
- 11 stops far from the path network have a link of their own. Homes on the shore whose tile has its centre in the sea are included.
- **Stops in the wrong town** (repaired on 23 December, `countries/lithuania-repairs.json`). For some stops around Kuršėnai and in Radviliškis the file gives the stop of the same name in Šiauliai, 22 to 23 km away: Turgus, Tilžės st., Tilžės g., Vaidoto st. and Odos gamykla Tilžė, on lines M1, M6, M8, M10, 310 and R39. These calls are left out: 57 on 40 trips Monday to Friday, 35 on Saturday, 33 on Sunday. The right places are not in the file.
- **Mokinių sus. v.** (repaired later on 23 December): the pupils' stop between Kruopiai and Spaigiai stands about 10 km west of the route in the file. Lines 59 and 62 no longer call there: 6 calls on the four kinds of day. No other line did, so the stop has no service now.
- **Impossible times:** three more buses (lines 66, 25A and M-015) had no time at all for 4 to 8 km. Their minutes are shared by distance (`even_out.py`); all arrive at their last stop when the file says.
- **Walks chosen by line** (23 December, `walking/README.md`). Besides the nearest stops, a tile now also has walks to farther stops where other lines call: 1,592,876 walks (before the missing stops, next point) instead of 1,455,703. Changes on foot between stops: 24,630 instead of 10,166 (24,632 with the ferry, below). No walk to a stop in use is gone, none is longer.
- **Missing stops** (23 December, `walking/missing_stops.sh` of d1d0746, 10 rounds, with the option for small islands): 2,389,415 walks now, none of the earlier ones gone or longer. Residents in tiles 10 minutes or more slower than another tile plus the way there, with these days, 12 random places that chose nothing: 418,000 → 8,000 for an average place, 1,060,000 → 146,000 for at least one of them. A second draw of places: 423,000 → 10,000 and 1,144,000 → 161,000. Each resident counts once here. The script's own figures count residents of split tiles twice, and start from the new lists before the earlier walks were put back.
- **The new ferry in Klaipėda** (23 December, `walking/harbour_walks.py` of d1d0746): from Naujoji perkėla (Smiltynė), where only ships call, the nearest bus stop is Smiltynė, 2.8 km or 34 minutes on foot. Changes on foot end after 1 km, so this one is put in by itself, both ways.
- **Not thinned yet:** `coarse-000.bin` and `split-000.bin` grew from 5.8 to 7.7 MB; useless walks go at the end, for all countries together.
- **The links have to be made again.** `link-latvia/` and `link-germany/` are still those of 8d2cfcd and do not fit these days and stations.
- Together 33 MB, of which `border-strip.bin` 17 MB and `timetable.zip` 8 MB.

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

**To join again,** for example when Poland's Warsaw version is there (about a minute), in the published version (tried on 5e383b7), with Lithuania's entry in `countries.json` after Poland and Latvia. The link in `country-data/lithuania/link-latvia/` fits only the files named in its `built-for.json`. Trip facts, `border-strip.bin` and `land.geojson` come from the branch of each country. For Lithuania and the neighbour each:

```
python3 -I prep/unpack_built.py <delivery>/built data/<country>/built
python3 -I walking/unpack_country.py <delivery> data/<country>/work
cp -r <delivery>/tiles data/<country>/
```

Then `PARTNERS=latvia ./build_country.sh lithuania joining walking` (or `PARTNERS=poland`). Without Germany built, `data/walking/work/germany_land.geojson` has to exist all the same.

**All three Baltic countries need no group:** no trip in any of the files touches both Estonia and Lithuania.

**Building the country again** (`countries/finland-baltics/build.sh lithuania`) was done on the published version 5ab3ea4, with `WALKING_TOOL=<build_walking_tables compiled from this branch>`, which knows `--island-component-nodes`.

## Checks

- `checks/wrong_stations_live.py`: 0 open, again after the 41 trips were added. `walking/check_tables.py`: no problems. New walks against the plain search in Python: 200 tiles with 1,248 walks and 200 stations with 480 changes on foot, no difference.
- No tile can get slower through the new walks: every old walk to a stop in use is still there with the same time. Not measured on the page itself.
- `check_trips.py`: all trips of the four kinds of day are in the published file with the same times. 565 trips that stood twice are in once.
- Page, on the published version 5e383b7: `country_check.js lithuania` laptop 22 of 22, phone 20 of 20. All 24 hourly values of 211,815 tiles equal the native program's (402 of them without the walk across water). The check needs this line in `COUNTRIES`, and `lithuania: "LT"` among its country codes:
  `lithuania: { name: "Lithuania", apart: true, main: [54.6705, 25.2846, "Vilnius"], near: [49.7567, 6.6518, "Trier Hbf"], inside: [54.8867, 23.9306, "Kaunas"], minutes: [60, 200], search: "Vilnius" },`
- Joined with Latvia: `countries_join` identical hop by hop on all four kinds of day. With the neighbours: `countries_lost.py` 0 (with Estonia too), `countries_changes.mjs` 0 (with Estonia too), no walk shorter than the straight line, `countries_doubles.py` only the two trains named above. From Vilnius the page reaches Rīga, Daugavpils, Suwałki, Białystok and Warszawa.
- No tile is slower with the other country on: tried from Rīga, Daugavpils, Jelgava, Bauska, Vilnius, Šiauliai, Turmantas and Klaipėda, on all tiles of the country the place lies in.
- `countries_seams.py` was not run: it needs the databases of the neighbours, and there is no seam.
- Trains Kraków–Vilnius: arrival in Vilnius is 16:25 on the German clock in both railways' files.

Not checked: buses against a planner; `countries_join` with Poland; Poland–Germany (not joined on this side).
