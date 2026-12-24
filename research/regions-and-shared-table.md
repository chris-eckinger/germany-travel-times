# Which rides belong in the shared table: research and method

Working note, begun on 23 December 2026. The network is cut into regions; one shared table holds what journeys need between their first and their last
crossing of a cut. The question here: how to find these rides exactly, few of them, and quickly. Programs: `trials/regions/`.

## What others have found

| Work | Language, read | What matters here | Against it |
|---|---|---|---|
| Dibbelt, Pajor, Strasser, Wagner: [Connection Scan Algorithm](https://arxiv.org/abs/1703.05997) (2018), section 5 | English, full text of that section | Per region and pair "ride in, ride out" one journey through the region is kept. Only rides where one boards or gets off need to be scanned; rides one sits through do not. Cuts must not separate stations joined by a walk | Keeps a way for every pair, also for pairs no good journey uses. Slower than the plain scan inside one large city (measured in the T-REX paper) |
| Sauer, Steil, Witt: [T-REX](https://arxiv.org/abs/2605.18778) (2026) | English, nearly all | The same idea for changes between trips, on a timetable of Europe with 107 million stops of vehicles in two days. The quality of the cut decides: very unequal regions gave far fewer crossings | One start, one target; the authors name one start to all targets as open |
| Bast, Hertel, Storandt: [Scalable Transfer Patterns](https://ad-publications.cs.uni-freiburg.de/ALENEX_scalable_tp_BHS_2016.pdf) (2016) | English, nearly all | Regions, then searches from border stations only | 16.5 hours for Germany; keeps patterns, not rides |
| Delling, Dibbelt, Pajor, Zündorf: [Hyper partitioning](https://drops.dagstuhl.de/entities/document/10.4230/OASIcs.ATMOS.2017.8) (2017) | English, method and tests | Lines are divided instead of stations; one common "fill-in" as here | Fill-in of 6 to 22% |
| Zhang and others: [Partitioned index](https://arxiv.org/abs/2310.08213) (2023) | English, key parts | Proof for roads: searches inside the regions are enough to get exact values between border points everywhere | Roads without timetables; the proof for timetables is ours (below) |
| Abboud, Bodwin: [Reachability preservers](https://arxiv.org/abs/1710.11250) (2018) | English, introduction | Keeping chosen pairs connected with the fewest edges is as hard as a known hard problem | Worst case; says nothing about real timetables |
| 单杏花 and others, patent [CN114912659A](https://patents.google.com/patent/CN114912659A/en) (2022) | Chinese, machine translation | China Railway: offline list of the best places to change per pair of stations | Not exact |
| Liu and others: [Polestar](https://arxiv.org/abs/2007.07195) (2020) | English | Baidu Maps: one graph per city | Average times, not exact timetables |

Nobody was found who determines the *smallest* such table or measures the distance to it, in any of the languages searched.

## The method

1. **From crossing to crossing.** Between two crossings a journey stays inside one region. For every ride that enters a region, one plain search for the
   earliest arrival inside that region says which rides out of it can still be caught. Sixteen starts are searched at once.
2. **The graph.** Crossing rides are its points, "can still be caught" its arrows. An exit is left out when an earlier one over the same stretch lets
   people change into it behind the border.
3. **What is needed.** For every station as the target, the best arrival from every crossing ride is worked out backwards over the graph; no whole-day
   search of the timetable is needed. Then forwards: a crossing ride counts as the first of a journey only when waiting for a later one, or staying, is not
   at least as good. Every such ride needs one arrow that keeps its best arrival; arrows already chosen are preferred.
4. **The rides.** For every chosen arrow a way through the region is looked for that still catches the exit. It need not be the fastest one, but the one
   with the fewest rides that are not in the table yet.

**Why it is exact.** Take a best journey. Its part before the first crossing lies in one region, its part behind the last crossing in another. If waiting or
staying is as good as its first crossing, replace it; that can happen only finitely often, as each time the journey leaves later. Then every crossing ride on
it has a chosen arrow with the same final arrival, and the chosen rides catch that arrow's exit. So the shared table holds a journey that arrives at the same time.
This covers all starts, all hours, all targets and both directions of the map, because both ask for the same journeys. It needs cuts that no walk crosses.

**What it does not say:** that the table is the smallest possible. It is a good choice among many.

## Results so far (23 December 2026)

17 countries, 29 regions of the timetable session (572,883 stations, 33.6 million rides on a weekday, 43,848 of them crossing). Weekday, all connections, every station as a destination.

| All connections | rides in the table | of all rides | marks file, packed | differences from the full search | time |
|---|---|---|---|---|---|
| Weekday | 237,982 | 0.71% | 0.21 MB | 0 of 164.7 million | 22 min (first version) |
| Friday | 235,814 | 0.69% | 0.21 MB | 0 of 147.6 million | 12 min |
| Saturday | 149,833 | 0.71% | 0.11 MB | 0 of 118.0 million | 5.5 min |
| Sunday | 123,230 | 0.77% | 0.09 MB | 0 of 140.2 million | 8.5 min |

| D-Ticket only | rides in the table | of all rides | marks file, packed | differences from the full search |
|---|---|---|---|---|
| Weekday | 162,622 | 0.48% | 0.15 MB | 0 of 68.8 million |
| Friday | 160,114 | 0.47% | 0.15 MB | 0 of 62.0 million |
| Saturday | 99,869 | 0.47% | 0.08 MB | 0 of 50.7 million |
| Sunday | 77,918 | 0.48% | 0.06 MB | 0 of 59.0 million |

Eight stations drawn at random, weekday, all connections: 0 differences in 40.2 million values.

Differences: station-hours that are slower or faster, compared at every station and hour, to and from: Zittau, Emmerich, Aachen, Flensburg, Monschau, Tønder,
Frankfurt, Prague, Stockholm, Kiruna. On the weekday also six stops at Weil near Basel (107.9 million values, no difference).
For comparison, sampling by the timetable session on an earlier state with 14 countries: about 2.45% of the rides, 0.038% of the station-hours too slow, at Zittau 0.26%.
Its finished shared file went from 0.82 to 0.54 MB (weekday marks), and its page gave today's values on all 4.61 million tiles for the searches it compared.
Time: one run each on 4 cores, partly with the comparison running beside it, so only a rough measure.

**Longer walks.** Walks must not cross a cut. With 800 m in a straight line between all stations in use, 3,406 pairs would. If each group of stations joined by walks
moves as a whole to the region with most of its rides, 2,069 stations move and the crossing rides rise from 0.135% to 0.147%; the largest group has 11,042 stations.

**Memory.** With rides and arrivals on disk and one region at a time, the weekday with 17 countries (the largest case) takes at most 1.4 GB of its own memory (2.9 GB with file
pages) and 5.9 GB on disk. About 1 GB of it is a fixed working area. For 25 countries this suggests well under 8 GB; that is an estimate, not a run.

**Rehearsal with Great Britain.** 18 countries, 759,283 stations, 50.2 million rides on a weekday, 39 regions, 45,630 crossing rides. All connections: 277,493 rides in the table
(0.55%); 0 differences in 198.3 million values, to and from: Zittau, Emmerich, Aachen, Flensburg, Monschau, Tønder, Frankfurt, London King's Cross, Croydon, Watford, Newry, Berwick,
Edinburgh, Penzance. 13.5 minutes on 4 cores in a single run on an almost quiet machine; at most 1.4 GB of its own memory (3.9 GB with file pages), 4.9 GB on disk.

**Rehearsal with 19 countries, France included.** Saturday and Sunday, all connections and D-Ticket only, at 12 places, to and from (Zittau, Emmerich, Aachen, Flensburg, Frankfurt, London,
two in Paris, Lyon, Strasbourg, Lille, Marseille): 499 million values, 4 of them one minute later, all from Flensburg on a Sunday with the D-Ticket, at two stops in Bavaria. The cause is not the
table but the engine: from the place, a profile is sorted by the moment one is ready to change, so of two vehicles with the same such moment only the one that leaves the place later stays. A
train that arrives a minute earlier but takes a minute longer to get off can disappear behind a bus. In the full search a second vehicle at the same second happened to keep the arrival; in
the stages the train itself was found with the right time, and in the other direction nothing differs.

**After a change, only the changed regions afresh.** What happens inside a region (its links between crossing rides, the arrivals at its stations) depends on its own rides, walks, change times and
crossings only. These results are kept under a fingerprint of exactly that, in numbers that hold inside the region, and taken over when it is the same. The old cut is carried over; a new country
gets regions of its own. Tested on a weekday, all connections, from 19 countries to 20: Spain new, Norway joined with its neighbours. 26 of 46 regions taken over, all kept results identical to a
full run; 648 instead of 966 seconds (one run each). The table: 279 million values at 16 places (among them Madrid, Barcelona, San Sebastian, Oslo, Trondheim, Stockholm), no difference.
The rides chosen inside unchanged regions are kept as well and are in the table from the start; only what is missing is added. That took the choice from 311 to 90 seconds (one run each), with a
table of the same size (304,088 rides). Rides that are no longer needed stay in, so the table may grow a little over many updates, until a full run. This version compared again: weekday, 8 places,
131 million values, and Saturday with the D-Ticket, 4 places, 34 million values, no difference. Cut-off or overwritten files in the store were noticed or did no harm; a single wrong
byte in a stored file would not be noticed. The command is `trials/regions/update_table.sh`, the way back is an empty store.
The calculation over all regions runs in full after every change, but without the arrows that a detour replaces: when a -> b and b -> c exist, a -> c can go (transitive reduction). Every
crossing ride still reaches the same ones, so every value stays the same, also with the 24-hour limit, because the ride in between leaves later. Idea, proof and patch: branch
`claude/ideas-earth-weather`, `ideas/networks.md`. Measured here with 20 countries on a weekday, one run each: arrows 29.6 -> 3.25 million and 27.6 -> 2.71 million, the step after the regions 319 -> 71 seconds, 1.4 GB
of memory for it, 3.3 GB of its own in all. 177 million values at ten places, no difference. New days, walks, links or change times count as a change for the regions they lie in; moved station numbers
do not, as long as the order inside the region stays. Another cut changes everything.

**All four days, 20 countries, repaired window, all connections (23 December, site of bb928afe, 47 regions).** One table made on one machine, Friday first, then Saturday, Sunday, weekday; the
later days start from the rides already chosen. One run each: 1,090, 410, 660 and 730 seconds. The window holds exactly the rides today's search reads on all four days (`check_window.c`). At 14 places, to
and from (Flensburg, Frankfurt, Aachen, Zittau, London, Paris, Madrid, Barcelona, Oslo, Stockholm, Strasbourg, Freiburg, Basel, Metz): weekday 403, Friday 379, Saturday 318, Sunday 349 million values, no
difference. The kept results of all four days take 24 GB.

**Dividing London.** 10,739 stations there are joined by walks, so they stay in one region of 5.1 million rides a day. Cut into two halves, walks included, 44,838 more rides would cross,
and 25,918 arrivals a day could walk across. Each of these would have to be treated as a crossing ride, since the change time depends on the vehicle one arrives with. The method
allows that; the programs do not have it.

**Not known:** how far the table is from the smallest possible one, and the spread of the times over several runs on a quiet machine.

## Traps found on the way

Each of these gave wrong or possibly wrong tables. The comparison with the full search at every station and hour found the first one; reading the rules again found the others.

- An earlier arrival on foot must not hide a later vehicle at the same stop. Two walks in a row are not allowed, so a walk may start from the later one only.
- After a long walk one is ready for trains and for buses at the same moment. Taking the extra minutes of a large station off as well claims alternatives that nobody has.
- An exit is beaten by an earlier one over the same stretch only if both are the same kind of vehicle and the earlier one also arrives no later.
- A sample of destinations is not enough: with 64 per region the search for Emmerich was too slow in 4.1% of the station-hours, with all stations of its region in none.
- Counting new rides in 16 lanes needs a last lane for "fifteen and more". With 19 countries some pairs needed more and were never found; the program stopped, it wrote no wrong table (found by the timetable session's run).
- A vehicle that set out yesterday may still run after midnight today (clock 48:00 and later). The window ended there and lost about 47 rides of a weekday; from Strasbourg to western France arrivals were up
  to 85 minutes late. The timetable session found it by comparing with the real search. `check.c` could not: it reads the window written by the same code. So every comparison in this note made before
  this fix shows only that the table is exact within that window. Since then `check_window.c` rebuilds
  the window on its own, straight from the dump and by the clock limits of `engine/engine.c`, and compares every ride. On the old window it reports 39 missing rides of a Saturday, on the new one none.

## Fewer destinations

A station whose arrivals are a rising function of another station's arrivals (often the next stop of a line) needs no link the other one does not need.
In Emmerich's region this leaves 11,596 of 20,182 stations to calculate.

## Dropped, and why

| Idea | Why not |
|---|---|
| Transfer patterns, plain or scalable | 372 and 16.5 hours of preparation for Germany; they answer one start and one target |
| Hub labels, public transit labelling, TopChain | Built for one start and one target; labels are far larger than the timetable |
| FLASH-TB (flags per region on changes between trips) | About 30 hours of preparation; every place is a destination here, so nothing can be left out by direction |
| Fill-in of hyper partitions | 6 to 22% of the rides; the table here is far smaller |
| Ready-made connections between border stops as new rides | Doubled the timetable of Berlin (Tesfaye and others, 2022) |
| Merging or removing stations | Change times differ by station and vehicle |
| Leaving out "dominated" connections by a simple rule | Unsafe with change times and for people who stay seated (T-REX; [arXiv 2603.11729](https://arxiv.org/abs/2603.11729), skimmed); 1 to 6% wrong answers in one test ([arXiv 2302.07168](https://arxiv.org/abs/2302.07168)) |

## What was searched where

| Where | Words, shortened | Outcome |
|---|---|---|
| Web, English | trip-based and connection scan with overlay, arc flags, partition, many targets, MOTIS with partition, OpenTripPlanner, R5, HAFAS and MERITS, LinkingAlps | the works above; nothing on MOTIS with regions, nothing on many targets with overlays |
| Web, German | Fahrplanauskunft, Beschleunigung, Partitionierung, Vorberechnung, Overlay | a thesis and slides, nothing new |
| Web, Chinese | 换乘方案, 中转换乘, 时间扩展图, 时刻表 分区 覆盖网, 单杏花, 携程 中转 | railway patents and reviews; no work on regions |
| Web and CiNii, Japanese | 経路探索, 乗換案内, ダイヤ, 前処理, 階層化, 終電 | patents of several makers; no work on regions |
| Web and theses.fr, French, Italian, Spanish | itinéraires, horaires, partitionnement, précalcul, orari, horarios | nothing on this question |
| OpenAlex | overlay and partition with timetable, reachability preservers, temporal spanners, Fahrplanauskunft; works that cite the main ones | theory works; T-REX is the newest overlay |
| arXiv | temporal spanners, distance preservers, connection scan, transfer patterns, time-expanded with arc flags | theory works, FLASH-TB, T-REX |
| Google Patents | Chinese, Japanese and international numbers | several read, five not reachable |

**Not covered:** DBLP (blocked), CNKI, Wanfang, VIP, J-PlatPat and HAL directly, Dutch and Greek. Seen as abstract or title only: Strasser and Wagner 2014, Berger and others 2010,
Tesfaye and others 2021, Ning and others 2018, He and others 2022, Masuyama 2023, Zhang and others 2026 (ICDE). Two dissertations from Darmstadt could not be loaded.

## Can a search touch less data as countries are added? (23 December, evening)

Short answer: yes, by **not calculating regions nobody looks at**. The shared table is not the problem, and a finer cut or a split table would gain little.

**Where the time goes.** One place (Frankfurt), weekday, 20 countries, 47 regions, one after another in Node on one core, three runs, seconds of computing (lowest to highest). This is the older tile step and not the page itself, which uses several cores and starts from a warm or cold cache.

| Step | To the place | From the place |
|---|---|---|
| Shared table | 0.16-0.21 | 0.09-0.13 |
| Unpacking all regions | 0.9-1.0 | the same |
| Building their tables | 3.5-3.7 | the same |
| Searching all regions | 5.1-5.5 | 3.7-4.1 |
| Tiles | 18.6-20.5 | 17.6-20.0 |

**Regions in view and the rest** (from the place; unpacking, tables, search and tiles together). A region counts as in view if its box touches the view, which is generous.

| View | Regions in view | Seconds in view | Seconds for the rest | Share of the rest |
|---|---|---|---|---|
| Germany | 15 of 47 | 12.1-15.2 | 11.9-13.9 | 45-53% |
| Rhine-Main | 4 of 47 | 3.8-5.6 | 21.4-23.1 | 81-85% |

What each option would bring:

1. **Leave regions out of view until they are looked at.** The work then depends on the view and no longer on the number of countries. The search already accepts this (`firstRegions` with `onlyRegions`). The values of the shared table have to be kept, so that a region can follow when the map is moved; it then needs only its own part. Open: sums over all tiles (people reached, lists) need every region, so the rest would have to follow in quiet moments or only when asked for. Not built or tried in the page.
2. **The faster tile step** (`research/walks-and-tiles.md`, 3 to 4 times as fast by its own measurements) takes away most of the largest item. After it, tables and searches are the larger part, so 1 stays worthwhile.
3. **Regions with only the rides that somebody from outside needs.** Counted with `trials/regions/from_outside.cpp`: 42 to 47% of the rides in regions 0 to 3 when coming from the place. For region 3 also the other direction: 43%, and 71% for both together. So files would shrink by under a third, while one search could skip over half of the rides. That touches only the table and search steps, needs a mark per ride and direction, and the place's own region must stay whole. Not built; the speed was not measured. London's region was too slow to count (stopped after about eight minutes).
4. **Splitting the shared table by area:** at most 0.2 s of computing and 1.3 of 23.7 MB. Not worth it.
5. **Several places:** unpacking and tables are needed once per region, searches and tiles once per place. The 1.8 s that larger files cost with three places in the page were not taken apart here; that needs a measurement in the page.

Literature: two searches for the same question (all targets, timetable, regions) found nothing that fits directly. Nearest, known only from the search result and not read: [isochrones on roads with partitions](https://arxiv.org/abs/1512.09090).

### Checked on the live page (same evening)

The figures above come from Node and older code. The live page (21 countries, 47 regions plus 2 of the additional sets, all connections) was opened in Chromium on 4 cores, window 1,440 x 900, one place (Frankfurt main station), from the place, weekday. Three runs per view; a listener counted what the page's workers were asked for. Seconds count from the start of the search, the lowest and highest of the three runs.

| | Rhine-Main (zoom 9) | Germany (zoom 5.6) |
|---|---|---|
| Regions searched in the end | 49 of 49 | 49 of 49 |
| Asked for first, because the view waits for them | 14 | 37 |
| Whole search over after | 6.6-7.0 | 6.3-8.5 |
| Last map cell in view sent to the tile step | 4.6-4.9 | 6.0-7.9 |
| Cells of the map worked out for the view | 8 | 159-165 |
| Tiles in these cells / tiles in the view | 421,832 / 46,630 | not comparable, see below |
| Coarsest tiles of the other cells, quietly afterwards | until 11.5-12.9 | until 10.6-12.3 |

- **The tiles already follow the view; the station searches do not.** Every region is searched every time. Those for the view come first, the others follow at once, without a pause.
- **The waiting list is generous.** A cell waits for all regions with stations in it or in its six neighbours. By the walking lists of the 20-country state (same cut), the 8 cells use 9 of the 14 regions, and the tiles inside the Rhine-Main view use just one.
- In all 614 cells: 355 use one region, 162 use two to five, 97 none.
- **Exact lists per cell**, worked out from the times recorded: half of the 8 cells could start by 3.4-3.8 s instead of 4.3-4.5 s, the last by 4.3-4.4 instead of 4.6-4.9. For Germany 0.1-0.5 s in the middle and 0-0.4 s at the end. The list could be made with the files and needs no new search.
- **Going further:** the one region that the visible tiles use was ready after 2.8-3.1 s. Working out first the tiles whose regions are all there would complete the view then, plus the tile step. That is more work in the page. An estimate, not built.
- **Tiles outside the view:** at zoom 9 nine of ten tiles worked out lie outside it, partly on purpose (a margin for dragging). For Germany the page works out only the coarsest tiles, so the counts of all tiles do not compare.

Not checked: phones, several places, a slow connection, the other direction. The runs loaded the page anew each time, so the timetables came over the network.

### What makes the view wait, and three patches (23 December, night)

Base: the published state 2e0a2f2 with the patch for quicker first colours (af298024). Served from the same computer, Chromium, 4 cores, 1,440 x 900, Frankfurt, from the place, weekday, Rhine-Main at zoom 9. The time counts from the click on "Show travel times from here".

**The waiting list per cell is not needed.** The patch for quicker first colours already waits only for the search regions that the loaded tiles of a cell walk to. That is finer than a list per cell, so no second one was built.

**Where the time goes.** With time stamps in every worker (one typical run, seconds after the click): search program starts until 0.8, the place's own region until 1.4, **rounds between the shared table and the regions with the additional timetables (Paris, Lyon) until 2.9**, first region ready at 3.2, tiles until 5.3. The tile step took so long because one of three workers had six of the eight cells and one had none.

**Three patches** (`trials/regions/page-patches/`), each on top of the one before. Six runs each, taking turns; middle (lowest to highest), seconds:

| | First colours | Whole view |
|---|---|---|
| Published state with quicker first colours | 4.0 (3.9-4.3) | 7.0 (6.4-7.5) |
| 1. Neighbouring cells to different workers | 3.9 (2.9-4.9) | 5.8 (4.5-6.9) |
| 2. Search program started before the click | 3.2 (2.6-3.5) | 5.1 (3.9-5.9) |
| 3. Regions out of view wait | 2.9 (2.6-3.5) | 4.2 (3.7-5.0) |

The spreads overlap between neighbouring rows; between the first and the last row they do not. In an earlier series of five runs the published state without any patch took 4.0 (3.3-4.5) and 5.8 (4.9-6.9), and with quicker first colours 3.9 (2.9-4.0) and 6.3 (4.8-7.0): on a fast line that patch alone brings no measurable gain here. It was made for slow lines.

**Phone** (emulated phone size on this computer, so not a phone's speed; trial version of patches 1 and 3; three runs each, middle):

| | All regions, as today | Only regions something needs |
|---|---|---|
| Whole view, both stays | 7.3 and 7.5 s | 5.4 and 6.1 s |
| Regions searched, after three moves | 49 | 22 |
| Processor time until 20 s after the view | 38 s | 15 s |
| Move to Hannover / Paris / Berlin after 2 s | 1.2 / 3.0 / 1.0 s | 1.6 / 1.7 / 1.0 s |
| The same after 20 s | 1.2 / 1.9 / 0.7 s | 1.6 / 2.2 / 1.0 s |
| Highest memory of one process | 1.18-1.39 GB | 1.14-1.17 GB |

Waiting only 5 seconds and then searching the rest saves little (35 s of processor time after 20 s): the saving comes from not searching at all.

**Same values.** Published state against all patches: five cases (Frankfurt, Paris, Strasbourg as places; from and to; all connections and D-Ticket only; computer and phone size) with nine views each, among them the borders at Strasbourg, Aachen, Basel, Zittau and Geneva, Paris, Lyon and all of Germany. 134,492 values compared, none different. In the view of Germany up to 115 of 3,600 points have a value on one side only: fine tiles that happen to be still in memory. That number also changes between two runs of the published page.

**Open:**
- Patch 3 on a phone: the search of a place never ends by itself. So it is not kept for the next visit, the coarse colours outside the view are not made ahead, and the helpers keep their memory. That is a decision, not only a measurement.
- Zooming far out right after the first view then has to search the missing regions. Not timed.
- Patch 2 loads the timetables' first files for visitors who never choose a place.
- Several places: as today, the rest is searched before the next place begins. Not timed. Real phones, Safari, slow lines, changes of day or ticket during a search: not tested.
- The rounds for Paris and Lyon cost about 1.4 s for every place, also far away from there. Starting regions with the first answer and handing them over only if the last answer is the same would be exact; it needs a fourth helper to gain much. Not built.

### The three patches joined on the live state (23 December, late evening)

Joined on 4fbfb38a, which already shows the first colours before the last round with the Paris and Lyon timetables. One change against the text above: **on phones too the rest follows once the view is complete.** So a place is kept for the next visit and the surroundings are made ahead, as today.

"Before" is 4fbfb38a, "after" the same with the three changes. Files from the same computer, browser cache on, runs taking turns, middle (lowest to highest), seconds:

| Frankfurt, Rhine-Main | Runs | First colours | Whole view | All regions searched |
|---|---|---|---|---|
| Computer size, before | 6 | 3.8 (3.5-4.7) | 7.6 (6.7-8.1) | 8.2 (7.5-8.8) |
| Computer size, after | 6 | **2.6 (2.3-2.9)** | **5.5 (4.7-6.2)** | 7.5 (6.9-7.9) |
| Phone size, before | 4 | 4.3 (3.9-4.6) | 6.9 (6.5-7.5) | 9.1 (8.3-9.5) |
| Phone size, after | 4 | 4.4 (4.1-4.8) | 7.3 (6.9-7.7) | 9.9 (9.3-10.2) |
| Phone size, 4 Mbit/s, before | 3 | 11.5 (11.1-12.2) | 49.7 (49.1-49.7) | not measured |
| Phone size, 4 Mbit/s, after | 3 | 11.8 (11.5-11.8) | **43.4 (42.9-44.8)** | not measured |

- **Phone on a fast line: no gain**, rather 0.3 s slower for the view (the ranges overlap) and 0.8 s until everything is searched. The gain there is on slow lines.
- **Three places from the start** (3 runs, seconds since opening, computer size): view 26.6, 24.8, 26.7 before and 24.1, 26.0, 28.1 after; all searched 27.3, 25.8, 27.7 and 26.0, 28.4, 31.5. No gain; the end comes later in two of three pairs.
- **Values the same:** 134,588 compared in the five cases and nine views named above, and 31,411 in the cases three places, a list of 14 (the page took 12 of them), zooming out to Germany the moment the first view was complete, and nine quick changes of direction, day and ticket during the search. None different.
- `checks/site/stopped_search_check.js` passes 12 of 12 at computer and phone size, `moving_check.js` 6 of 6. A region file that cannot be loaded is reported as before.
- After these timings and value runs only the handling of failed files was changed; the check for stopped searches at computer size was repeated after that, the rest was not.
- **A trap in the tests:** the browser tool switches the browser's cache off as soon as requests are intercepted. Files that several workers need then cross the line two or three times (10 MB of 31), which does not happen to visitors. The tools here now block outside addresses in another way. The tables further up were measured without the cache.
- **Not tested:** Safari, Firefox, a real phone, memory, `region_page_check.js` against the full search, `kept_region_map_check.js` (it needs the packed trial).

### On mobile data: only what is looked at (23 December, night)

Where the browser reports mobile data (`connection.type` "cellular") or data saving, the regions out of view are neither loaded nor searched until the map moves there. Then the page says it is finished, and after the usual idle time the helpers give their memory back. The values at the crossings stay, so a move only has to search the missing regions. Browsers that do not report it (Safari, Firefox) behave as before.

Phone size, simulated mobile connection, files from the same computer, Frankfurt, one run each:

| | As elsewhere | On mobile data |
|---|---|---|
| Loaded 12 s after the first view | 58.7 MB | **41.5 MB** |
| Timetables of it | 22.3 MB | 5.1 MB |
| Move to Hannover / Paris / Berlin | 0.4 / 0.5 / 0.7 s | 0.9 / 0.3 / 0.7 s |
| Loaded after these moves | 74.0 MB | 56.1 MB |

Without the street map, which was blocked. 96,304 values compared in five cases (three with nine views; quick changes; three places), none different. `stopped_search_check.js` passes 12 of 12 with the rule at phone size, and at computer size without it.

**Kept for the next visit, as far as it was searched** (24 December). About a second after the last region is done, the searched regions go into the browser's store, marked as a part. The next visit begins with them and searches only what the view lacks. A whole search, once there is one, takes the place of the part. Tested over six visits (`page-patches/kept_part.js`; phone size from the place, computer size to the place): 9 of 49 regions kept after the first visit (9.5 MB), 15 and 19 after the next two; the fourth needed no search at all; the fifth, on another line, searched the rest. All values the same as after one whole search. Far out, some tiles had a value on one side only, because a fine tile there has one only if it was looked at before.

**Limits:** with several places all but the last are still searched completely. The memory at rest was not measured, nor a real phone.

### A fault in the three patches, found and repaired (24 December)

Whoever moved the map within about a second of adding a place could end the search with "Stopped": a region was asked for before the shared table had answered. 10 of 12 quick moves did so on a busy machine. Now such a region waits for the first answer: 23 of 23 pass (`page-patches/move_at_once.js`). The earlier checks had always waited for the view before moving.

### Tried and dropped: shorter rounds for Paris and Lyon

The later rounds improve 0 to 16 of thousands of values. Two exact ways to save them, neither with a measurable gain:

| Try | Runs | Whole view before | after |
|---|---|---|---|
| Later rounds only with the values that got better: near Paris 0.2 instead of 1.2 s for a round, but the joined region then has to be searched in full once more | 5, Frankfurt | 5.5 (4.5-7.2) | 5.8 (5.3-6.9) |
| | 5, Paris | 8.8 (7.7-9.4) | 8.2 (7.7-10.3) |
| All helpers do the view first, not only its middle | 6, computer size | 6.3 (5.0-8.1) | 6.3 (5.2-7.5) |
| | 8, phone size | 7.8 (6.3-8.5) | 7.7 (7.1-8.4) |

My reading: on four cores all are busy anyway, so another order no longer helps, only less work. An earlier impression that phones lose through the three patches did not repeat (3 runs each: 6.8 before, 6.6 with them, ranges overlap).

### The "scout view": what it would take (judged, not built)

The idea is from `ideas/medical-imaging.md`, 5v: first all trains and long-distance buses plus the region around the place, far tiles by a stored extra time.

**The region files as they are do not serve it.** The shared table holds only 131,000 of the 1.16 million rides by train on a weekday (20 countries) and reaches 5,600 of 20,100 train stations. The rest lies spread over all region files, 18 MB.

**One extra file per kind of day would do.** Weekday, 22 countries, packed as patterns with zlib: trains alone 0.87 MB; with buses that get at least 60 km away from their first stop 1.59 million rides (2.75%), 59,600 stations, **1.24 MB**; Saturday 0.93 MB. The side lists are not in this.

**Time for the first colours over the whole view**, phone size, place chosen 8 s after opening. Today: one run each. Scout: an estimate from file sizes, 0.6 MB for the region of the place, up to 0.2 MB for the extra times of the large tiles, and about 1 s to start and calculate:

| Line, view | Today, first / whole view | Scout, file loaded before the click | not loaded before |
|---|---|---|---|
| 4 Mbit/s, Germany | 17 / 47 s | about 3 s | about 5 s |
| 4 Mbit/s, Rhine-Main | 11 / 43 s | about 3 s | about 5 s |
| 10 Mbit/s, Germany | 9 / 21 s | about 2 s | about 3 s |
| 10 Mbit/s, Rhine-Main | 8 / 15 s | about 2 s | about 3 s |

**Open:** the estimate assumes that nothing else uses the line meanwhile; the stored extra times were tested for fine tiles, not for the large ones of a wide view; near the place the walks are needed too, so a city view gains less than the table says; Paris and Lyon city traffic is missing in it.

### Early colours far away: four ways compared (24 December, judged, nothing built)

**Recommended: stored minutes** (from `ideas/astro-physics.md`, 44 and 45). When the place's own region and the shared table are done, the page knows exact times at the table's stops. A small file names one of these stops and a number of minutes for every large tile. The minutes are added in every hour, each hour ends at 24 hours, then the average is taken. Shown only where the learning says the colour is sure **and** the estimate is under 18 hours; the rest stays blank until it is exact.

**How it was judged.** Weekday, all tickets, both directions, average over the day, times of the page's own engine. Per country 120 places to learn from, 72 others to judge: Germany, France, Norway, Sweden, and Slovenia as the small one. Large tiles in a wide view of 6 degrees of longitude. The own region counts as exact, except in the scout, which has its own times there. "Wrong" is a share of all tiles in view; to / from the place.

| | Stored minutes | Patterns (earth-weather 19, 22), 32 | Scout (medical-imaging 5v) |
|---|---|---|---|
| **Everything shown: wrong** Germany | 4.6 / 3.5% | 3.2 / 3.0% | 5.6 / 5.0% |
| France | 5.1 / 3.1% | 3.0 / 2.6% | 11.2 / 12.5% |
| Norway | 5.5 / 4.9% | 4.0 / 3.9% | 1.6 / 1.8% |
| Sweden | 3.8 / 3.7% | 1.7 / 1.5% | 2.2 / 2.2% |
| Slovenia | 0.2 / 0.2% | 0.1 / 0.2% | 0.1 / 0.4% |
| **Only sure ones shown: wrong** Germany | 0.7 / 0.5% | 0.4 / 0.4% | 0.8 / 0.7% |
| France | 0.7 / 0.4% | 0.6 / 0.6% | 1.0 / 1.1% |
| Norway | 1.5 / 1.7% | 0.7 / 0.8% | 0.3 / 0.4% |
| Sweden | 0.8 / 0.5% | 0.6 / 0.4% | 0.5 / 0.5% |
| **Left blank** Germany | 16 / 12% | 16 / 15% | 21 / 18% |
| France | 19 / 12% | 14 / 13% | 41 / 39% |
| Norway | 12 / 11% | 10 / 10% | 10 / 10% |
| Sweden | 10 / 9% | 6 / 6% | 9 / 8% |
| **Bytes per large tile** (Germany, France) | 2.0-2.3 | 6.0-9.6, and about 28 per table stop | 2.0-2.1, and 1.2 MB of rides per kind of day |
| **Whole site**, 821,000 large tiles, 4 days, 2 tickets, 2 directions | **up to 30 MB** | about 75 to 140 MB | about 27 MB and 5 to 10 MB of rides |

The size of the whole site is scaled up from the bytes per tile of Germany and France; Norway, Sweden and Slovenia need fewer. With 6 to 10 patterns the pattern files shrink to 3.2 to 5 bytes a tile, but then leave more blank than the stored minutes (Germany 20 to 24%).

**With the 18-hour rule** the stored minutes give (wrong / worst place / blank, to the place, then from it):

| | To | From |
|---|---|---|
| Norway | 0.2 / 2.4 / 21% | 0.2 / 2.1 / 20% (without the rule the worst place has 19 and 20% wrong) |
| Sweden | 0.4 / 4.8 / 14% | 0.3 / 2.9 / 12% |
| France | 0.5 / 3.8 / 23% | 0.3 / 1.9 / 16% |

The rule was tried on the same places as it is judged on, after the astronomy session had found it on others. In Germany it was not run.

**Tiles that are not reached at every hour** (here: no connection within 24 hours at 8 or at 21 o'clock; over 60 km away and outside the own region: Norway 27%, Sweden 14%, France 4%, Germany next to none):

| Right colour there, everything shown | Norway | Sweden | France |
|---|---|---|---|
| Stored minutes | 61 / 69% | 67 / 67% | 74 / 78% |
| Patterns | 82 / 81% | 85 / 87% | 79 / 88% |
| Scout | 95 / 95% | 93 / 92% | 91 / 93% |
| Station table, its best case | 66 / 68% | 79 / 80% | 78 / 84% |

This is where the stored minutes are weakest, and what the 18-hour rule is for.

**Station table (earth-weather 26).** Judged with *exact* times to its stations, so this is the most any table between them could reach. 800 stations, over 60 km away and outside the own region, to / from: Germany 92.0 / 92.3%, France 92.3 / 94.8%, Norway 85.8 / 86.0%, Sweden 91.1 / 92.3%. Stored minutes on the same tiles, counting only those reached at 8 and 21 o'clock: Germany 94.9 / 96.1, France 94.0 / 96.5, Norway 94.5 / 94.5, Sweden 92.9 / 93.4; the station table there: 92.0 / 92.3, 92.9 / 95.2, 92.9 / 93.1, 93.1 / 94.0. It needs the station and minutes per tile as well, so its tables come on top of a file as large as the recommended one. At the density of 800 stations for Germany, all countries together would be about 4,800 stations by residents; a table grows with the square, so about 8 MB for each of the 16 combinations. It would gain an earlier start, before the shared table is there. The table itself was not calculated.

**Not tested:** other days than weekday and the D-Ticket; single hours; large tiles learnt from places in all countries together, as a real file would be; fewer than 120 places to learn from (the astronomy session found 48 enough); anything in the browser. The time to the first whole view is an estimate: it could come as soon as the shared table has answered, on a phone at 4 Mbit/s after roughly 17 instead of 47 s.

## Early colours in the browser: first stage

One file per direction for a weekday, all 22 countries, stored minutes, only sure colours, only under 18 hours, tiles in Slovenia in files of their own. Behind the trial "First colours far away" (`early=on`, off by default), built on 79a5f44a. The programs and the change to the page: `trials/regions/early-colours/page/`.

**How the page does it.** The shared table's first answer now also brings the 24 hourly times at its 38,955 stations (about 25 thousandths of a second more). A small file names one of these stations and a number of minutes for every large tile. The colour is painted where the usual error leaves it as it is and nothing exact is there yet. It never becomes a value: the card, the legend and the lists do not see it. Early colours come for one place, "All connections", Monday to Thursday, the average of the whole day. Tiles that the additional set of Paris and Lyon can reach stay blank, which is most of France.

**Time from adding Frankfurt to the map**, seconds, middle of three runs (all runs lay within about 3 s, at 4 Mbit/s within 9), on a quiet machine, wide view with Germany in the middle:

| | Quarter of the view | Third | Half | 80% | Whole view |
|---|---|---|---|---|---|
| Laptop, 4 Mbit/s, without / with | 30.7 / 9.7 | 31.6 / 9.7 | 36.9 / 19.1 | 44.0 / 38.4 | 57.4 / 59.2 |
| Laptop, 10 | 11.2 / 4.3 | 11.2 / 5.5 | 13.2 / 6.4 | 15.8 / 14.1 | 21.0 / 21.6 |
| Laptop, 25 | 5.7 / 4.1 | 6.3 / 4.1 | 6.7 / 5.2 | 8.2 / 7.7 | 10.0 / 10.7 |
| Phone size, 4 | 31.6 / 10.4 | 33.7 / 10.4 | 37.2 / 33.7 | 51.5 / 53.4 | 55.0 / 56.2 |
| Phone size, 10 | 11.8 / 4.8 | 12.7 / 6.4 | 14.1 / 11.7 | 17.5 / 17.4 | 18.5 / 18.4 |
| Phone size, 25 | 8.3 / 3.6 | 8.8 / 5.7 | 9.7 / 8.6 | 11.1 / 11.4 | 11.8 / 12.4 |

So a quarter to a third of the view comes much sooner, half of it on the laptop too, and the whole view not at all. The very first colour is no sooner on the phone at 10 and 25 Mbit/s (3.7 without, 4.7 with), but without early colours it is only the ground around the place. The reason for the limit: in these views 34% (phone size) and 49% (laptop) of the tiles get an early colour, the rest is not sure enough. Loading the files before the first place is chosen changed nothing at 10 Mbit/s (two runs).

**Do colours change before the visitor's eyes?** Frankfurt: 1.4% of the early tiles on the laptop (1,714 of 125,158) and 0.6% at phone size get another colour later, nearly always the neighbouring one (4 and 5 tiles by two steps). Other places, laptop: a village in the Prignitz 0.5%, Berlin 0.7%, Ljubljana 0.1%, Paris 0.9%, Manchester 1.1%, Lyon 2.7%, Stockholm 5.9%. They lie along the edges between two colours, where the exact map is ragged as well. The final colours of the large tiles were the same with and without the switch at all seven of these places.

**Right colours, all countries learnt together** (24 places per country; judged at places not learnt from; tiles outside the own region; share of the early colours that change later, to / from the place):

| | Laptop view | Phone view | Coloured early, laptop |
|---|---|---|---|
| Germany (23 places) | 0.3 / 0.5% | 0.8 / 1.3% | 66 / 69% |
| France (18) | 2.7 / 1.9% | 5.1 / 3.6% | 60 / 61% |
| Norway (18) | 2.0 / 2.3% | 2.3 / 2.5% | 32 / 29% |
| Sweden (18) | 3.2 / 3.9% | 3.4 / 3.6% | 25 / 26% |
| Slovenia (6) | 0.3 / 0.3% | 0.4 / 0.2% | 24 / 23% |

Single places are much worse: up to 26% in France, 40% in Norway and Sweden (phone view). One likely reason, not proven: the table's own answer at a station is often later than the true time there, because local rides are not in it (at 59 to 82% of the stations and hours at six places), and by how much depends on the place.

**Size.** 1.03 MB (from) and 1.09 MB (to), 1.3 bytes a large tile. One kind of day for both directions is 2.1 MB; four days and two tickets would be about 17 MB, not 30.

**Work per update.** 24 places per country are enough. Wrong among all tiles of the view, 18-hour rule, to / from, learnt on 24, 48 and 120 places: France 0.61 / 0.34, 1.08 / 0.60, 0.54 / 0.33%; Norway 0.33 / 0.24, 0.35 / 0.29, 0.24 / 0.18%; Germany 24 places 0.69 / 0.49, 48 places 1.05 / 0.71%. 528 places need about 4.3 hours of one core (a good hour on four), the times at the table's stations about a quarter of an hour, the learning about half an hour: roughly two hours for a weekday. This is added up from the parts, not measured in one go. Those comparisons were made country by country. With all countries learnt together, 12 places per country gave nearly the same as 24 in Germany, France and Slovenia, and slightly fewer wrong colours in Sweden, for half the search time; in Norway they coloured only 19 / 20% instead of 32 / 29% (laptop), with up to 5.4% wrong.

**Do old minutes still hold after an update?** Minutes learnt on today's weekday, used on the weekday of e5c1713f (10 places per country, exact times on both sides, to / from; same number of tiles shown):

| Another colour later | Today | e5c1713f | Friday | D-Ticket only |
|---|---|---|---|---|
| Germany | 1.3 / 0.6% | 2.7 / 4.9% | 1.4 / 1.3% | 4.3 / 2.6% |
| France | 1.5 / 0.7% | 2.9 / 5.7% | 1.8 / 1.2% | 1.8 / 0.9% |
| Norway | 2.8 / 0.8% | 5.9 / 5.1% | 3.9 / 2.7% | same as today |
| Slovenia | 0.0 / 0.4% | 4.8 / 8.3% | 0.0 / 0.4% | 0.0 / 0.3% |
| Sweden | 4.1 / 2.9% | 6.3 / 7.0% | 4.8 / 5.6% | same as today |

Only 0 to 3% of the trips differ between the two states, but the journeys had become 12 to 30 minutes quicker on average. So the minutes have to be learnt again after such an update. Learning again only where something changed was not tried: the change was everywhere.

**Friday can use the weekday minutes.** With one and a half times the usual error as the limit, Germany has 0.7 / 0.8% and France 1.0 / 0.7% wrong, and shows 70 / 79% and 64 / 78% instead of 80 / 85% and 74 / 84% of the tiles. **"D-Ticket only" cannot**, at least in Germany: even with twice the error 2.4 / 1.2% stay wrong.

**Not tested:** a real phone (the phone size ran on the computer's processor), Firefox and WebKit, Saturday and Sunday, several places at once, single parts of the day, checks of the page beyond the final colours.

## What a first wide view downloads

Page of 79a5f44a, weekday, one place just added, at 10 Mbit/s; Frankfurt, Lyon, Stockholm and Praha, each at laptop and phone size. No change to the page came out of this; the study was stopped on 24 December.

**What is loaded.** From adding the place until the view is complete 7 to 27 MB, mostly the regions' timetables. 19 to 43% of all these bytes belong to regions that no tile on the screen needs: they are in the margin of a fifth that the page fills around the view, or only beside it. Another 4 to 18% are rides that do not run on a weekday, in regions that are needed.

**One kind of day.** All 48 region files have 18.2 MB. With weekday rides only they have 12.3 MB, Friday 12.3, Saturday 7.9, Sunday 6.6. Weekday files plus files with all other rides would be 21.5 MB, so 3.4 MB more on the site; whoever looks at another day would load more than now. Leaving out rides that start between 1 and 4 o'clock saves 0.06 MB, so the night is not worth it.

**Measured** with copies of the page (two runs each, mean of the eight views, against today; seconds from adding the place):

| | Last timetable a visible tile needs | View complete, margin included where there is one | Bytes |
|---|---|---|---|
| Weekday files | 10% sooner (-1 to 24%) | 10% (2.2 s) | 15% less |
| No margin | 8% (-2 to 27%) | 18% (3.7 s) | 25% less |
| Both | 18% (8 to 31%) | 26% (5.3 s) | 37% less |

The first column is what a visitor notices. With weekday files the final colours were the same at four places. So for the visible part the gain stays just under a fifth. The cheapest half of it is to load the margin only after the visible regions; without the margin at all, blank edges would show when the map is moved.

**The direction not chosen** was not measured. Earlier counts in four regions say that 42 to 47% of the rides are needed when coming from outside. Judging by Saturday (40% of the rides, 7.9 MB), such files might have about 8 MB instead of 12.3, but the place's own region needs all rides, and the marks take hours to calculate.

**Not tested:** 25 Mbit/s (only single runs), a real phone, other days, several places.

