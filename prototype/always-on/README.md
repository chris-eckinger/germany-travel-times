# All countries always on: prototype for the timetables

Not part of the website. It shows that all countries can stay switched on and what that costs. Nothing here is loaded by `docs/`.

## The idea

1. The network is cut into **regions** where few vehicles cross (29 for the 14 countries in use), without regard to borders.
2. A **shared table** holds the rides that cross a cut and the rides that good journeys use to pass through a region.
   They are found beforehand by calculating many sample journeys over the whole network.
   Rides one only sits through are replaced by one long ride without boarding or getting off.
3. A search runs in the place's own region first (colours for the surroundings), then in the shared table, then in every
   region by itself. Arrival times are handed over at the crossings. Regions do not depend on each other, so several
   workers can share them, and an engine forgets one region before it takes the next.
4. Tiles with stations in several regions (2.4%) are worked out at the end from the stations' connections of all of them.

## The files

One file per region for all four kinds of day, packed with "deflate", which browsers unpack themselves. A line's stops are
stored once, its running times as differences, and a trip that runs on several kinds of day once, with a mark for the days.
Per stop it says where one may board and alight, once for all connections and once for "D-Ticket only". Footpaths and
change times are in the same file. The engine writes the sorted rides straight from it (`packed.h`).

## Measured (weekday, all connections, unless noted; 4 cores; one place, Frankfurt)

| | today, Germany alone | prototype, 14 countries |
|---|---|---|
| timetables, four kinds of day | 16.9 MB | 11.7 MB (with footpaths and change times) |
| laptop size: first colours / finished | 9.6 s / 14.9 s | 1.0 s / 6.9 s (3 workers) |
| phone size at a quarter of the speed | 34.7 s / 57.3 s | 3.4 s / 37.7 s (2 workers) |
| loaded before the first colours | about 62 to 66 MB | 3.1 MB |
| most memory of the page's process, laptop / slowed phone | 1.8 GB / 1.7 GB | 0.9 GB / 0.8 GB |

The comparison favours the prototype: it paints plain dots, without background map, controls or stored results, and keeps
one value per tile instead of 24. The files came from a server on the same machine, so download time is not in the figures.
The slowed run stops and continues the page's process; no real phone was tested. The tile files of the prototype (103 MB
for everything) are provisional.

Accuracy against the present engine with all countries, at eight places near borders, both directions: at most 0.007% of the
hourly values of the tiles have another colour, 0.05% for tiles with several regions. The differences found were always too slow.
Ten random calculations not used for the samples: none to four decimals. In the browser: at most 26 of 3 million values differ.

## Open

- The shared table needs samples for every kind of day and ticket choice. Weekday (all connections) has the most. Saturday has 174
  sample calculations so far: at Emmerich, Zittau, Frankfurt and Prague at most 0.15% of the hourly values have another colour (4 to 7%
  before it had any). **Friday, Sunday and "D-Ticket only" are not accurate yet** (D-Ticket: up to 16%). An exact way to find
  these rides, without samples, is being worked on separately.
- 13 Saturday values were one minute faster than with the present engine while Saturday had no samples of its own. With the samples there is none. The 10 from
  Frankfurt came from one stop: the present engine drops an earlier arrival when a later trip is just as good for
  changing, and the table lacked that later trip. The 3 from Emmerich went away as well, but were not traced one by one.
- A list of places gives the same values as the single places added up (checked with 3 places of equal weight on all 6.3
  million tiles; other weights are built in but not checked). A list of 49 takes 170 s with 3 workers (first region after 24 s, 1.7 GB).
- Not done: dayparts, ready-made lists, kept results, the rule for walks across open water, licences that
  need a file of their own, all of Europe (only estimated so far).

## Today's 17 countries, weekday, with the exact rides (23 December)

29 regions, 237,092 rides in the shared table (0.71% of all), region files 8.6 MB (9.5 MB before every walk was stored once instead of in both directions; reading takes about 10 ms longer over all regions).
Real page, all 4,611,261 tiles and 24 hours against today's search: Zittau "to", Weil near Basel "from" and Emmerich "from" without a single difference.
Every 8th tile, both directions, Weil near Basel, Monschau, Tonder, Stockholm, Emmerich: no difference. Aachen, Flensburg, Kehl near Strasbourg, Prague, Frankfurt (every 40th tile):
only a few hours on tiles between regions differed, before this mistake was found: whoever works out tiles from handed-over profiles must give the engine the real change times
(`rows` of `regions.json`) in `set_change_times`, since their longest says how far it looks for an earlier arrival. With 60 seconds in their place some values "from" came out 1 to 3 minutes too slow.
Calculation there 4.8 instead of 9.3 s and 4.0 instead of 8.9 s (laptop size, one run each).

**All four kinds of day**, all connections (final marks, commit `f6f70c2` of `claude/research-regions`): region files 11.2 MB, shared table 0.71 MB of it. Every 40th tile, both directions, 24 hours, no value
different: Emmerich, Zittau, Frankfurt on all four kinds; Aachen, Weil near Basel, Tonder, Kiruna on Friday, Saturday and Sunday. In the real page with all 4,611,261 tiles, no value different either
(laptop size, one run each, calculation new / as today): Friday Aachen "from" 6.2 / 11.1 s, Saturday Kehl near Strasbourg "to" 5.0 / 8.0 s, Sunday Flensburg "from" 4.3 / 9.0 s.

**D-Ticket**, all four kinds of day (marks of commit `2d0e33b` of `claude/research-regions`, `marks-<kind>-ticket.zz`): region files 11.6 MB with everything, shared table for the ticket 0.46 MB. No value different: Emmerich, Zittau,
Frankfurt on every 40th tile, all four kinds, both directions; in the real page with all tiles Saturday Kehl "from", weekday Aachen "to", Sunday Flensburg "from".
The real page found a fault that the check on every 40th tile cannot see, because its tile lists come without the long walks of the ticket (`addTicketLists`): these go up to 24 hours, and the page kept them in 16 bits
(at most 65,535 seconds, 18.2 hours). 24,000 tiles in the Netherlands, Denmark and Belgium became reachable that are not. Corrected in `web/regionsearch.js`. So after every change to the ticket's lists: one run in the real page with the ticket.
Not tested: a phone.

**From start to end** (`prepare.sh` with the program for the shared table, 17 countries, all four kinds of day with and without D-Ticket): 55 minutes on 4 cores, partly with other jobs beside it; 48.5 of them for the shared table.
Largest single program 6.8 GB including file pages (version `786c705`; `a12722a` needs far less). All 48 comparisons without a difference.
**A better cut** (`part2.py`, from the session on regions, `e563d49`): stations joined by walks count as one point before the cut, and Great Britain and Ireland are cut by themselves. 17 countries: 27,109 crossing rides on a
weekday instead of 43,851, largest region 2.35 million rides instead of 2.64, still 29 regions. The files above were made with the earlier cut (`regions-weekday-17-countries.bin`); the marks fit only the cut they were made with.

**19 countries with Great Britain and France** (`docs/` of `3d0e065`, 875,623 stations, 56,065,969 rides on a weekday, 10,531,087 tiles): 45 regions, 14.3 MB for the weekday, 297,836 rides in the shared table. Every 40th tile, both directions, 24 hours,
no value different: Emmerich, Frankfurt, London, Paris, Zittau. London is a region of 5.1 million rides, because 10,739 stations there hang together by walks; one search in it takes 0.5 to 1.0 s instead of 0.1 to 0.2 s.
**All four kinds of day, with and without D-Ticket**, shared between two machines and put together: 20.7 MB (shared tables 1.10 MB and, for the ticket, 0.30 MB). The same five places, both directions, all eight combinations: 80 comparisons, no value different.
From the marks in `marks-19-countries/` the files are made and checked in about ten minutes (weekday alone: about three), in a checkout with that `docs/`:

    MARKS=$PWD/marks-19-countries REGIONS=$PWD/regions-19-countries.bin ./prepare.sh <new work folder> <site folder> weekday,friday,saturday,sunday all,deutschlandticket

Time on one machine with 4 cores: one kind of day 10 to 14 minutes for all connections, 2 to 4 with the ticket. Not tested with 19 countries: the real page with all tiles, a phone.
**With the useless walks left out** (`trials/useless-walks/thin_site.sh`, branch `claude/ideas-genetics-search`): first package the site, then thin it, then `prepare.sh`. On these 19 countries 22.6% of the walks from tiles to stations go; the search by regions against today's search on the thinned site,
weekday and Saturday, with and without D-Ticket, the same five places: 40 comparisons, no value different. The cut and the long step do not read these lists, so they can run before.

The longest step, shared between machines: `share_marks.sh`, one kind of day each; its results go into `MARKS`.

**D-Ticket with any public transport abroad** (the owner's rule of 23 December): `prep/ticket_abroad.py <site> <country-data>` puts the marking into a finished site, before the region files are made (1.5 minutes).
Marks for all connections made before that are carried over by `carry_marks.py`; the marks for the ticket are made afresh. Checked on the final site (`8d2cfcd`, 20 countries beside Germany) by a second program: every trip as before,
115 to 149 copies a day each equal to the end of a trip that passes through Germany, nobody stays seated through an uncovered section, inside Germany nothing newly covered. With today's exact search on a weekday, 14 places,
both directions, every 60th tile (133 million values): inside Germany and abroad no value slower than with the old rule; 11 values "from the place" are one minute faster than with all connections
(probably the late minute of today's search, `lost_minute.c` of the regions session; not proven for each). Friday, Saturday and Sunday the same with 8 places and every 90th tile: nothing slower, 18 values one minute faster.
Region files for both tickets: 26 MB, 16 places, both directions, all four kinds of day, every 60th tile: 128 comparisons with the ticket and 32 with all connections, no value different.
Marks: `marks-20-countries-ticket/` (made after `ticket_abroad.py`), for all connections before it `marks-20-countries/`; cut `regions-20-countries.bin`.

**Vehicles on their third day** (found on 23 December): the shared table looked at yesterday's vehicles only up to clock 48:00, today's search follows them. About ten coaches a day run longer. From places between Basel and Luxembourg
0.1 to 0.2% of the values came out too late, by 32 to 38 minutes in the middle and at most 5 hours; `check_places.txt` had no such place, and `check.c` read the same shortened window. Since then compare also at Strasbourg, Metz, Basel and abroad.

## A new common state in one go (four machines, one kind of day each; done on 23 December with 22 countries and 32 links)

All machines need the same commit; nothing in `docs/` may change until the end.
0. On the packaged site, after the D-Ticket marking and before the cut: `trials/useless-walks/thin_site.sh` (branch claude/common-rebuild) leaves out walks from tiles to stations that can never be of use. **Forgotten on 23 December** and made up for afterwards on the finished site, while the region files stayed;
   `begin_state.sh` does not call it yet, and the two together have not been run in this order. Until then: mark the D-Ticket, thin, then `begin_state.sh`, which skips a marking that is done.
1. One machine: `begin_state.sh` on the packaged `docs/` with every link: D-Ticket marking (1.5 minutes), export and carried-over cut (16 seconds). Commit `docs/` and the cut. Marking before the cut and the marks makes `carry_marks.py` unnecessary.
   Not earlier than the last link: each link adds walks between two countries, which a cut must not separate, and changes the joined trips.
   Rehearsed on 23 December with the final country files of 4994d170 (22 countries with Romania, five links): 48 regions, Romania one of its own, 925,369 stations of at most 1,048,576, 3 stations moved because of walks.
   The rest of the chain on the same rehearsal, weekday only, one machine: rides of the shared table 25 minutes for both tickets, `prepare.sh` without the comparison 2 minutes. Compared with today's search to and from Basel, Bucharest and Paris, both tickets: 12 comparisons, no value different.
2. Each machine: `share_marks.sh <work> <cut> <result> <its kind of day>` for both tickets. Measured from nothing: both tickets together: weekday 27 minutes, Friday 34, Saturday 29, Sunday 20. Result: `marks-22-countries`.
3. One machine: `prepare.sh` with `MARKS`, `REGIONS`, `COMPARE_LAST=yes`, all kinds, `all,deutschlandticket`: 2 minutes to the finished files. Commit them.
4. Each machine: the same command with `COMPARE_KINDS=<its kind of day>` and `CHECK_PLACES=check_places_22.txt` (16 places): 10 to 17 minutes. Also compare the checksum of the region files, so that every machine has tested the same ones. Publish only when all four have passed.
On 23 December: 60 minutes from the packaged site to the finished files, 20 of them because one machine started later; then the four comparisons, 10 to 17 minutes each, 256 searches, no value different. Where only few countries changed, `update_table.sh` of the regions session is meant to shorten step 2.
On 24 December, a new version with the same cut, four machines (marks in `marks-22-countries-b/`): packaging 10 minutes, start state 5½, marks 21 (weekday), 20 (Friday), 12 (Saturday), 23 (Sunday), region files under 2, comparisons 9 to 13. `compare_large.mjs` now prints how many values differ; the rounded 0.000% could hide up to about 50 in a line. No value different.
Packing: take `pack_trial.py` from c5d0fa03 or later (earlier ones leave out modules with an underscore in the name). The page source is the `web/` of the commit the live page was packed from; compare the scripts of the prepared update with the live ones: only the data folder in `regionmap` may differ.

**A set whose trips cross regions (FlixBus):** not built yet. A second file of the shared table would not keep it apart: half of every crossing ride lies in the region files (`put(reg, ...)` in `build.cpp`). So it goes in as one more country without tiles: stations, four days,
**FlixBus in files of its own (plan of 23 December, not built; ODbL):** cut and marks are made with FlixBus as one more country, but `build.cpp` writes its rides, region part and shared part alike, into one side file with a section for each region and one for the shared table. The four days are about 80 KB on the branch.
The engine already sorts the rides of several files into one table when it loads (`joined_table`); it lacks a way to add rides that use the station numbers of the file before them. After loading it is one ordinary region, so a search takes several places at once as today, unlike with an additional set that brings regions of its own.
and a link with each country (station pairs, walks). The shared table and the search then carry it as they are. Its rides then lie in the same files as those of the countries.

**Licences: the walks lie in files of their own** (`split_walks.mjs`, last step of `prepare.sh`; since format 2 of `regions.json`). Two decisions of 23 December ask for it: Slovenia's timetable (CC BY-SA 4.0) stays apart from the walking tables (ODbL),
and Paris and Lyon (Licence Mobilites) never lie in one file with ODbL data. The browser fetches both files of a region at the same time and puts them together (`withWalks` in `web/regions.js`). All 51 come out byte for byte as before; 26.2 MB became 21.6 + 4.5 MB.
- Slovenia lies wholly in region 5 and has no ride in the shared tables (counted: both tickets, all four days).
- The French timetable (ODbL) reaches region 5 only with the TGV Paris-Munich between Ulm, Augsburg and Munich. The German timetable has each of these trains there too, with the same minutes. Check again after every update: `part_b.i4` and the trips of France and of the link Germany-France.

Checked with the D-Ticket (23 December, files of 7e59d8d1, `page_check.js`): to and from Paris, Lyon and Strasbourg, all four kinds of day, nine areas of 49 points, 245,952 hourly values of the page against the full search, none different.
The tile files name the version of an additional set (`regions-<mark>/set-<key>.json`). When the set's days change, that version has to change with them, otherwise the page leaves the set out without a word.

Limits: at most 1,000,000 stations per region (now 50,666, with 19 countries 64,521 in Finland; the page numbers them with 16 bits up to 65,536 and with 32 above) and 255 regions, checked by `part2.py` and `build.cpp`. The engine's limit of 1,048,576 stations does not matter here, since an engine
holds one region. No walk may cross a cut: stations connected by walks form a group, and a group that is cut moves as a whole into the region with most of its rides (now 6 groups, 6 stations).

## A list of places in one search

`places.h` (from the session on faster search) searches 8 places at a time; `web/regionsearch.js` takes a list in the message "search" with `places` and hands over the profiles
region by region for all places. The list of 49, 14 countries, weekday, without tiles, 3 helpers (`profiles_list.js`, one run each):

| | One by one (estimated from the places compared) | Together | First region ready | Engine memory |
|---|---|---|---|---|
| to | 80 to 83 s | 22 s | 5.3 s | 745 MB |
| from | 67 s | 19 s | 4.8 s | not measured again |
| from, 2 helpers | 94 s | 23 s | 5.1 s | 357 MB |

5 of the places in both directions, every station and hour: 132 million hourly means, none different. The page has to answer each delivery with "taken"; a list hands over 2.5 to 4.2 GB in all, so
it must be used up as it comes. Not tested: other weights than equal, the page itself, a phone.

## Making the files: one command

`./prepare.sh <work folder> <site folder> [kinds of day] [tickets]` does everything without attention: export, cut, rides of the shared table, files,
comparison with today's search at three places, and only when that is good enough the files go into the site. A run that stops goes on where it stopped.
Its settings are described at its top. Run on the 17 countries of 23 December (weekday, 4 cores): programs 5 s, export 10 s, cut about 60 s, files 14 s,
comparison 46 s. The rides of the shared table come from `MARKS_COMMAND`: the exact program is `trials/regions/shared_table.sh`
of the branch `claude/research-regions`; `sample_marks.sh` is a stand-in with samples. An error, or a comparison that is not good enough, stops the run and leaves the site alone.
The comparison (`compare_large.mjs`, from the session on faster search) answers today's search natively with a wider copy of the engine (`reference.c`, `wide_engine.py`), so it is not bound to 1,048,576 stations;
`multi.mjs` does the same in one browser engine. Both agree on the 17 countries. The site folder may be a plain copy of `docs/`.
The command for the shared table is called once with all kinds of day it needs, because a Saturday is also the day after a Friday. A work folder keeps to the kinds of day it was begun for.
To exchange the file format, change the steps `files`, `compare` and `site` of `prepare.sh`; the steps before them do not know it.
**Not tested: other kinds of day, tickets, and the cut as part of the run (it was given).**

Its parts: `dump.mjs`, `hop_dep.py`, `part2.py` (regions), `build.cpp` (files; `engq.c` is the engine with `seeds.patch` and `packed.h`), `tilesplit.py` and
`multi.mjs` (comparison), `site_files.mjs`. For samples: `sample2.c` (needs `engp.c`, the engine with `trace.patch`), `savemarks.c`. Measuring in the browser:
`bench.js`, `baseline.js`, `real.js`, `slow.c` (slows the test browser down).

## In the real page (trial, not published)

The page has a trial "Search: region by region" (`#trials=1&everywhere=on&regions=on`). `web/regionsearch.js` takes the place of `web/worker.js`
with the same messages; `web/regionhelper.js` is one of its engines; `web/regions.js` checks that the region files belong to exactly the timetables
the site has (otherwise the page calculates as before); `web/directwalk.js` holds the walking rule, open water included, for both ways of calculating.
It serves the kinds of day and tickets that `regions.json` names (now: weekday, all connections); the others are calculated as before.
To publish, `node package_regions.mjs <folder with regions.json> <site>` is the last step, after `package_site.py` and `package_countries.py`: it takes only files made for exactly the site's timetables, else the site stays without.
`site-files-14-countries/` holds those for the 14 countries that were live until 23 December
(weekday, all connections), for the first joined page: they work only with the timetable files of commit `bfde2e3` (`docs/`), else the page says no.

Checked with `real.js` and `compare_results.py`, all 24 hours of every tile against today's search with the same 14 countries (weekday, all connections):

| Place | Direction | Tiles | Hours with another value | Another colour |
|---|---|---|---|---|
| Frankfurt | to | 4,395,813 | 0 | 0 |
| Emmerich | from | 4,395,813 | 118, each 1 minute slower | 0 |
| Helsingor (walks end at the water) | to | 4,562,943 | 0 | 0 |

Seconds from opening the page, laptop size, one run each, files from a server on the same machine (Frankfurt):

| | tiles loaded | first colours | finished | calculation alone | most memory |
|---|---|---|---|---|---|
| 14 countries, region by region | 13.1 | 15.8 | 23.1 | 5.7 | 3.4 GB |
| 14 countries, as today | 13.2 | 23.4 | 32.9 | 13.3 | 3.4 GB |
| Germany alone, as today | 2.9 | 7.9 | 13.2 | 7.9 | 1.5 GB |

So the calculation with 14 countries is quicker than today's with Germany alone; what is left is loading and holding all tiles in the page, and adding up and
painting them. **On a phone the trial does nothing yet:** there the page loads only the countries that have places, and the region files serve all countries together.

### Profiles instead of tiles

For a page that works out only the tiles in view (`claude/always-on-tiles`), `web/regionsearch.js` can hand over the profiles of all stations, region by region: start it with
`tiles: null`, then send `search` (the messages are described at the top of the file). Emmerich, from, weekday, laptop with 3 helpers, files at hand: the
surroundings after 0.15 s, the first finished region after 0.42 s, all 14 countries after 1.23 s (45.5 MB of profiles, 191 MB in the engines). Compared with the full
search on 126,900 tiles: of 3 million hourly values none is quicker, 166 are 1 or 2 minutes slower, 1 has another colour (`profiles.js`, `profiles_check.mjs`).

## A list of places in parts

`web/regionsearch.js` keeps what a list needs from the shared table when the search carries `list`: a later search for other regions or for some of the places (`selected`) goes straight to its regions. `forgetList` lets go of it, `rest` ends the helpers.
Check: `region_lists_check.js`, 19 countries, against one fresh search: 5 places with the set (weekday, 3 helpers), 10 places with the D-Ticket (Friday, 2 helpers): the same profiles. With 5 places the preparation takes about 8 s "to" and 4 s "from" on 4 cores; without it half of the regions come after 2.2 s.
A search for several places can leave a journey in a profile that sets off earlier and arrives at the same second as another one; which ones depends on the places worked out together. It changes no value, but the counts can differ.
**Memory:** five places at once in the large regions (London, Paris with its set) need 1,270 MB in 3 helpers, one place at most 440 MB. `rest` frees it. `placesAtOnce: 1` in `start` works place by place, for phones: 8 places without the set (London, Birmingham, Paris, Berlin and others), 2 helpers, one run each: 306 instead of 722 MB "to", 228 instead of 564 MB "from", in 13.1 instead of 11.9 s and 9.6 instead of 7.6 s, the same profiles.

## Additional sets (Paris and Lyon beside France)

An additional set stays apart (`TECHNICAL-NOTES.md` 14.8): `regions.json` and its files are made as if the set did not exist, the set has region files of its own, and the two meet only in the browser.
Its own files: one region for each city, no shared table. The walks between its stops and the country's come from the set's file of walks, as before.

**How the search goes with a set.** A city and all regions its walks lead to are searched as one ("joined region"; `packed.h` holds several files in one engine). The shared table knows nothing of the set,
so the search goes round: surroundings, table, joined region, table again with what came out of it, until nothing gets better. At most 12 rounds, then the search stops with an error. The other regions start with the table's first answer; those that get
better values later are done again. Without a set nothing of this runs: same calls, same mark.

**Making the files:** the last step of `prepare.sh`. By hand, in a work folder, with `build` compiled from `build.cpp`:

    node set_dump.mjs <site> <set> setdump weekday
    ./build setdump part.i4 setfiles 0
    node set_site_files.mjs setfiles setdump <site> <set> weekday

The engine in `regions.json` has to be one with this `packed.h`. New files are needed when the set, its country's stops or the walks change; the page checks that by a mark and otherwise calculates as before.

**Checked on the cut of 19 countries** (45 regions, `docs/` of `3d0e065`) with the set of 19,381 stops: weekday, all connections, large tiles, every tile and hour, both directions, with 3 helpers and with 2, for Frankfurt, Paris, Berlin, Lyon
and London: no value differs from today's search (`region_sets_check.js`). The profiles handed to the page, for Frankfurt, Paris and Lyon, alone and as a list: the same (`region_sets_profiles_check.js`).

| Seconds, 3 helpers, to / from the place | first colours in view, set on | today's search, set on | everything, set on | everything, set off | today's search, set on |
|---|---|---|---|---|---|
| Frankfurt, view of Paris | 1.0 / 0.7 | 7.7 / 5.2 | 4.9 / 4.4 | 3.3 / 3.1 | 12.7 / 8.9 |
| Paris, view of Berlin | 1.2 / 0.9 | 4.9 / 4.3 | 5.1 / 4.7 | 3.2 / 2.8 | 8.8 / 8.0 |
| Paris | 1.0 / 0.7 | 5.1 / 4.1 | 5.0 / 4.8 | 2.9 / 2.7 | 9.0 / 7.7 |
| Lyon | 0.3 / 0.2 | 4.4 / 3.8 | 4.5 / 3.8 | 2.9 / 2.8 | 8.0 / 7.1 |
| London | 1.3 / 0.9 | 5.7 / 4.4 | 3.9 / 3.4 | 4.1 / 3.2 | 7.6 / 6.5 |

With 2 helpers everything takes 3.8 to 6.6 s with the set (today's search 6.0 to 10.5 s). Engines at most 432 MB with 3 helpers and 340 MB with 2, today's search 1,430 MB. 1 to 3 rounds.

- **A page that takes only finished regions** (message "search") waits for the rounds: the first one comes after 0.8 to 2.3 s with the set and 0.2 to 0.5 s without.
- **The cut matters:** with Paris and Lyon each in one region (`part2.py`) each round searches one city and one region. In a first trial, where four regions and both cities hung together, the search by regions was mostly slower than today's.
- **Links between countries matter:** a stop that two timetables know has one common number, and the set's walks have to lead to that one (`joinSets`). A trial without links cannot show a mistake there; a check needs linked countries.
- **D-Ticket:** no trip of the set counts with it. On a trial of 5 linked countries the values are the same as today's, and the set costs at most about 0.15 s a search.
- On that trial also: small tiles (weekday, no difference) and the whole page, laptop and phone size, with region files of the set missing (`region_sets_page_check.js`). Friday, Saturday and Sunday: only on a trial of Germany and France without links, no difference.
- **Not tested:** a real phone; the other kinds of day with linked countries; the D-Ticket and small tiles with 19 countries.
