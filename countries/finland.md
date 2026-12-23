# Finland

State: 23 December 2026. Ready, standing alone, Åland included. Built with `countries/finland-baltics/build.sh finland`; files in `country-data/finland/`.

## Sources

| What | Address | Licence |
|---|---|---|
| Timetable, whole country: trains, metro, trams, buses, ferries | `https://mobility.mobility-database.fintraffic.fi/static/finland_gtfs.zip` (fetched 22 December 2026) | CC BY 4.0 |
| Walking paths, outline, water | OpenStreetMap, Finland, December 2026 | ODbL, "© OpenStreetMap contributors" |
| Residents | Kontur Population, Finland | CC BY 4.0, name Kontur |

Credit to show for the timetable, after Fintraffic's own example: "Source: Fintraffic / digitraffic.fi, license CC 4.0 BY", with links to the source and the licence, and the words that we changed the data.

## Days

| Lines | Mon–Thu | Fri | Sat | Sun |
|---|---|---|---|---|
| Trains and ferries | 7 Jan | 8 Jan | 2 Jan | 3 Jan |
| Buses, trams, metro | 14 Jan | 15 Jan | 2 Jan | 3 Jan |
| Åland (buses, island ferries) | 22 Dec | 22 Dec | 26 Dec | 27 Dec |
| Bus operators J. Vainion Liikenne and Y. Makkonen | 22 Dec | 22 Dec | 2 Jan | 3 Jan |

- Buses are 3% fewer on 7 and 8 January, right after Epiphany, so they come from a week later.
- The file ends the calendars of Åland and of the two bus operators on 31 December. 22 December is in the school holidays, so school trips of these two operators are missing.
- **Calendars that end at New Year** (repaired on 23 December): 61 trips on Monday to Thursday, 56 on Friday, 15 on Saturday and 11 on Sunday, the ferry Kasnäs–Hiittinen among them, run in December and had nothing after it. They are shown with their December times, the ferry with its departures of January. What was added, left out and checked: `countries/finland-baltics/YEAR-END.md`. The old station numbers stay; new stops stand at the end.
- **Long works on the railway at Espoo.** `prep/check_closures.py` finds 5.9% of the train calls missing on 7 January, 5.8% on the 8th, 5.5% on the 2nd and 8.4% on the 3rd: it is the coast line west of Helsinki. Trains on Thursday 7 January, against the fullest days in the file: Espoo 170 of 356, Kauniainen 151 of 356, Koivuhovi, Kilo, Kera and Tuomarila 151 of 224 each, Kirkkonummi 107 of 172, Masala 101 of 142, Tolsa and Jorvas 82 of 142. On Sundays the stops from Ilmala to Leppävaara have fewer too (Ilmala 306 of 390). This lasts until August 2027. No earlier date is better, so the map shows the timetable with the works, as it is this winter.

- **Stops in the wrong place and impossible times** (repaired on 23 December). `checks/wrong_stations_live.py` found 61 pairs of stops with a ride between them that no vehicle can make, 0 now; the days before that already had the lines 140, 122B and 78B mended.
  - The call at Grönvik on the ferry to Djupö is left out: the stop of that name lies elsewhere (`countries/finland-repairs.json`).
  - One bus trip of line 65A (Härmän Liikenne) has its stops scattered over the whole country. Nobody can get on or off any more.
  - The other trips have one time for several stops, or full minutes that do not fit. The minutes are shared by distance between the stops around them (`even_out.py`): 65 trips on Monday to Thursday, 71 on Friday, 4 on Saturday, 5 on Sunday. All arrive at their last stop when the file says.
- **Check-in of the ships** (Tallink, Viking Line): put in by the common rebuild, `country-data/finland/built/ship-check-in.json` says how many minutes and why. `build.sh` does not do it.

## Result

| | Mon–Thu | Fri | Sat | Sun |
|---|---|---|---|---|
| Trips | 59,136 | 60,097 | 38,273 | 32,055 |
| Trains | 1,226 | 1,257 | 1,049 | 971 |
| Metro | 623 | 583 | 503 | 383 |
| Trams | 3,750 | 3,816 | 2,988 | 2,755 |
| Buses | 46,992 | 47,882 | 27,380 | 21,604 |
| Ferries | 6,545 | 6,559 | 6,353 | 6,342 |

About 6,000 of the ferry trips are the small road ferries (Finferries, 47 lines), up to 272 a day on one line. Many run around the clock.

- 49,216 stations, 196 of them with trains. 744,523 tiles on the map (540,830 large, 203,693 small), 5,458,335 residents. 24,793 tiles of open water left out.
- Together 156 MB: `timetable.zip` 65 MB, `land.geojson` 32 MB, `border-strip.bin` 28 MB, tiles 20 MB, trip facts 8 MB. The shore in `land.geojson` is thinned to about 5 m; it has 87,000 islands.

**Clock.** The file uses Finnish time (Europe/Helsinki); the finished files use the German clock, one hour earlier. About 200 trips per kind of day start before 01:00 and moved to the day before. The 198 of Friday are left out, because the table Monday to Thursday already has its own for that night. `timetable.zip` keeps Finnish times.

**Platforms and change times.** Train platforms are named. Helsinki (20 platforms, 1,035 trains) is in the largest class, Pasila (11, 1,035) in the large one. The next ones miss the limit of 8 platforms: Tikkurila 7 (662 trains), Tampere 6 (166), Huopalahti 4 (562). Tikkurila and Tampere are important for changes, so 5 minutes there may be a little short. 2,302 entries for certain trips come from the file itself; 5 entries of other types are left out.

**Walks chosen by line** (23 December, `walking/README.md`). Besides the nearest stops, a tile now also has walks to farther stops where other lines call: 5,527,051 walks instead of 5,006,823. Changes on foot between stops: 216,864 instead of 121,664. No walk became longer; 527 are gone, all to the stops of the closed trip of line 65A. The tiles and walks grow from 18.7 to 20.2 MB.

## Empty land

| | Tiles |
|---|---|
| No residents | 315,208 |
| No stop within an hour's walk | 408,493 |
| Neither | 263,431 (35% of all) |

582,054 people (11%) live more than an hour's walk from any stop. They are spread over the countryside: no small tile with 150 or more residents is among them.

**No walks over the sea** (corrected on 23 December). Before, 3,520 tiles (10,162 residents) "walked" across the water. Now 8,139 tiles on the map with 6,093 residents have no walk to a stop at all: islands without a served quay, and places more than 18.2 hours on foot from every stop their list names. Where an island has a quay but no path that counts, its tiles get a straight walk over land to stops within 5 km (557 tiles). 126 stops on 111 small pieces of path, mostly islands, use the paths there.

**455 stops on land** (none with trains) lay 500 m to 2 km from the path network and could not be reached on foot. Since 23 December they have a link of 1.25 times the straight line. 37 of the 49,149 stops of that time still have no path.

What larger tiles would save, only where a whole larger tile has no residents. Nothing is decided; the files have the usual sizes.

| Larger tile | Where no residents | Only where also no stop within an hour |
|---|---|---|
| 7 tiles in one (resolution 7) | 133,656 fewer tiles (18%) | 117,144 fewer (16%) |
| 49 tiles in one (resolution 6) | 44,448 fewer (6%) | 40,800 fewer (5%) |

All tiles together are only 20 MB, so the gain in size is small, about 3 MB. It would mostly be fewer tiles to compute and draw.

## For the joining

- Ships abroad are in the file, whole: Helsinki, Turku and Mariehamn to Stockholm and Tallinn. The stops in Tallinn and Stockholm lie at the right harbours. Two harbours have several stops with the plain names "Helsinki", "Stockholm" and "Tallinn".
- Not in the file: Eckerö Line and Eckerö Linjen, Vaasa–Umeå, Helsinki–Travemünde, Hanko and Naantali ships, international coaches.
- FlixBus's lines inside Finland come with this official file and are in. Do not add them a second time from FlixBus's own file.
- Overnight ships ride up to 18.25 hours, just over the 16-bit limit of the time files (65,535 seconds); the format lists the true value apart.
- Two trains a day go on from Tornio to Haparanda in Sweden ("Haaparanta pohjoinen"); the station lies at the right place.

## Checks

- Every trip was compared with the published file by a separate program (`check_trips.py`): all are there with the same times. The few pairs of trips of line 113 (Korpilahti–Jyväskylä) that it reports have the same start and end times and are paired the wrong way round; both are in the file. 53 trips that stood twice in the file are in once.
- Trains against the operator's printed timetable (VR, valid this winter): Helsinki–Rovaniemi 14:41, 16:46; Vaasa–Helsinki and Helsinki–Vaasa 11:07, 13:27, 20:25, 23:59; Helsinki–Joensuu and back agree.
- Trips near 34 towns are plausible and fewer at weekends (Helsinki 16,424 on a weekday, Tampere 5,257, Turku 4,320, Oulu 2,244, Rovaniemi 400).
- All 583,090 trips of the published file have stop times, and none of its change times is 0 seconds.
- `walking/check_tables.py`: no problems.
- New walks against the plain search in Python (`check_against_plain_search.py`): 200 tiles with 2,137 walks, all the same but two. Both are in the far north-west, where the path pieces near a stop are small: they count here (`--island-component-nodes 10`), the plain search does not know them. Both walks are the same as before.
- `slower_tiles.js`, the same days with the walks of before and of now, seven runs from or to five places on all kinds of day but Friday: no tile slower.

Not checked: buses against an official planner; which towns run buses by phone order only (such trips are not in the file).
