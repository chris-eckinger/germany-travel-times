# Finland

State: 23 December 2026. Ready, Åland included; joined with Estonia and with Sweden (see "Joined with Estonia and Sweden"). Built with `countries/finland-baltics/build.sh finland`; files in `country-data/finland/`.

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
- **Long works on the railway at Espoo.** `prep/check_closures.py` finds 5.9% of the train calls missing on 7 January, 5.8% on the 8th, 5.5% on the 2nd and 8.4% on the 3rd: it is the coast line west of Helsinki. Trains on Thursday 7 January, against the fullest days in the file: Espoo 170 of 356, Kauniainen 151 of 356, Koivuhovi, Kilo, Kera and Tuomarila 151 of 224 each, Kirkkonummi 107 of 172, Masala 101 of 142, Tolsa and Jorvas 82 of 142. On Sundays the stops from Ilmala to Leppävaara have fewer too (Ilmala 306 of 390). This lasts until August 2027. No earlier date is better, so the map shows the timetable with the works, as it is this winter.

- **Stops in the wrong place and impossible times** (repaired on 23 December). `checks/wrong_stations_live.py` found 61 pairs of stops with a ride between them that no vehicle can make, 0 now; the days before that already had the lines 140, 122B and 78B mended.
  - The call at Grönvik on the ferry to Djupö is left out: the stop of that name lies elsewhere (`countries/finland-repairs.json`).
  - One bus trip of line 65A (Härmän Liikenne) has its stops scattered over the whole country. From the next update it is left out (`leave_out_trips` in `finland-baltics/sources.json`); until then nobody can get on or off. The right stops cannot be told: the minutes of the trip an hour earlier fit it in both directions.
  - The other trips have one time for several stops, or full minutes that do not fit. The minutes are shared by distance between the stops around them (`even_out.py`): 65 trips on Monday to Thursday, 71 on Friday, 4 on Saturday, 5 on Sunday. All arrive at their last stop when the file says.
- **Check-in of the ships** (Tallink, Viking Line): put in by the common rebuild, `country-data/finland/built/ship-check-in.json` says how many minutes and why. `build.sh` does not do it.

## Result

| | Mon–Thu | Fri | Sat | Sun |
|---|---|---|---|---|
| Trips | 59,075 | 60,041 | 38,258 | 32,044 |
| Trains | 1,226 | 1,257 | 1,049 | 971 |
| Metro | 623 | 583 | 503 | 383 |
| Trams | 3,750 | 3,816 | 2,988 | 2,755 |
| Buses | 46,945 | 47,842 | 27,377 | 21,601 |
| Ferries | 6,531 | 6,543 | 6,341 | 6,334 |

About 6,000 of the ferry trips are the small road ferries (Finferries, 47 lines), up to 272 a day on one line. Many run around the clock.

- 49,442 stations, 196 of them with trains. 744,523 tiles on the map (540,830 large, 203,693 small), 5,458,335 residents. 24,793 tiles of open water left out.
- Together 152 MB: `timetable.zip` 65 MB, `land.geojson` 32 MB, `border-strip.bin` 28 MB, tiles 23 MB, trip facts 8 MB. The shore in `land.geojson` is thinned to about 5 m; it has 87,000 islands.

**Clock.** The file uses Finnish time (Europe/Helsinki); the finished files use the German clock, one hour earlier. About 200 trips per kind of day start before 01:00 and moved to the day before. The 198 of Friday are left out, because the table Monday to Thursday already has its own for that night. `timetable.zip` keeps Finnish times.

**Platforms and change times.** Train platforms are named. Helsinki (20 platforms, 1,035 trains) is in the largest class, Pasila (11, 1,035) in the large one. The next ones miss the limit of 8 platforms: Tikkurila 7 (662 trains), Tampere 6 (166), Huopalahti 4 (562). Tikkurila and Tampere are important for changes, so 5 minutes there may be a little short. 2,302 entries for certain trips come from the file itself; 5 entries of other types are left out.

**Next update** (evening of 23 December): lines that run on another weekday or end before Christmas, and walks to stops that a tile lacked. Figures and checks: `countries/finland-baltics/YEAR-END.md`. The walks below are those of the state before.

**Walks chosen by line** (23 December, `walking/README.md`). Besides the nearest stops, a tile now also has walks to farther stops where other lines call: 5,527,051 walks instead of 5,006,823. Changes on foot between stops: 216,864 instead of 121,664. No walk became longer; 527 are gone, all to the stops of the closed trip of line 65A. The tiles and walks grow from 18.7 to 20.2 MB.

## Empty land

| | Tiles |
|---|---|
| No residents | 315,208 |
| No stop within an hour's walk | 408,493 |
| Neither | 263,431 (35% of all) |

582,054 people (11%) live more than an hour's walk from any stop. They are spread over the countryside: no small tile with 150 or more residents is among them.

**No walks over the sea** (corrected on 23 December). Before, 3,520 tiles (10,162 residents) "walked" across the water. Now 8,185 tiles on the map with 6,485 residents have no walk to a stop at all: islands without a served quay, and places more than 18.2 hours on foot from every stop their list names. Where an island has a quay but no path that counts, its tiles get a straight walk over land to stops within 5 km (557 tiles). 126 stops on 111 small pieces of path, mostly islands, use the paths there.

**455 stops on land** (none with trains) lay 500 m to 2 km from the path network and could not be reached on foot. Since 23 December they have a link of 1.25 times the straight line. 37 of the 49,149 stops still have no path.

What larger tiles would save, only where a whole larger tile has no residents. Nothing is decided; the files have the usual sizes.

| Larger tile | Where no residents | Only where also no stop within an hour |
|---|---|---|
| 7 tiles in one (resolution 7) | 133,656 fewer tiles (18%) | 117,150 fewer (16%) |
| 49 tiles in one (resolution 6) | 44,448 fewer (6%) | 40,800 fewer (5%) |

All tiles together are only 20 MB, so the gain in size is small, about 3 MB. It would mostly be fewer tiles to compute and draw.

## For the joining

- Ships abroad are in the file, whole: Helsinki, Turku and Mariehamn to Stockholm and Tallinn. The stops in Tallinn and Stockholm lie at the right berths. Several stops have the plain names "Helsinki", "Stockholm" and "Tallinn"; which is which stands below.
- Not in the file: Eckerö Line and Eckerö Linjen, Vaasa–Umeå, Helsinki–Travemünde, Hanko and Naantali ships, international coaches.
- FlixBus's lines inside Finland come with this official file and are in. Do not add them a second time from FlixBus's own file.
- Overnight ships ride up to 18.25 hours, just over the 16-bit limit of the time files (65,535 seconds); the format lists the true value apart.
- Two trains a day go on from Tornio to Haparanda in Sweden ("Haaparanta pohjoinen"); the station lies at the right place.

## Joined with Estonia and Sweden

The links lie in `country-data/estonia/link-finland` and `country-data/sweden/link-finland`. Build again: `PARTNERS=finland ./build_country.sh estonia joining walking`, the same with `sweden`.

**Which quay is which** (station numbers of Finland's file; the positions are the ships' berths and agree with OpenStreetMap):

| Station | Quay |
|---|---|
| 0 | Stockholm, Viking Line, Stadsgården |
| 1 | Stockholm, Tallink Silja, Värtahamnen |
| 18283, 18284 | Tallinn, Terminal A (Viking Line) |
| 18285 | Tallinn, Terminal D (Tallink) |
| 18450, 19939, 19941 | Helsinki: West Terminal 2, Olympia, Katajanokka |
| 1772, 1774 | Turku: Viking Line, Tallink Silja |
| 57; 255, 256 | Mariehamn; Långnäs |

**Why nobody could change in Stockholm:** walks between stations end at 500 m of path, and from a berth the way leads through the terminal building, which the paths of the map do not cross. The nearest Swedish stops were 524 m and 733 m away. The same held for Tallinn's Terminal D (952 m) and for Turku's Silja berth, which had no footpath at all. Helsinki, Turku's Viking berth, Mariehamn and Långnäs were right.

**Solved** with `walking/add_terminals.py` and the table `countries/terminals.json`: a passage from the berth to the building's street door, and up to 1,000 m on real paths to the stops. Minutes at 4.8 km/h:

| From | To |
|---|---|
| Stockholm, Viking Line | Danvikstull 6.6, Londonviadukten 6.7, Masthamnen 6.8 |
| Stockholm, Silja | Värtahamnen färjeterminal and Stockholm Värtahamnen 9.2, Hangövägen 11.6 |
| Tallinn, Terminal A | Vanasadam 4.3, bus stop at Terminal D 6.5 |
| Tallinn, Terminal D | bus stop at Terminal D 5.6, Uus-Sadama 7.7, Vanasadam 11.8 |

Tallink writes of a bus stop 150 m from its terminal in Stockholm; the stop in the Swedish file lies farther off, so that walk is rather a few minutes too long. Turku's own footpaths (14) are in `country-data/finland/tiles/footpaths.bin`.

**Checked (23 December):**
- Nothing lost (`countries_lost.py`, both pairs, four days): 0 rides lost or slower. No train or bus twice (`countries_doubles.py`, four days). Seams: 0 faults.
- No trip had to be put together, so no group of three countries is needed: the ships Finland - Åland - Sweden run whole in Finland's file, and `link_groups.py` finds none for Finland, Estonia, Latvia and Sweden.
- No tile slower (`slower_tiles.js` with `SITE_BEFORE`, equal tile sizes), Monday to Thursday: from Helsinki, Tampere, Tallinn, Tartu and Rīga with Finland - Estonia; from Helsinki, Turku, Mariehamn, Tornio, Haparanda, Stockholm, Göteborg and Hamburg with Finland - Sweden; from Helsinki, Tallinn and Rīga with all four countries. Also on Friday, Saturday and Sunday, and in the direction to the places on all four kinds of day: Helsinki, Tallinn and Rīga with Finland - Estonia; Helsinki, Stockholm and Haparanda with Finland - Sweden.
- `country_check.js` for Finland and Estonia, laptop and phone, with the link to Estonia alone and with both links; for Sweden with both. With the link to Estonia alone all 24 hourly values from Tallinn and from Helsinki, each country switched on by itself, are those of the native program on every tile.
- The page at laptop and phone size (large tiles far away, small ones nearby). Averages over the day with waiting, from the places: Helsinki - Tallinn 5 h 20, Tallinn - Helsinki 4 h 56, Helsinki - Stockholm 21 h, Stockholm - Helsinki 19 h 26, Haparanda - Tornio 35 minutes.

**Not checked:** the two joins together with Denmark or Norway switched on; the walks at the terminals on the spot.

**To know:**
- **Finland now brings Sweden along**, the way to Germany, and Estonia brings Finland and Sweden, Latvia all three. The page then expects 3.0 to 3.2 GB of memory instead of 1.9 to 2.4, so it warns on phones (limit 2.6) and on computers with up to 8 GB (limit 3.0). With the link to Estonia alone nothing is brought along.
- From Germany Finland is mostly beyond 24 hours; from Hamburg about 1,600 large tiles are reached, around Mariehamn.
- Check-in before a ship is counted since the common update of 23 December (`built/ship-check-in.json`).
- **Germany - Finland is not joined directly.** Germany's file has one stop in Helsinki (Harbour Terminal 2) with 2 coach trips on a weekday and none on a Saturday. With a direct link the page takes Finland for joined and no longer brings Sweden along, the real way there: from Hamburg no Finnish tile was then within 24 hours, against 1,557 with Sweden and Denmark. The finished link is in commit f688e57. It can come in once the page can tell such a side link from a real way.
- Turku is building a joint terminal: Silja is to move in March 2027, Viking Line about 2028. Then look at the berths and the table again.

**Missing ships, looked for on 23 December** in Finland's national catalogue (finap.fi, service search):
- Vaasa - Umeå (Wasaline): listed as GTFS under CC BY 4.0, but the download asks for a login (401). Not loaded.
- Eckerö Line: listed as an interface under CC BY 4.0, which wants a key from an account (401); its departures without a licence. Not loaded.
- Paldiski - Kapellskär (DFDS): no open timetable found.
- Finnlines: also listed (GTFS, CC BY 4.0); not tried.

## Checks

- Every trip was compared with the published file by a separate program (`check_trips.py`): all are there with the same times. The few pairs of trips of line 113 (Korpilahti–Jyväskylä) that it reports have the same start and end times and are paired the wrong way round; both are in the file. 53 trips that stood twice in the file are in once.
- Trains against the operator's printed timetable (VR, valid this winter): Helsinki–Rovaniemi 14:41, 16:46; Vaasa–Helsinki and Helsinki–Vaasa 11:07, 13:27, 20:25, 23:59; Helsinki–Joensuu and back agree.
- Trips near 34 towns are plausible and fewer at weekends (Helsinki 16,424 on a weekday, Tampere 5,257, Turku 4,320, Oulu 2,244, Rovaniemi 400).
- All 583,090 trips of the published file have stop times, and none of its change times is 0 seconds.
- `walking/check_tables.py`: no problems.
- New walks against the plain search in Python (`check_against_plain_search.py`): 200 tiles with 2,137 walks, all the same but two. Both are in the far north-west, where the path pieces near a stop are small: they count here (`--island-component-nodes 10`), the plain search does not know them. Both walks are the same as before.
- `slower_tiles.js`, the same days with the walks of before and of now, seven runs from or to five places on all kinds of day but Friday: no tile slower.

Not checked: buses against an official planner; which towns run buses by phone order only (such trips are not in the file).

**Joined with Norway** (23 December 2026): the link lies in `country-data/norway/link-finland`, the notes in `countries/norway.md`, "Joined with Finland".

**Links made anew for the common update** (23 December 2026, on 2ced6a2a): Finland - Sweden and Finland - Norway with `link_pair.sh`, then `walking/keep_live_link_walks.py`. Seams, doubles and lost rides: 0 on all four kinds of day.
- **Finland - Norway:** 106,615 walks (published 95,732), 286 changes on foot (138), none lost.
- **Finland - Sweden:** 104,709 walks (published 95,888), 194 changes on foot (192). Of the published walks 9,198 belong to small tiles whose large tile is shown whole, so the page never used them; 284 are slower now.
- **494 published walks are left out on purpose** (`countries/link-walks-left-out.json`): they began at a small piece of paths of its own, and the old tables joined those tiles to a path on the other bank of the border river, for example Kihlanki to the Swedish stop Kihlangi in 8 minutes. 343 more begin at such pieces too, on the right bank, and were kept.
- **Still to do where everything comes together:** the second pass (`link_pair.sh ... again`) with the link Sweden - Norway, then `keep_live_link_walks.py` once more.
