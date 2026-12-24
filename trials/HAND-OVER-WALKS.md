# Hand-over: all 22 countries on the new walks (24 December 2026)

**State: commit of `claude/always-on-timetables` that holds this file; the packed page is in `docs/trial` (from 537a14a5). Not published.**

## What visitors see
- Walks follow real paths with slopes, platforms and main roads, and start at the houses of a tile. Walks between nearby points are off by more than 5 minutes about half as often as before (up to 1 km: Netherlands 14 -> 8 %, Belgium 16 -> 8, Norway 19 -> 9).
- The nearest stop is 15 minutes or more nearer for about 859,000 residents. Some 40,500 of 370 million residents had a stop within 15 minutes and now have 15 minutes or more on top; most of them in France, Romania, Great Britain and Spain.
- Far from any stop, walks are mostly longer because of slopes: Spain, Romania, Slovakia and Cyprus have more residents farther than nearer.
- A spot without any stop within reach on foot says so. New ones: 13,010 small tiles in Sweden (166 residents), 2,047 in Spain, 238 large and small ones in Germany around Pellworm.
- Sweden's mountains: `trials/sweden-mountains-before-after.jpg`, from Kiruna. More of the area is "over 24 h", because the earlier walks ran straight across land without paths. The stripes in it were there before, and northeast of Torneträsk there are more of them now.
- The start map has new numbers: 3.6 % of the large tiles get another shade, nearly all the next one.
- Taps on main stations are named after a neighbouring stop more often ("Near Platz der Republik" at Frankfurt Hbf). True, but less helpful; repair in `trials/NEXT-DATA-UPDATE.md`.
- The page no longer says that buses are missing in 11 towns where they are in the timetables.

## Checked
- Search by regions against the full search: four kinds of day, both tickets, 16 places, both directions: 2.9 billion values, 0 differ. Page in the browser against the full search, laptop and phone: all right, except two outdated expectations of the check ("Now" and the empty map; both features came after it).
- Changes on foot lost: 0, except 8 in Sweden (accepted). `checks/links_fit.py`: passed. Impossible rides: 2, the known ones (`KNOWN_RIDES=2`).
- Known walks: 837,120 values, 0 unlike.
- Speed: like the live page within the spread of the runs; memory of the whole browser 1,949 MB laptop (live 1,879), 1,412 MB phone (live 1,422).
- Update rehearsed without publishing (`update_page.sh`, `update_check.js`): places, lists and open pages go on; way back works.

## Size
868.6 MB with today's files beside it (limit 930). **Only without the trial page under `trial/` (234 MB); with it 1,102 MB.** `trial/index.html` has to lead to the root again first, as in 29edef6e; then `WITHOUT_OLD_TRIAL=1`.

## Publishing
`WITHOUT_OLD_TRIAL=1 KNOWN_RIDES=2 WITH_LEGAL_NOTICE=1 prototype/update_page.sh <this commit> <checkout> <work>`, then `--publish`. The way back: `--return <commit live before>`.

## Start map
Made for these regions by `trials/start-map/recompute.sh` on `claude/research-regions` (edb4ce2b): 26 minutes on 4 cores. It has to be made again with every change of timetables or walks.

## Time for the whole last stretch, with the walks finished
Packaging 14 minutes, D-Ticket and thinning 7, shared table 27 on four machines, region files 3, comparison 15, page 4, checks about 40.
