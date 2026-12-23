# Norway

State: 23 December 2026. Joined with Sweden, Denmark, Germany and Finland, ready to publish (last sections). Files: `country-data/norway/`.

## Sources

| What | Address | Licence |
|---|---|---|
| Timetable, all of Norway (Entur, GTFS "basic", 113 MB, 22 Dec 2026, no key) | <https://storage.googleapis.com/marduk-production/outbound/gtfs/rb_norway-aggregated-gtfs-basic.zip>, described at <https://developer.entur.org/stops-and-timetable-data> | NLOD 2.0, <https://data.norge.no/nlod/no/2.0>, stated at <https://developer.entur.no/terms-of-service> |
| Walking paths, 21 Dec 2026 | <https://download.openstreetmap.fr/extracts/europe/norway-latest.osm.pbf> | ODbL, © OpenStreetMap contributors |
| Residents, edition 1 Nov 2023 | Kontur population | CC BY 4.0 |

**Credit:** "Inneholder data under Norsk lisens for offentlige data (NLOD) tilgjengeliggjort av Entur AS." Duties: link the licence, say that the data was changed, do not suggest that Entur endorses the site, do not mislead. The sentences are in `countries.json`. Entur asks for at most one download in 24 hours.

## Dates

| | Buses, trams, underground, boats | Trains |
|---|---|---|
| Monday–Thursday | 7 Jan 2027 | 7 Jan |
| Friday | 8 Jan | 8 Jan |
| Saturday | **9 Jan** | 2 Jan |
| Sunday | 3 Jan | 3 Jan |

- `prep/check_closures.py`: 0.00% of the train calls missing on all four train dates.
- From 9 to 25 January the line Oslo–Lillestrøm is largely closed, so trains must not come from those days.
- On Saturday 2 January Oslo runs 14% fewer trams and 12% fewer underground trains than usual; on 9 January it is normal.

## Result

| | Trips | Hops | of these trains |
|---|---|---|---|
| Monday–Thursday | 73,747 | 1,765,407 | 1,597 |
| Friday | 74,843 | 1,792,331 | 1,610 |
| Saturday | 38,132 | 942,221 | 1,053 |
| Sunday | 28,141 | 659,274 | 1,054 |

- 50,681 stations, 401 of them with trains. A weekday also has 1,959 tram, 1,023 underground, 6,147 boat and 198 funicular trips.
- 131 MB in all, largest file 50 MB (`timetable.zip`).
- **Change times:** the file gives none for whole stations, only 78,679 entries for certain trips or lines, which are not used. Platforms are named. Largest class: Oslo S (1,066 trains, 18 platforms); large: Lillestrøm (512, 8). The next busiest are Nationaltheatret, Skøyen, Lysaker (about 750 trains each) and Asker (526), but they really have only 4 to 6 platforms, so they stay ordinary. `BRIEF.md` expects the five largest in the top classes; here that would be wrong.
- `trip-facts`: the file has no train numbers (`trip_short_name` is empty). Lines are RE10, F4, R12 and so on.
- 3,065 trips listed under railway lines are replacement buses and count as buses. They follow the train date.
- The coastal steamer runs for up to 11 days. Everything after 72 hours is a trip of its own that starts three days later; its id ends in `#3`, `#6` or `#9`.

## Abroad

- Trips abroad are whole, also those that never touch Norway: trains and coaches in Sweden, to Copenhagen, Hamburg, Berlin, Prague and Austria (Öresundståg, Snälltåget, VY Bus4You, FlixBus and others).
- **Twice when joined:** these trips are also in the files of Sweden, Denmark and Germany. FlixBus (39 trips on a weekday) comes with Entur's file under NLOD; the European FlixBus file has them too.
- No foreign stop with a missing position; the positions south of 57.7° were read through and look right. The others abroad were not checked.
- **Services on request:** the file does not mark them; they count as scheduled (`DECISIONS.md`, 20 December 2026). By their names 71 of about 73,700 trips on Thursday, among them Snelandia's "Fleks" buses. Snelandia's fast boats also call at nearly all their quays only when booked two hours ahead ([operator's page](https://snelandia.no/reise/bestillingsreiser/bestill-signalanlop-pa-bat/), read on 23 December 2026).
- **Lines that end at New Year:** one is to be carried on, airport bus FB55. `lines_that_end.py` (branch `claude/ideas-medical-imaging`) found seven on 23 December 2026. The file holds only part of the trips before 21 December, so the days to compare with are 22 and 23 December.
  - Vy Bus4You 300, 500 and 700 stop on 27 December or 2 January and are left out: most likely extra coaches for the holidays. The Swedish file has no trip of them in January either, and there each departure runs on only 1 to 5 days between 20 December and 2 January. The regular lines 600, 400 and 200 serve the same places and go on to March. Not confirmed by the operator, whose sites give no timetable or refuse programs.
  - Farte M1S (Langesund) stops on 23 December and is left out: line M1 keeps its 139 trips a day, and the stops go from 64 trips to 43.
  - **Airport bus FB55 (Bergen airport - Flesland quay) is carried on** with `prep/add_ended_lines.py`: its 10 trips of Tuesday 22 December, on our Thursday and Friday; the file has no weekend for it. Else its stop at the quay would have no trip. [Skyss](https://www.skyss.no/reise/flyplassar/) names it as a regular line, and the boats it waits for (2075, 2080) keep their times in January. The stop is station 50,681, the last one. Not confirmed by a timetable for January.
  - Not real losses: an outdated second copy of the ferry Lauvvik - Oanes (the winter timetable is there and is the [operator's](https://hogsfjordferja.no/ruteplan-priser/)), and extra December trips of bus M1 in Kristiansand.
- **Ferries abroad:** only Fjord Line, Bergen–Stavanger–Hirtshals–Kristiansand and back. Missing: Color Line (Oslo–Kiel, Larvik–Hirtshals, Sandefjord–Strömstad), Oslo–Denmark, and whatever else its operators do not give to Entur. The border strip has the ports of Oslo, Sandefjord, Larvik, Kristiansand, Stavanger and Bergen, so these ferries can be joined later. The positions of Sandefjord, Larvik, Kristiansand and Bergen are approximate.
- `links` names Sweden, Finland, Denmark and Germany. Russia is left out: no trips in the file.

## Tiles and walks

- 626,708 coarse and 200,543 fine tiles, 5,471,098 residents (5,028 more lie outside the tiles). 14,323 tiles left out as water. Svalbard and Jan Mayen left out.
- **Empty land:** 440,768 coarse tiles (70%) have neither residents nor a stop. Resolution 7 where all of them are empty: 29% fewer tiles in all (798,602 to 566,322). Resolution 6: 13% fewer. Not decided.
- **Packed again on 23 December:** walks of 18.2 hours or more and walks over the sea are left out (`countries/README.md`). Over the sea: 116,472 walks in 29,491 tiles (30,561 residents), of which 15,276 tiles (17,037 residents) have no walk to a stop any more. Mostly small islands without a served quay. Walks through Sweden, Finland and Russia stay. Then 4,334 tiles on islands got straight lines to stops within 5 km over land, so 2,000 tiles (2,292 residents) have a walk again. **In all, 14,949 coarse tiles (14,827 residents) have no walk to any stop.**
- **553 bus stops on the mainland** lay 500 m to 2 km from the path network, because the road beside them is not open to walkers in OpenStreetMap. They are linked to it over land (`walking/connect_stops.py`); no train station among them. Oteråga station keeps only its own small piece: the next large one is across the fjord.
- 598 small pieces of the path network count, because 751 stops lie there and no large piece is within 500 m.
- 34,851 tiles have a straight line times a factor instead of a path for at least one kind of day. 197 stations have no path within 500 m.

## Checks

- **Published times:** 2,500 random trips of each kind of day, read from the published file by a separate reader: all times equal. Two parts of the coastal steamer were not compared. For Saturday the times were compared, but not separately whether every trip runs on the date meant for it.
- **Built again** from the shortened `timetable.zip`: every timetable file is identical.
- **Entur's planner,** 7 January, 10 connections, flights excluded: six arrivals equal (Oslo–Bergen 15:00, Stavanger–Kristiansand 13:31, Lillestrøm–Drammen, Molde–Ålesund, Geilo–Hamar, Oslo underground). Bergen–Voss and Tromsø–Narvik equal to the minute or one minute apart in a first query, later in the second. Oslo–Trondheim 6 and Trondheim–Bodø 12 minutes earlier in ours. That comparison used 2 minutes per change, not the change times of the site.
- **Tiles:** the version of the Swedish branch gives exactly the same 625,140 tiles before the shore tiles are added.
- **Walks:** `check_tables.py` without problems; `check_against_plain_search.py` on 120 tiles, 698 entries, no difference.

## Not checked, known limits

- The land area was not compared with official figures.
- Islands without a served stop are still tied to the nearest large piece of paths, straight across the water. A quay within 500 m of paths on the other side of a sound is tied to that side.
- Walks longer than about 18 hours are cut to that value.
- 132 weekday trips have the same ends and times as another trip but other stops on the way; they stay.
- Works that last as long as the timetable cannot be seen by the closure check.

## Impossible times, repaired on 23 December 2026

`checks/wrong_stations_live.py` found 38 pairs of stops with rides no vehicle can make (25 km in 0 minutes). None was a stop in the wrong place: the times were wrong. `countries/norway-repairs.json` holds the repairs with their reasons; none is left, and none is only "explained".

- **Mostly the minutes stood at the neighbouring ride:** 0 minutes for 7 km, then 10 for 1.6 km. The calls between two right times are moved, by the time other trips take, or by distance where there is no other trip. Many are stops of coach NW420 Bergen - Voss.
- **Line 106 Rovaniemi - Tromsø** has its stops in Finland in Finnish time, an hour ahead. They are now an hour earlier.
- **A few trips run 3 to 6 minutes later** from the impossible ride on (boat 395, coach NW431, buses 792 and 806): nothing in the trip could give the time.
- **Left out:** the calls of express boat 2080 at Møkster and Litlakalsøy on Sunday evening; there was no room for right times.
- **Spread out:** 6 trips a day from Monday to Friday (Ruter 434, 447 and 449, Agder 589) have a time only every few stops, repeated at all the stops between. The minutes are now shared out by distance (`prep/spread_times.py`), so that these buses need not be closed. After the last given time they run on at their average speed.
- 41, 40, 15 and 25 trips changed (Monday to Thursday, Friday, Saturday, Sunday). Station and trip numbers stay, and no link uses one of these trips. Not compared with Entur's planner.

## Joined with Sweden, Denmark and Germany

Links in `country-data/norway/link-*`, groups in `country-data/groups/` (copy them to `data/groups/`, or run `prep/link_groups.py`). Build them again when a file of one of the countries changes: `./build_country.sh norway joining walking`, then `prep/link_groups.py` over all countries.

- **Oslo – Göteborg:** four through trains a day, all from the Swedish file; for example 8:14 to 11:46.
- **Trondheim – Storlien:** a replacement bus, twice a day each way (7:06 to 9:02), in both files. The train to Östersund leaves 14 to 30 minutes later.
- **Narvik – Kiruna:** two trains a day each way, one of them the night train to and from Stockholm.
- **Trips in three files:** the Öresund trains, Snälltåget and coaches stand in the files of Denmark, Sweden and Norway. The groups `denmark-sweden-norway` (80 trips on a weekday in place of 380) and `germany-sweden-norway` (1 in place of 2) put them together.
- **Still twice, harmless:** bus 111 Halden – Strömstad, coaches Oslo – København and Hamburg – Oslo (their stops differ from file to file), 9 trains.
- **Ferries abroad do not count.** Fjord Line Kristiansand – Hirtshals is in Norway's file, but its quay in Hirtshals has no walk to a Danish stop or tile (the station is 900 m away). The others are in no file. The page says so.
- **D-Ticket:** covers nothing.

**Why it was held back, and what was repaired (23 December).** With Norway on, some places became slower. Each time a station was mistaken or a stop was lost:

1. Malmö C had the change times of a German coach stop: a station now has those of the country it lies in.
2. "Stockholm City" was one with Stockholm C when Denmark was on (`prep/link_countries.py`: two train stations with different names stay two unless trips confirm it).
3. The coach stops beside Malmö C and Helsingborg C became one with the station through Norway's file, although the link Germany – Sweden keeps them apart. **The same mistake was live between Germany and Sweden:** trains at Copenhagen Airport left from a coach stop 474 m away. The rule "kept as two stations as in the country they lie in" in `link_countries.py` covers all three. It needs the links with the third country, so run the joining a second time once all links are there. The walk between the two stops goes into the link as well (`prep/apart_walks.py`): with Sweden switched off nothing else would hold it.
4. A group closed coach trips with a stop that the whole trip does not have (Lübeck bus station). Such a version now stays open beside it (`prep/link_groups.py`).
5. Narvik: the Swedish trains stopped at "Narvik station" and the buses at "Narvik stasjon", 40 m apart, and no walk joined them. From Narvik nobody got to Kiruna, and no check said so; the map did. The joining now reads "stasjon" like "station", and "busstation" like "bussterminal". Thirteen more pairs came with it, among them Moss, Fredrikstad, Hell and Kongsvinger.

**Measured afterwards** (`checks/site/slower_tiles.js`, equal tile sizes, final files): 16 runs from or to Stockholm, Göteborg, København, Malmö, Hamburg, Berlin and Oslo, spread over the four kinds of day, each with Norway, Sweden, Denmark and all three added. No tile of any country is slower. The walks of point 3 came after that; with them `checks/countries_slower.mjs` finds nothing slower through Norway, and five of the runs were repeated on the public page of that day. There Norway slows nothing either. `checks/countries_slower.mjs` names the station behind a slowdown in half a minute.

**What stays, with Denmark added to the others, not with Norway:** on the public page of 23 December, whose "Overall" leaves the night out, 606 Swedish tiles near Hörby are up to 2.9 minutes slower from Hamburg on a weekday, and 492 German ones near Schleswig up to 0.4 minutes to Göteborg on a Saturday. København H takes 6 minutes for a change in its own file and 5 in the others (decided on 23 December), and one train leaves Schleswig a minute earlier in the Danish file. With equal change times only that train is left.

**Estimated walks:** stops of the Swedish and Danish files in Norway that no path of the link reaches, such as Sarpsborg Alvim, Moss Mosseporten and Vikhammar, have walks by the straight line times 1.2 to the Norwegian stops within 500 m. The same for stops of Norway's file in the other countries, such as Berlin Südkreuz, Rødby and Rovaniemi.

**Built again for the common update (23 December, afternoon),** on the final files of all countries: Germany - Denmark, Germany - Sweden, Denmark - Sweden, and Norway with Germany, Denmark and Sweden.

- Against the links of the live page: joined trips and shared stations the same, except Germany - Sweden (62 to 66 stations; 7 to 6 joined trips on a weekday, 13 to 7 on a Saturday, because Germany's new file has coaches with other stops and times than Sweden's) Germany - Norway (46 to 43 stations, one joined trip on a Saturday where there was none) and Denmark - Sweden (74 to 75 stations).
- Walks lost (`checks/link_walks_lost.py`): none in the pairs with Norway and in Denmark - Sweden. Germany - Denmark lost 306 of 3,734: 167 at small tiles that no country has any more, the others looked at have a nearer stop now.
- `countries_lost.py`: 0 rides lost or slower in all six pairs. `countries_near_stops.py`: 0 gaps.
- `slower_tiles.js` with Denmark, Sweden, Norway and Finland: from Hamburg (Friday, and Saturday with Estonia too), Oslo and Helsinki (weekday) nothing slower, except the known Swedish tiles near Hörby with Denmark added (529 on the Friday, at most 2.5 minutes).
- **For the next update:** some coaches between Germany and Sweden stand in both files with different times and are counted twice (10 on a Saturday).
- **Not checked:** Sunday; the direction to the places.

## Joined with Finland

Link in `country-data/norway/link-finland`. The walks take 9 to 19 minutes with `walking/target/release/build_walking_tables`; nothing had to be cut.

- **Only in Norway's file:** 11 crossings on a weekday: Tromsø – Kilpisjärvi – Rovaniemi (two coaches each way), Karasjok – Karigasniemi (3), Tana bru – Nuorgam (4). On Saturday and Sunday only the coaches. No trip is in both files.
- **Stations:** 4 are one station in both files, the others have a walk to the Finnish stop beside them. Names differ by language ("bussterminal", "linja-autoasema").
- **Clock:** Finnish places are on the German clock in both files.
- **Checked on 23 December 2026** on the public page with Germany, Denmark, Finland, Sweden and Norway: no ride lost on any kind of day; tile runs from Rovaniemi (weekday) and Hamburg (Friday) and to Oslo (Saturday), adding each country in turn: nothing slower except the two slowdowns with Denmark named above; the page check for Norway, Finland and Sweden at laptop and phone size; visits to Tromsø, Rovaniemi and Karigasniemi. Rovaniemi - Tromsø takes 796 minutes on average on a weekday, 1,131 before one could change at Rovaniemi bus station.
- **Not checked:** Estonia, Latvia and Lithuania on together with Norway. The Swedish-Finnish link used for this was that of 23 December from its own branch.
- **Small gap left:** at Kilpisjärvi one can change from the Norwegian coach to two Finnish stops, not to the third one 42 m away (Neste/Kilpishalli, piha).

## Places with no way out on the Thursday, 23 December 2026

Some places are linked to the rest of the country on other weekdays only. `line_days` in `countries.json` gives 19 lines trips of the nearest ordinary day from 11 to 13 January, found with `checks/other_days.py` (rule: `DECISIONS.md`).

- **60 trips** are in, 2 of them in place of the same tour; the Thursday has 73,805 trips instead of 73,747. No station loses its service; 93 stations get their first trip on that day, 101 more are linked to the rest.
- **Among the places:** Digermulen (buses 721 and 724), Medby and Skaland on Senja (365), Skjånes and Nervei (boat B360, bus FLEKS816), Bugøynes (FLEKS832). About 2,700 more residents have a linked stop within an hour's walk.
- **Boat B320** has 8 sailings on that day, in truth 2 or 3: no single day serves all its quays (13 January three of them, 12 January Kårhamn).
- **Left out by hand:** bus 240 to Ruten Fjellstue and Kamfoss. It goes there only from 18 January to 2 April, and its stops there have no trip on any of the four days.
- **Stay cut off by the rule** (fewer than three days a week): for example Berle (bus 265, Friday only) and Gjesvær and Skarsvåg (FLEKS815, Tuesday only). Hilstad has a way out only on Friday and Sunday.
- **Done with** `prep/add_line_days.py` on the finished files, so no other trip and no station got another number. All 60 trips compared with the timetable file by a separate reader: every stop and time equal.
- **Still to do:** the links; their `built-for.json` name the files before this change.

## Walks with the missing stops, 23 December 2026

Made with `walking/walks_by_line.sh` and `walking/missing_stops.sh` (10 rounds) on the same path network and tiles, then `pack_own_tables.py`, then `keep_earlier_walks.py`. With `WALK_OPTIONS="--island-component-nodes 10"`: a first run without it joined tiles of small islands to the mainland and was thrown away; the script now stops in that case.

- **Residents 10 minutes or more too slow** for an average place: 149,000 before the step, 28,000 after; for at least one of 12 places 1,014,000 and 235,000.
- 5,507,494 walks became 6,274,319, footpaths 105,472 became 105,520; the tile files 19.9 MB became 21.8 MB.
- **Against the published version:** 10 random places, Thursday and Sunday, both directions: no tile is slower. 6,067 earlier walks were put back, none is longer.
- **Checked:** `check_tables.py` finds no problem, and every tile joins the paths where it does in the first tables.
- **Ship stops without a change to a stop on land:** 373 of 846. `walking/harbour_walks.py` with the whole path network (`walk_graph`) gave 17 of them a walk of up to 3 km (40 footpaths), among them Mortavika, Nesvik, Nissedal, Brensholmen, Vadsø and Berlevåg. None leads over the sea. **By hand:** the ferry and the bus at Bognes, 109 m apart, 103 seconds; the paths of the map have a gap there. Of the other 355, none has a stop on land within 600 m in a straight line, and at the 24 with one within 1.2 km the quay stands on a separate small piece of the path network or has no path (Bårøyna): most are islands; not looked at one by one.
