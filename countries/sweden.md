# Sweden

Joined with Denmark and Germany (see the last section). Build it again: `countries/sweden/build.sh` (all steps, about 25 minutes on 4 cores with 15 GB of memory).

## Sources (read at the source on 22 December 2026)

| What | File | Licence |
|---|---|---|
| Timetable | GTFS Sverige 2, edition of 20 December 2026: https://data.samtrafiken.se/trafiklab/gtfs-sverige-2/2026/12/sweden-20261220.zip (public archive, no key; 52,395,656 bytes, SHA-256 a64e402ef3959aa4de330cc3458088372e46da4d3464f90e8cde33bee19d6ac6) | CC0 1.0, stated at https://www.trafiklab.se/api/gtfs-datasets/gtfs-sverige-2/ . No credit is required; Samtrafiken / Trafiklab is named all the same. No penalty, liability or update duty |
| Residents | Kontur Population Sweden, 1 December 2026 (`kontur_population_SE_20261201.gpkg.gz`) | CC BY 4.0 |
| Walking paths, coast, outline | https://download.openstreetmap.fr/extracts/europe/sweden-latest.osm.pbf , 21 December 2026 | ODbL |
| Counties, for one check only, nothing of it is delivered | Kontur Boundaries Sweden | ODbL |

One timetable file covers the whole country, so nothing had to be merged. Everything here comes from a cleared source; there is no second, complete version. Nothing for the owner to accept or to click.

The calendar runs from 17 December 2026 to 17 December 2027 and thins out from the middle of June 2027.

## Dates

| | Trains | Buses, trams, underground, ferries |
|---|---|---|
| Monday to Thursday | 7 January | 14 January |
| Friday | 8 January | 15 January |
| Saturday, Sunday | 2 and 3 January | the same |

- `check_closures.py` passes all four train dates: 0.97%, 0.99%, 0.73% and 0.67% of the train calls missing. The limit is 1%, so there is little room.
- **Short on the train dates:** no trains at all Monday to Friday at Ytterby, Kode and Stora Höga, two thirds at Stenungsund (works north of Göteborg, on every weekday looked at in January). About half of the local trains Göteborg – Alingsås. At the weekend two thirds at Enköping.
- Buses on 7 and 8 January still follow the school holidays in several counties (Uppsala, Dalarna, Kalmar, Västerbotten and others), so they come from a week later. Two and three January are normal for weekend buses.

## What is delivered

`country-data/sweden/`: `built/` and `tiles/` as in the shared brief, `border-strip.bin` and `land.geojson.gz` (unpack it to `land.geojson`; about a metre exact). The published `timetable.zip` is not in the repository; its address stands below.

## What was built

| | Mon–Thu | Fri | Sat | Sun |
|---|---|---|---|---|
| Trips | 130,192 | 133,944 | 72,150 | 63,556 |
| Rides from stop to stop | 2,775,966 | 2,859,910 | 1,531,016 | 1,338,246 |
| Double trips left out (each is fully contained in another) | 228 | 219 | 58 | 39 |

48,408 stations (129 of them new with the lines carried on), 618 of them with trains, 113 abroad.

- **Platforms:** the source names none. It gives one stop per stop area and no `parent_station`. Only 68 stops with the same name were joined into 34 stations.
- **Change times:** the source gives its own for every stop area, so the table of `change_scheme.py` is hardly used: 5 minutes at 92% of them, 10 at Lund, Uppsala and Hässleholm, 15 at Göteborg and Malmö, 20 at Stockholm Central.
  - **The engine takes changes of up to an hour**, in the version that follows the one with 13.5 minutes; with the older one these files stop with an error. Seven stations have more and are cut to an hour: Arlanda Central (2 hours in the source), Arlanda terminal 5 bus, Sundsvall Västra, Örebro Södra, and the bus stops Noretgården, Soldatvägen and Persön E4.
  - **Commuter trains and the underground** are not touched by Stockholm Central's 20 minutes: they have stations of their own in the source, Stockholm City (9 minutes) and T-Centralen (7). But Stockholm södra, which only commuter trains serve, has 20 minutes too; the source's value was kept.
  - 1,348 stops have 0 minutes in the source, mostly small bus hubs (18 with trains, none of them large). That is no time a change can take, so the shared table holds there: 3 to 5 minutes.
  - The source also promises connections between certain pairs of trips (0 seconds) and forbids others. As everywhere, neither is used.
- **"S" plus a number** does not occur. Stockholm's commuter trains have plain numbers and count as trains.
- **Route types:** the source uses extended ones. 1501 (taxis run to a timetable, usually to be booked) was decided here: they count as buses. The original number is in the trip facts.
- **Train numbers:** the source leaves `trip_short_name` empty, so the column `train_number` is empty everywhere. For long-distance and regional trains the column `line` holds the train number instead (Öresundståg 1162, Snälltåget 306).
- **Walks between stations** the source names itself and that are longer than our 500 metres were added to `footpaths.bin`, such as Nynäshamn station – ferry terminal and Visby harbour – bus station. Where our own walk is longer than 500 metres and the published one shorter, the published one counts (118 walks). Sweden's own files stay as they were delivered when it is joined; only the folders `link-…` are new.

## Abroad

- Trips are whole. Trains and coaches to Denmark, Norway, Finland, Germany, Austria, Poland and others keep every stop.
- 5,865 stops without boarding and alighting were taken out by the shared code. The frequent ones were looked at: passing times inside Sweden and county borders, no national border point.
- **Four wrong positions in the source, corrected** (`countries/sweden-repairs.json`, 23 December 2026): the bus stations of Zagreb (was in Tyrol) and Wroclaw (280 km too far north), Århus H (32 km off) and Hamburg Airport (10 km off). All are coach stops; the right positions come from Germany's and Denmark's timetables.
- **Impossible times, repaired** (same file, 23 December 2026): on 25 stretches some trips had far too few minutes, mostly 0 to 5, for example Merasjärvi – Vittangi, 17.8 km in 4 minutes; two trips on demand had 9 for 30 km and 35 for 90 km. The missing minutes come from the rides just before or after, the target from other trips on the same stretch, or from the way back; where there are none, from the distance. 82 trips on the four days, 290 arrivals, at most 15 minutes; one trip on demand (Åsen – Idre) starts 25 minutes earlier. No stop is left out, stations and trips keep their numbers. Exception: one Friday taxi trip (Skaulo – Kääntöjärvi) ends 9 minutes later. `checks/wrong_stations_live.py`: open and unexplained 0.

- The file holds some FlixBus trips to Sweden's neighbours (29 on a Monday to Thursday). They can be double with the European FlixBus file.

## Ferries

- **Bornholm:** the ferry Rønne – Ystad is not in Sweden's file but in Denmark's ("Ystad Havn (færge)", 55.42683, 13.82475), four each way on a Monday to Thursday. That stop is about 55 metres from Sweden's "Ystad station" (740000028). Joining Denmark and Sweden there connects Bornholm by train through Malmö.
- **In the file:** Gotland (Nynäshamn and Oskarshamn – Visby) and the boats of the archipelagos.
- **Services whose calendar ends around the turn of the year** (looked up on 23 December 2026; all left out):
  - Blekinge skärgårdstrafik (to 31 December) is an older second set. The boats that sail in winter are in the file a second time, under Blekingetrafiken, and run into March on all four days: Hasslö, Sturkö, Trummenäs, Hanö, Stenshamn. The rest are summer boats by Blekingetrafiken's own page (Karlskrona Fisktorget May to September, Ronneby June to September, Karlshamn May to September).
  - Y-Buss: the coaches Härnösand 23:30 (17 to 22 December) and Stockholm 11:55 (last on 6 January) are extra services; the operator adds them from 17 December to 6 January.
  - Stavsnäs båttaxi to Sandhamn: the operator has published nothing after 10 January yet, so none on Monday to Friday; Saturday and Sunday have its holiday timetable. Waxholmsbolaget's line 16 serves Sandhamn on all four days. To be looked up again in January.
- **Missing in Sweden's and Denmark's file:** Göteborg – Frederikshavn. Helsingborg – Helsingør is missing in Sweden's file only: since 23 December 2026 it is in Denmark's, added by hand (`country-data/denmark/README.md`). Also not in Sweden's: every other ferry abroad (Trelleborg, Malmö, Karlskrona, Karlshamn, Nynäshamn – Poland and Latvia, Stockholm, Kapellskär, Grisslehamn, Strömstad, Umeå, Halmstad). Their ports are in the border strip, with positions given by hand to about a kilometre; the strip reaches 25 km.
- **To Finland and Åland:** the ships of Viking Line and Tallink Silja are in Finland's file; the link `country-data/sweden/link-finland` joins them to Stockholm's stops. Quays, walks and checks: `countries/finland.md`.

**Lines carried on (for the next update; the finished files do not have them yet).** `countries/sweden-carried-on.json` names them, `countries/sweden/carry_lines_on.py` puts them in, and an entry does nothing once the file has the line itself:

- **Skellefteå, 11 lines of Länstrafiken Västerbotten** (204, 205, 207, 210, 211, 212, 217, 218, 220, 226, 229): they end between 18 and 31 December and nothing replaces them. Their trips come from Thursday 17, Friday 18, Saturday 19 and Sunday 20 December 2026 (the file starts on the 17th). That is about 250 trips Monday to Friday, 142 on Saturday, 134 on Sunday, and 129 more stations. 204, 211, 217 and 229 do not run at weekends.
- **Kymmendö and Ornö, Waxholmsbolaget 19:** sails on Monday and Tuesday but not on Wednesday and Thursday. Monday to Thursday takes the 4 trips of Tuesday 12 January 2027.
- **Not carried on, Karlskrona** (Inlängan, Stenshamn, Ungskär): the ship 910 runs every day, but no bus stops within a kilometre of its quay Yttre Park; Gisslevik is about 2 km away. No path is missing.

**Numbers:** with the `station-ids.txt` of the published version in `data/sweden/raw/`, all 48,279 stations keep their number and the new ones follow. Trips do not keep theirs, so the links have to be made again. `station-ids.txt` is not in the repository; building the version before from the same `timetable.zip` writes it.

## Tiles and walks

- **816,519 coarse tiles** and 413,609 fine ones (59,087 coarse tiles are split); 1,171,041 on the map. 40,983 were left out as open water. 10,587,215 residents, 495 outside all tiles.
- **Sea around Gotland:** a ring of territorial sea has no coastline of its own. A version of `make_tiles.py` that takes islands as closed rings only counts that sea as land: 20,575 tiles too many. The version here lets the islands vote for the sea around them; its result is byte for byte that of the original slow method.
- **Homes on the shore:** 5,850 tiles have their centre in the water but residents, 162,000 in all. They are kept (`make_country_tiles.py` with the whole outline).
- **Small islands:** 271 small pieces of the path network on 270 islands count although they have under 1,000 nodes (`countries/sweden/count_island_paths.py`). Otherwise about 13,000 residents and 84 stops would be tied to the next shore across the water.
- 219,243 tiles have a stop within 800 metres. 31,919 have no path within reach and use straight lines (islands without paths, the empty north). 530,974 walks of 18.2 hours or more were left out.
- **No walks over the sea** (`walking/pack_own_tables.py`): before, 7,055 tiles with 27,626 residents walked across water, because their island has no path that counts. Those walks are gone. Norway and Finland count as land (`land_around.py`); without them 2,800 tiles near the border would have lost their walks wrongly. A tile that lost walks gets straight lines to the three nearest stops within 5 km that it reaches over land, mostly the island's own quay (1,046 tiles).
- **Farther stops, chosen by line** (23 December 2026, `walking/README.md`, "Chosen by line", default options): 54,768 coarse tiles gain 125,591 walks to stops and 166,178 fine ones 475,782, up to 4 km; 99,368 walks between stations instead of 46,974, up to 1,000 metres. Compared with the tables before: no walk got longer, and only those to "Plutonsvägen endast för förare" are gone (28), a stop where only drivers may get on. The walks over the sea left out are the same tiles as before. Tile files 28.99 MB instead of 27.41.
- **Missing stops** (23 December 2026, `build.sh missing`, 10 rounds): 8,965,013 walks to stops instead of 7,790,525. Residents in tiles 10 minutes or more too slow, on 12 places that chose nothing: 283,000 to 23,000 for an average place, 1,225,000 to 180,000 for at least one, measured before the sea rule and before 19,208 walks of the published version that the new lists no longer held were put back (`KEEP=<commit> build.sh pack`). Every published walk is still there with the same time.
- **Piers without a change to a stop on land** (`walking/harbour_walks.py`, run on `footpaths.bin` after `build.sh pack`): 13 of 215 get real ways of up to 3 km. Kungshättan is left out by hand: `connect_stops.py` links this island to the mainland across Lake Mälaren, because it looks for the sea only; to be repaired.
- **For a summer timetable:** the way to Tranholmen uses a floating bridge that is there in winter only ("Vinterbron", `seasonal: winter`); take it out then.
- **Without any walk to a stop:** 14,667 tiles, 18,991 residents (before: 9,729 tiles, 697 residents). Most are islands without a stop. On some a ferry runs that the source does not contain: Fårö, Rörö, Hyppeln. A few lie on an island with a quay, but across a bay.
- **124 country bus stops**, no train station, stood 500 metres to 2 km from the path network and could not be reached. They now have a link over land (`walking/connect_stops.py`).
- 183 stations have no walking path: 113 lie abroad, most others stand in the sea or on islands without paths.

**Empty tiles (nothing decided).** 519,725 coarse tiles (64%) have neither residents nor a stop within 800 metres, 44% of the tiles on the map.

| Larger tiles where every small one is empty | Tiles on the map |
|---|---|
| as now | 1,171,041 |
| H3 size 7 (seven tiles in one) | 927,687 (21% fewer) |
| size 7, and size 6 where possible | 916,545 (22% fewer) |
| empty tiles left out altogether | 651,316 (44% fewer) |

## Checks

| Check | Result |
|---|---|
| 8,000 trips read from the published file by separate code, stop by stop | all equal; no trip on a wrong date |
| Trip facts of all trips against the published file, and their order | equal |
| Nothing lost when loading: the file has 360,106 trips, all with stop times, 7,776,840 rows; the same is in the database | equal |
| Clock across the border: rides that arrive before they leave; the buses between Haparanda and Tornio | none; 0 to 9 minutes, so no hour is off |
| Stations left double by the merging (same name within 200 metres) | none |
| Packed, full and database tables of all four days (`verify_outputs.py` without its two lines for the German ticket rule) | equal |
| The engine with Sweden's files against the plain search (`independent.mjs`, three places, weekday and Saturday) | 240 of 240 samples equal |
| Walking tables against their rules (`check_tables.py`), and 120 tiles and 120 stations by a plain search | no problem; 0 of 817 walks to stops and 0 of 234 walks between stations differ |
| Stations and trips in each of the 21 counties | plausible; Gotland has no trains, which is right |
| Earliest arrivals between known places, all four days, read by eye | plausible: Stockholm 07:00 – Göteborg 10:47, Malmö 12:42, Kiruna 09:13 the next day, Visby 15:00 |

## Not checked

- The engine with change times above 13.5 minutes: its new version was not published yet. The engine check above ran with the times cut to 13.5 minutes; run `independent.mjs` again after the joining.
- No comparison with the official journey planner: it needs a key.
- Whether the booked buses and taxis really run without a booking.
- Works that last the whole timetable look normal to the closure check.

## Joined with Denmark and Germany

The links lie finished in `country-data/sweden/link-denmark` and `link-germany`. Build them again when the files of Denmark, Germany or Sweden change: `./build_country.sh sweden joining walking`.

- **Denmark:** the Öresund trains are in both files, to the second; 84 of them are joined on a weekday. **Germany:** 7 joined trips on a weekday, 12 to 13 on the other days, all FlixBus. The day train Hamburg - Stockholm (Snälltåget) runs whole.
- **Kalmar** stands 2.6 km off in the Danish file. `prep/link_countries.py` (`misplaced_end`) allows a last stop to be up to 3 km off when the rest of the trip agrees; without it about 25 trains stayed twice.
- **Copenhagen Airport** (repaired 23 December): in the link with Germany the train station was one with a coach stop 474 m away, so a change there was too fast when Denmark was off. They are two stops now.
- **Checked:** no ride inside a country is lost or slower on any of the four days (`checks/countries_lost.py`), and no tile gets slower on the page from København, Hamburg or Malmö.
- **Still twice, harmless:** a few trains and FlixBus coaches (`checks/countries_doubles.py`).
- **In neither file:** the ferries Göteborg - Frederikshavn and from Trelleborg or Malmö to Germany.
- **D-Ticket:** covers nothing in Sweden, so the step `ticket` is not needed.
