# Norway

State: 22 December 2026. Links with Sweden, Denmark and Germany calculated, not released yet (last section). Files: `country-data/norway/`.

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
- **Lines that end at New Year:** none has to be carried on. A search of the file on 23 December 2026 found two that stop on 23 December: an outdated second copy of the ferry Lauvvik - Oanes (the winter timetable is in the file and is the [operator's](https://hogsfjordferja.no/ruteplan-priser/)), and extra December trips of bus M1 in Kristiansand, whose ordinary trips go on.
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

The links are calculated and lie in `country-data/norway/links-to-check/`; `countries/NORTH.md` says what is still open. Build them again when a file of one of the countries changes: `./build_country.sh norway joining walking`, then `prep/link_groups.py` over all countries.

- **Oslo - Göteborg:** four through trains a day, all from the Swedish file; for example 8:14 to 11:46.
- **Trips in three files:** the Öresund trains, Snälltåget and coaches stand in the files of Denmark, Sweden and Norway. The groups `denmark-sweden-norway` (80 trips on a weekday in place of 380) and `germany-sweden-norway` (1 in place of 5) put them together.
- **Checked:** no ride inside a country is lost or slower on any of the four days (`checks/countries_lost.py` with all four countries).
- **Still twice, harmless:** bus 111 Halden - Strömstad (15 on a weekday; the Norwegian file knows more streets), coaches Oslo - København, 9 trains.
- **Kongsvinger, Muonio and other places far from any border station** gain long walks of many hours; walks of 18.2 hours or more are left out.
- **D-Ticket:** covers nothing.

## Walks chosen by line, 23 December 2026

Made with `walking/walks_by_line.sh` (branch `claude/research-reader`, b704f7d) with its default limits and `--island-component-nodes 10`, on the same path network and tiles as before.

- 5,027,094 walks from tiles became 5,507,494, 53,314 footpaths 105,472; 19.0 MB became 20.3 MB.
- **Nothing lost:** every walk and footpath of the version before is still there. 46 have another time: a straight estimate gave way to a real path, up to 24 minutes longer.
- **Independent program** (`check_against_plain_search.py`): 20 random tiles and 20 random stations, no difference. It looks 4 km around a tile, so tiles with farther lists were skipped (49).
- **Open water:** measured again by exact geometry, no straight piece of a walk crosses more than the rule allows (100 m; 600 m from a tile whose centre lies in the sea).
