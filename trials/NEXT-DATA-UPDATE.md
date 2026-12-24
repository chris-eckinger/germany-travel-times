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
- **Tried with everything together, 24 December: all of Luxembourg and the link Germany-Luxembourg** (platforms, houses out of the heights, slopes, stations at their platforms, earlier walks timed anew).
  `./rebuild_walks.sh <country> paths`, then `tables`, then `./link_pair.sh` twice, the second time with `KEEP=network`. Germany's paths 4 min 43 s plus 2 min 43 s for reading the map, Luxembourg 33 s, a pass of the link 2 to 3 min.
  Luxembourg keeps all of its 158,226 walks (half of them up to 2 % longer, one in twenty more than 13 %). In the link 541 of 39,354 walks are gone, all from 479 small tiles that neither country's files had before the trial either; half of the others up to 3.8 % longer, 10 more than 1.4 times and 5 minutes. No change on foot is gone. Berlin Südkreuz stays right.
  At 11 tiles and 23 small ones of Luxembourg some walks got much longer because of today's map, not of our steps (one path near Rodange is gone: 16 minutes became 51); looked at one of them only.
- **Not tried:** a country with a coast or with a walking recipe of its own (`rebuild_walks.sh` stops there), Germany's own tables with these steps, a link without Germany, the page with the new files.
- **To do in the rebuild:** when the starting points of tiles move to their houses too, `keep_live_link_walks.py` has to take them from the tiles (it uses the middle now).
- **Size:** tile lists grow by 3 % (Luxembourg 600 to 620 kB, its link 268 to 274 kB). Live site 661 MB, of it 420 MB for the classic page and 239 MB for the new one. With one earlier version beside the new one: about 420 + 246 + 239 = 905 MB (calculated). So no `KEEP_ALSO` in this update, and no other update of the data shortly before it.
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
