# Hand-over: all 22 countries on the new walks (night to 25 December 2026)

**State: commit of `claude/always-on-timetables` that holds this file; the packed page is in `docs/trial` (from 0d7072e2). Not published.** Fallbacks: 96c3026c (data of the evening, the same page), 081b19ae (data and page of the evening).

## What visitors see
- Walks follow real paths with slopes, platforms and main roads, and start at the houses of a tile. Walks between nearby points are off by more than 5 minutes about half as often as before (up to 1 km: Netherlands 14 -> 8 %, Belgium 16 -> 8, Norway 19 -> 9).
- The nearest stop is 15 minutes or more nearer for about 859,000 residents. Some 40,500 of 370 million residents had a stop within 15 minutes and now have 15 minutes or more on top; most of them in France, Romania, Great Britain and Spain.
- Far from any stop, walks are mostly longer because of slopes: Spain (near France traced: slopes explain all of it), Romania, Slovakia and Cyprus have more residents farther than nearer.
- A spot without any stop within reach on foot (18.2 hours) says so. Large tiles / small tiles; each kind holds the whole population, so never add the two:
  - lost their last walk: 15,291 / 512 tiles with 3,861 / 3,972 residents. Sweden 12,960 / 27 (417 / 166 residents), Spain 1,013 / 294 (2,784 / 2,250), Iceland 884 / 4 (107 / 99), Norway 186 / 0 (19 / 0), Germany 112 / 126 (0 / 857, Pellworm), Finland 77 / 0 (10 / 0), Romania 59 / 61 (524 / 600), all other countries none. All of them were searched for any other stop, main roads included, except Germany's (no way on foot from Pellworm).
  - have a stop for the first time: 11,246 / 773 tiles with 13,521 / 9,806 residents, most of them in Iceland, Norway and Spain.
- Sweden's mountains: `trials/sweden-mountains-before-after.jpg`, from Kiruna. More of the area is "over 24 h", because the earlier walks ran straight across land without paths. The stripes in it were there before, and northeast of Torneträsk there are more of them now.
- The start map has new numbers: about 3.6 % of the large tiles get another shade, nearly all the next one.
- A tap on a main station names the station (30 of 31 tried; not Dublin Connolly), also when tapped before the walks have loaded. Three small repairs of the published page are in: "D-Ticket only" in saved pictures and copied text, two places in one tile keep their names, late names.
- The page no longer says that buses are missing in 11 towns where they are in the timetables.

## Checked
- Search by regions against the full search: four kinds of day, both tickets, 16 places, both directions: 2.9 billion values, 0 differ (on four machines, from the same files, b328458c). Page in the browser against the full search, laptop and phone: all right, except outdated expectations of the check: "Now", and the empty map before the first place and after "Clear" (the page shows the start map there). The same six lines failed in the evening.
- Changes on foot lost: 0, except 8 in Sweden (accepted). `checks/links_fit.py`: passed. Impossible rides: 2, the known ones (`KNOWN_RIDES=2`).
- Known walks: 837,120 values, 0 unlike. Also on the pack of the evening.
- Speed: like the live page within the spread of the runs; memory of the whole browser 1,949 MB laptop (live 1,879), 1,412 MB phone (live 1,422). Measured on the pack of the evening (537a14a5), not again.
- Update rehearsed without publishing (`update_page.sh`, `update_check.js`): places, lists and open pages go on; way back works.

## Size
868.6 MB with today's files beside it (limit 930). **Only without the trial page under `trial/` (234 MB); with it 1,102 MB.** `trial/index.html` has to lead to the root again first, as in 29edef6e; then `WITHOUT_OLD_TRIAL=1`.

## Publishing
`WITHOUT_OLD_TRIAL=1 KNOWN_RIDES=2 WITH_LEGAL_NOTICE=1 prototype/update_page.sh <this commit> <checkout> <work>`, then `--publish`. The way back: `--return <commit live before>`.

## Start map
Made for these regions by `trials/start-map/recompute.sh` on `claude/research-regions` (ae163308): 22 to 26 minutes on 4 cores. It has to be made again with every change of timetables or walks.

## Time for the whole last stretch, with the walks finished
Packaging 14 minutes, D-Ticket and thinning 7, shared table 27 to 35 on four machines (about 10 GB of free disk each), region files 3, comparison 15, page 4, checks about 40.
