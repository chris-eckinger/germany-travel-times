# For the timetable update after the one of 24 December 2026

Collected findings; none is in the data yet.

- **Event-only lines in Germany** that ran on our dates: Freiburg SC (74 trips Monday to Thursday), Karlsruhe M (91), Hamburg 386 shuttle (75), on Saturday Paderborn SC1, SC2, P+R, E4 (112). Patch: `trials/event-lines/` on `claude/ideas-genetics-search`. Needs a German build from the source.
- **Netherlands, weekend:** city transport thinner on 2 and 3 January than two weeks later: HTM The Hague -6 %, RET Rotterdam -5 %, EBS -5 % (`trials/dates-2027/`).
- **Germany, towns with nearly no buses:** Bad Marienberg in the Westerwald (one call on a weekday, although VRM's timetable book has at least lines 449, 464, 483 and 957), Rennerod beside it, Kellinghusen (12), Werlte (21). Check: `ideas/astro-physics/web_gaps.py` on `claude/ideas-astro-physics`.
- **Plzeň, city line 43** is missing, 16 trips on working days.
- **S5X at Gößnitz:** join the single trains the operator's notice names (e.g. 32874/37504). The S5 entry ends probably on 14 March 2027.
- **Finland, Friday:** the 16 trains of `trials/surplus-trains/` have to go again after a new build.
- **Great Britain, coaches from the Continent to London one hour late** at every stop: 17 on a weekday, 22 on Sunday (already so in the version before). Five of them stand in Germany's file too, always exactly 60 minutes earlier (Hamburg 12:55, not 13:55); coaches from London are right.
  Probably the start is given in the local time of the first stop and read as British time. Check at the source first, then minus 3,600 seconds for the trips of this file that begin on the Continent. Programs: `ideas/astro-physics/fringe_twins.py`, `fringe_ends.py` on `claude/ideas-astro-physics`, section 62.
- **Walks to train stations too long** (when the walking tables are next built): each station hangs on the one path nearest to its point, often one behind the fence. 838,000 residents in Germany have a walk to their nearest train station more than 2 minutes too long, 163,000 more than 5.
  Remedy, tried for Germany's tables only: `trials/station-points/` on `claude/ideas-genetics-search` (platforms count as paths, train stations move to the point that suits all platforms). Read first: the 30 changes that grow by over 5 minutes, and `walking/keep_earlier_walks.py`,
  which would put the wrong short walks back. Not run yet: links, travel times, other countries.

- **France, on-demand buses put back** around Pertuis, Apt, Vire and Mauguio: `claude/country-france` 6bc34e37. Take `country-data/france` (built, tiles, link-*, set-paris-lyon) and `country-data/spain/link-france` together. If a link with France was made again meanwhile, keep it and run `prep/refit_links.py`.
  Don't run France's timetable step again: it would bring back lines 983 and 984 at impossible hours. `checks/links_fit.py` passed there; `countries_lost` was not run.
- **Four bus hops that look as if a wait is booked as driving** (arrivals 10 to 19 minutes late; not checked with the operators): Skellefteå Sjukhus - centrum, Joué-lès-Tours Hôtel de Ville - Debrou, Amsterdam Leidseplein - Elandsgracht, Remscheid Hütz - Hölterfeld. Search for more: `ideas/astro-physics/mirror_slow.py` on `claude/ideas-astro-physics`.
- **New standing check:** `ideas/pipes/walkmeter.py` on `claude/ideas-living-navigation`, before every version. France's three marked squares (north of Orange, Vaison, Loiret) stay on purpose.

## The walks of all countries made again (plan, nothing built)

**Decided on 24 December:** one rebuild with everything in it. It starts only when the version of 24 December is live, the step for the train stations is handed over for all countries, and the lead has said go. Before it, in this order:

- **Done:** walks that come back into new tables are timed on the new paths, so none is lost and no wrong time returns (`--network` in `keep_earlier_walks.py` and `keep_live_link_walks.py`, `KEEP=network ./link_pair.sh`; without a word about the paths they stop).
  Test `checks/kept_walks_check.py`, on all of Germany's paths of 24 December: the walk to Berlin Südkreuz comes back with 407 seconds instead of 1,214, 3,785 others too. On the link Germany-Luxembourg with unchanged paths, 67 walks and 131 changes on foot got their old time to the second. Not run: links with other paths, a whole country.
- **The step for the stations is handed over:** `trials/station-points/walks.patch` on `claude/ideas-genetics-search` (f6bb5eb5), applies to this branch. Extract every walking graph anew, then slopes, then `station_points.py`. Its warning not to use `keep_earlier_walks.py` holds only for `--same-paths`.
- **Measured: the heights cost little.** All 814 height files (1 degree each, Copernicus GLO-30) exist, no country lacks any; 19.4 GB, 7 minutes to download at the speed measured. Slopes for all of Germany (70 files, 81 million points): 158 seconds, 4.6 GB of memory. For all countries together at most about half an hour on one machine (estimate, by the number of files).
  Their weakness was that they include houses (solved since: `walking/add_slopes.py` takes them out). Before, walks in flat, dense centres got 1 to 4 % too long (Hamburg 3.7, Leipzig 2.3, Cologne 2.0, Oldenburg 0.5); real hills add more over whole areas (Wuppertal 5.6, Füssen 7.6, all of Germany 3.8).
  The credits need the line for the heights: © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018, provided under COPERNICUS by the European Union and ESA; read the exact wording in the licence first.
- **Tried with everything together on 24 December, all clean:** Luxembourg, its link with Germany, Norway (the hardest coast), the link Sweden-Norway without Germany. How to do it: `trials/WALKS-FOR-ALL.md`.
  Luxembourg: no walk lost. Against the walk from every single house, half of all walks were off by up to 81 seconds before and by up to 20 now; of the much slower ones 89 % are closer to the houses than before.
  Norway, 31 minutes: 48,777 of 6.3 million walks more than 1.4 times and 5 minutes slower; of 30 taken at random 28 come from slopes alone (without slopes today's path has the old time to the second). 21,145 lost, half of them longer than 17 hours.
  An earlier note here said a path near Rodange was gone. Wrong: that tile began on a path of the neighbours, which `walking/own_starts.py` prevents now.
  Known and accepted: 321 tiles in the wilderness of northeast Norway (69 to 70 degrees north, 28 east) with 2 residents get walks of 7 instead of 3.5 hours, because a separate piece of paths hangs on the rest only through Finland.
- **Maps:** Estonia, Latvia, Lithuania, Cyprus, Iceland, Slovenia and Romania exist only inside the file of all Europe (35.8 GB): cut while it streams, one box around the Baltic states and one each for the others in a single `osmium extract`, then single countries from the piece. Seven outputs at once need more than 15 GB of memory.
- **Not tried:** the page with the new files; its direct walks compared with the paths.
- **Size:** tile lists grow by 2 to 3 %. The page ends at about 675 MB (661 today without the old tiles kept) and has about 915 MB while old and new lie side by side (calculated), so the older tiles have to go before.
- What the heights of all countries cost (rule). Slopes count in all countries alike or in none: above a few extra hours in total, or if one country has no usable heights, they stay out and the station repair goes ahead without them.
- The page stays under 930 MB while the old and the new files lie there side by side.

**Into the same rebuild**

1. **Train stations at their platforms:** `trials/station-points/` (above). Its author measures the other countries and hands over one finished step.
2. **Slopes:** the rule in `walking/add_slopes.py` adds nearly twice too much compared with two studies of recorded walks; one line to change (`ideas/genetics-search.md`, "What slows a walk", on `claude/ideas-genetics-search`).
   To be decided before the build: slopes in every country alike or in none. Many countries have none today, and the height tiles of all of them would have to be fetched. Not measured: time and size.
3. **Lost walks:** `keep_earlier_walks.py` and `keep_live_link_walks.py` put back walks the live version has. For train stations that would bring the wrong short ones back, so both need an exception for walks to stations that have moved. Walks known to be wrong: `countries/link-walks-left-out.json`.
4. **Points of the stations:** only the walking tables get the new points. `stations.bin` stays, otherwise station numbers, links and the page's names change too.
5. **Finland:** needs the whole outline (`countries/finland-baltics/pack.py`), or tiles get walks to the other bank of the border rivers; and the 16 Friday trains have to go again if the timetable is built anew as well.
6. After it: the sea and water rules, harbour walks, Paris and Lyon with their walks to France, all 32 links, groups, thinning, region files. A new cut into regions is likely, because changes on foot between stations must not cross a cut.

**Time, roughly.** Known from runs: Germany's paths 3 minutes, tables 9 for the large and 13 for the small tiles; Spain 13; France 9, and about 9 for its water; Germany-Romania's link 100 seconds. Not measured: the other countries and the large links.
From this I estimate 4 to 6 machine hours for the countries and 1 to 5 for the links, so 2 to 3 hours on four machines, then the 2 hours of an ordinary data version. The first large country and the first large link will show whether that holds.

**Files that grow.** Hardly in number of walks (the tables hold the nearest stops, whatever the path), but nearly every tile file gets new content: about 195 MB of map files on the page a second time while the files of the version before stay, and all tile files in `country-data/` and `docs/data/` once more in the repository. So one rebuild with everything in it, not several.

## Germany on the new paths, first run with the stops before "more buses" (24 December 2026)

- Changes on foot: slopes and station points took 20,980 of 895,280 over the limit of 1,000 metres. They come back with their new time (`keep_earlier_walks.py`), for every country; none is lost now.
- Walks of tiles against the median house, six random areas: half are off by up to 22 seconds, before 75; among the much slower walks the new one is closer in 87 %.
- Pellworm (173 tiles, 787 residents) has no walk to a stop any more. The island's paths have no connection to the mainland; the earlier walks of 3.5 to 5.6 hours led across the tidal flats. The data have no stop on the island: its ferry is missing.

## Found while all countries were made again (24 December 2026)

- **Ireland's map holds only the Republic.** Northern Ireland has to be cut out of the map of the United Kingdom and merged with it before the first step; else 49,234 of 101,374 changes on foot are gone. `checks/house_walks.py` can't see missing paths, because it compares walks that exist in both versions. The line "... left out, no way on the new paths" shows them: it has to be near 0 or consist of walks of many hours.
- Iceland leaves out 5,494 such walks (half of the lost ones take 18 hours), Romania 13,016 (half of those of the large tiles over 16 hours).
- **Tutova (Romania):** the paths north and south of the station are not joined in the map, and a station lies on one side only. Before, the south had no walk to it; now it has one, and about 1,400 residents in the north have lost theirs (13 minutes for the nearest). Needs a path in the map or a link by hand.
- **Sweden's fells.** 14,809 tiles with 1,132 residents have no walk to a stop within 18 hours any more, because the new paths join Norway's trails to the rest and nobody jumps straight to the nearest road; 638 tiles with 1,916 residents have one for the first time. Eight changes on foot are gone on purpose: straight lines across water at Tjörnekalv, Ornö and Södermöja.
- **Main roads belong into the paths of all countries.** The paths leave out highway=trunk (not only motorroad=yes), in every country. This time a second set of paths brings the earlier walks along them back ("main-roads" in `rebuild_walks.sh`); walks that were missing before are still missing. Next time: MAIN_ROADS=1 for the paths and strips of all countries at once.
- **Platform points: Padborg (Denmark), Zandvoort aan Zee (Netherlands).** The station's point moved 228 m along its long platform: 34 s to the stop "Padborg St. (togbus)" became 390 s, probably because an exit is missing on the map. In eight countries looked at, no such change grew by more than 10 minutes, and 90 (both ways counted) by more than 5. Idea: keep the old point where a stop within 300 m would get more than 10 minutes farther. Zandvoort: 91 s to the bus stop at the station became 430. The same pattern in Norway: Leirsund (two stops 22 m apart, 22 -> 509 s) and Kolbotn (38 m, 39 -> 443 s).
- **Afsluitdijk (Netherlands).** The way along the dike is cut on the map: 520 walks from 92 tiles with 140 residents are gone. Not checked whether it is closed in reality.
- **A start at the houses with a long way round.** 41 tiles in France with over 200 residents get over 20 minutes more to the nearest stop: 43.6984, 7.1480 (953 residents, 161 s became 2,758), Hendaye 43.3703, -1.7893 (joined to the Spanish side), 48.1087, 7.3550. The same in Ireland at Castlefin and Lifford. Some are true (a river between), some come from the missing main roads and are shorter again since step 2b, some are gaps in the map. Idea: where starts are nearly equal, take the path from which a stop is near.
- **Germany's lost walks.** 1,431 have no way; 1,386 of them are around Pellworm and Nordstrand, the other 45 start in tiles without residents.
- **Counting residents:** the large tiles (`coarse`) and the small ones (`split`) each hold all residents of a country. A sum over both counts everybody twice; use one kind.
- **Tiles cut by a motorway or railway:** a tile has one start, now at its houses. Where a barrier runs through the tile, the start can change sides: Barcelona, Bellvitge (41.3398, 2.1140: 707 -> 2,873 s) and Madrid, San Cristóbal (40.3320, -3.6984: 55 -> 1,861 s); others beside them gain in the same way (41.3392, 2.1099: 2,992 -> 708 s). Two starts for such a tile would solve it.
- **Lake Torneträsk (Sweden):** some tiles on the north shore (e.g. 68.3989, 19.4680) probably reach their first path in a straight line across the lake; not checked against lake outlines.
- **Spain, nearest stop farther:** nearly all of it far from any stop. Of the residents (small tiles) whose stop is 30 minutes or more farther, about nine in ten had it more than five hours away on foot before.
- **Poole (England):** 33 walks, some from 29 minutes on, have no way on the new paths; probably across the harbour mouth at Sandbanks, where only a ferry goes. Not checked.
- **Tiles that lose their last walk:** walks to stops are timed anew only for the stops a tile had before. Where the old nearest stop is now over the limit (18.2 hours), another one can be under it: Spain, 36.757, -3.190: Guadix 18.9 h now, Almería 15.3 h, never tried. In Spain that may concern about 6,500 residents (four places looked at). A search for the nearest stop on the second paths would fill them.
- **Coaches between Germany and Sweden:** `countries/sweden-coaches-twice.md` (commit 5f6657b0 on `claude/join-norway`). The same coach stands in both files on purpose (`link_countries.py`, bring_back). Seven weekend coaches (173, N132, N32, N613) differ because Sweden's weekend is 2/3 January, still the Christmas timetable, and Germany's 16/17 January: proposed to take Sweden's weekend buses from 16/17 January, after checking that the source is complete then. N770 Paris - Malmö and seven coaches in Germany's Monday-to-Thursday file do not run on the date of the file.
- **France, ten more tiles with a long way round** (residents; seconds to the nearest stop before -> now; place): 445: 523 -> 2,945, 43.6432, 7.1181; 440: 10,463 -> 12,627, 42.6788, 9.3020; 734: 446 -> 2,989, 41.9192, 8.7989 (Corsica); 408: 2,014 -> 3,468, 49.0083, 1.7000; 403: 851 -> 3,014, 51.0090, 2.1770; 402: 10,878 -> 12,424, 42.7675, 1.4808; 353: 122 -> 1,468, 43.6969, 7.1591; 352: 11,279 -> 13,776, 42.6612, 9.3193.
- **France, pieces of path without a join to the rest:** around Miramas; not looked at more closely.
- **Skt. Jørgens Vej, Svendborg (Denmark):** five walks of the link Denmark - Sweden to this stop differ; not looked at more closely.
- **What the page says about missing buses** (`web/coverage.js`) must be compared with the new timetables before every data update: on 24 December it named 11 towns whose buses had been in the files for a day. Count the bus calls within 4 km of each named town.
- **Credits:** `GERMAN_CREDITS` in `web/mapview.js` and Germany's line in `web/legal-notice.html` change with the timetables; page branches do not have them on their own.
