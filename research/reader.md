# What the reader found (23 December 2026)

Papers, theses and documentation read for the other research sessions, with an eye for results that speak **against** our present ideas. `SPEC.md` ranks above this note. Every figure comes from the source named beside it, on other machines and data. Own measurements on walks between stops are in `trials/walks/README.md`.

How far each source was read: **[text]** the parts that matter to us in the full text, **[part]** skimmed or one section, **[abstract]** abstract only, **[title]** title and keywords only.

## In short

- **Against regions:** splitting a timetable into cells helps trip requests from A to B. With few levels it made the comparable method slower on Germany, and its main gain, leaving out cells far from the goal, does not exist when every tile is a goal.
- **Against "patterns are small":** repetition pays mostly across the days of a week, much less within one day.
- **Against the widest blocks:** in a study of street searches done side by side, 32 or 64 at once were best. More was slower. So 128 tiles should be measured against 32 and 64.
- **Against footpaths of 500 m:** walks cut short lose some journeys. Measured on our data in `trials/walks/README.md`: the lists of stops per tile matter more than the changes.
- **Against means:** a well-known analysis program uses the median, because a mean cannot hold "not reachable".
- **For the present search:** nothing found beats a plain scan for one place to all stations over a whole day.
- **Not found:** measurements of maps with millions of hexagons on real phones, in English, Chinese or Japanese.

## Regions

- [T-REX](https://arxiv.org/abs/2605.18778) (2026) [text, without appendix]. Cuts where few rides cross, lets cells differ in size. Cuts by coordinates were much worse. Connection Scan with cells was slower than without in Paris (6.3 against 3.3 ms). On Germany it took 139 and 123 ms with one and two levels against 82 ms without, and paid from three levels on (19 to 83 ms). All of this is one stop to one stop.
  *For us (own conclusion):* cells may still be worth it for downloading and memory. For speed, only crossings from border to border carry over.
- Wens and others, [decomposition of transit networks for shortest paths](https://doi.org/10.1016/j.cor.2026.107770) (December 2026) [title]. Closed. Sounds close to our question, so worth getting through a library.

## Storing the timetable

- [Bast and Storandt, frequency-based search](https://doi.org/10.1145/2666310.2666405) (2014) [text]. Repeating trips stored as patterns: a single day shrinks only 1.7 to 3.1 times, a week 7 to 16 times. For a single day Connection Scan was about twice as fast.
- [Grouping trips that do not overtake](https://arxiv.org/abs/2308.06629) (2023) [text, two pages]. The smallest number of groups can be found exactly, but on real timetables, Germany's among them, the simple way (put each trip into the first group that fits) gives the same number. The simple way is enough.
- [Recurring timetables in Japan and Canada](https://arxiv.org/abs/2606.14713) (2026) [abstract, results skimmed]. In the middle, an operator has four kinds of day. With 69% (Japan) and 58% (Canada) of operators, one kind of day is wholly contained in another. This supports one trip carrying its kinds of day. But 15% and 36% have kinds of day with nothing in common, and allowing small differences in time rarely helps.
- [Trip-based search over a year](https://arxiv.org/abs/2109.14143) (2021) [part]. Also gives each trip a set of days instead of copying it. Its search over the whole timetable took about four times as long as over days unpacked beforehand. Its prepared changes are far too large for us (Germany: 163 GB for all days). So unpacking one kind of day before the search is sensible.
- [MapLibre tile format](https://arxiv.org/abs/2610.25755) (2026) [part]. Data stored column by column shrinks better in larger units; short columns shrink badly. Many small region files would cost download size.
- [Time-dependent graph with node lists](https://arxiv.org/abs/2410.15715) (2024) [part]. Needs 1.3 to 2.4 times the memory. Not for us.

## The search

- [Connection Scan](https://arxiv.org/abs/1703.05997) (2017) [text]. SIMD with 8 lanes gave 1.9 times, not 8. Fetching data ahead gave 1.02 times.
- [Connection Scan with prepared shortcuts](https://arxiv.org/abs/2604.16149) (2026) [part]. Fastest when only travel time counts, 1.9 to 4.2 times. For trip requests from one point to another.
- [Early pruning](https://arxiv.org/abs/2603.12592) (2026) [part]. No gain for Connection Scan.
- [One to all with unlimited walking](https://doi.org/10.4230/OASIcs.ATMOS.2020.1) (2020) [text]. Germany, one departure: 411 ms to all stops, 606 ms to all 6.9 million street points, against 4,332 ms the plain way. The scan alone is about 380 to 390 ms. The last walk is done in one sweep over the street points in a fixed order. Nine hours of preparation. Whole-day search is named as future work.
  *For us:* the idea of one ordered sweep for the last walk is useful; the preparation is not.
- [One to all over a day on several cores](https://publikationen.bibliothek.kit.edu/1000012903/975304) (2009) [part]. About 3 times as fast on 4 cores and 5 times on 8. Memory is the limit.
- [Searches in bundles](https://doi.org/10.5445/IR/1000196146) (thesis, 2026) [text of sections 4.9.1 and 7.6]. Street networks, not timetables. Neighbouring starting points are advanced together: best with 32 (8.6 and 5 times as fast) or 64, slower beyond, because the searches share too little near the start and the cache fills up. Two to three times as fast even without SIMD.
  *For us:* the nearest published relative of "several places in one search" and of blocks of neighbouring tiles. Places far apart share less than neighbours.
- [Dijkstra with minimum change times](https://arxiv.org/abs/2603.11729) (2026) [part]. Shows that dropping a ride because another between the same two stops is no worse gives wrong results once changing takes time, since somebody already sitting in the dropped one needs no change. Any thinning out of rides on our side has to respect this.
- [Several goals at once in trip-based search](https://arxiv.org/abs/2111.06654) (2021) [part]. 90 to 95% faster than one goal at a time. We already do all goals at once.

## Walks

- [Wagner and Zündorf, unlimited walking](https://doi.org/10.4230/OASIcs.ATMOS.2017.7) (2017) [text]. With all walks up to about 8 minutes (some 600 m) between stops, 25% of daytime searches were still slower than with unlimited walking, one in eight by over an hour. Based on 100 random trips. Without added walks it was 75%.
- [Labels for walking](https://arxiv.org/abs/1906.08971) (2019) [part]. Between 6 and 20 h, unlimited walking shortens random journeys by 7% on average in London, 15% in Paris and 37% in Switzerland, compared with short walks only.
- [Planner on the device](https://zenodo.org/records/24442211) (2026) [text]. Its limit of 128 stops near the start loses about 4% of journeys. Its timetable is used as stored, 30.5 MiB, without unpacking.

## Drawing and phones

- Same planner: WebAssembly took 1.49 times as long as the native program. An iPhone 15 needed 0.7 times and a Redmi Note 10 about 3 times as long as the browser on a rented computer. Single runs.
- [deck.gl's own advice](https://deck.gl/docs/developer-guide/performance) [text]. Smooth up to about 1 million items on a laptop of 2015, 10 to 20 pictures a second near 10 million, crashes somewhere between 10 and 100 million. Phones are said to be more sensitive to memory, without figures.
- [Hexagons as rhombic textures](https://doi.org/10.3390/rs16112022) (Nanjing, 2024) [part]. A hexagon grid is laid out as square pictures on the graphics processor, so a cell's place follows from its position in the picture and needs no coordinates. Used there for calculating on a computer, not for drawing in a browser. H3 is built differently, so this is an idea, not a recipe: worth a look only if 6 bytes per tile turn out too many.
- [Chinese web map with 1.9 million points](https://doi.org/10.32629/gmsm.v8i6.2385) (2025) [abstract]. Columns of numbers and WebGL, 60 pictures a second. The device is not named.
- [Japanese city models](https://arxiv.org/abs/2602.23660) (2026) [part]. MapLibre with deck.gl blocked the page for 3 ms while loading, CesiumJS for 21,357 ms. Loading only, no phones.
- [Browser pipeline](https://arxiv.org/abs/2608.23609) (2026) [abstract]. Moving work to a worker raised 52 to 144 pictures a second. WebAssembly made the calculation 1.5 to 1.6 times as fast but the picture no smoother.

## Similar maps

- [Accessibility of Germany](https://arxiv.org/abs/2610.32479) (Munich, October 2026) [text]. Hexagons of H3 level 10, about 40 million, public transport from the same open German timetable. Prepared in advance, only Monday 7 to 9 h, first wait not counted, walks up to 300 m. It shows how well things can be reached, not travel times to a place of one's own choice. Its public transport times fit measured journeys less well than its other modes; timetables tend to be too hopeful.
- [Conveyal's method](https://docs.conveyal.com/analysis/methodology) [text]. Uses the median or another percentile of the travel time over the departure window, because a mean cannot take in departures from which the goal is not reached.
  *For us:* check that an hour in which some departures do not arrive is not shown as a normal mean.

## Second round: questions from two sessions

**Can a whole day for all stations be had without visiting every ride?** Yes, exactly, but it did not pay for one day. [Bast and Storandt](https://doi.org/10.1145/2666310.2666405) (2014) [text] carry "from a to b, every p minutes, lasting c" as the value at a station and join such values along the lines. One stop to all, Germany, a whole week, few footpaths: 7.8 s against 26.0 s for Connection Scan. For a single day the same work over all stations took 451 hours against 249 for Connection Scan. The authors say the method pays only when it saves very many steps.

**Several places in one search: does distance between them matter?** No measurement with scattered places was found. [MITra](https://doi.org/10.14778/3603581.3603594) (2023) [part], a system for many starting points in one pass, deliberately tests starting points close to each other, as earlier work did. SIMD alone gave 1.4 to 2.3 times. The rest came from shared steps and grew from 16 to 256 starting points. On sparse road networks with only 16 it could even lose for the simplest search. [Bundled street searches](https://doi.org/10.5445/IR/1000196146) say the same in words: it pays when all searches touch largely the same edges. [Sorting requests into groups first](https://doi.org/10.1109/icde48307.2020.00107) (2020) [abstract] is a research subject of its own.

**Do cells help when the question is one place to everywhere?** On streets, yes. [Areas reachable by car](https://arxiv.org/abs/1512.09090) (2015) [part]: 1,184 ms the plain way for 500 minutes of driving in Europe, 25 to 61 ms with cells or prepared orders. There, one number per pair of border points is enough. In a timetable each pair needs a list for the whole day, and every tile inside a cell still has to be worked out. No measurement for timetables was found, so this stays open (own conclusion: little to expect).

**Memory of a page on iPhones.** A WebKit developer names a soft limit of [about 1.5 GB](https://bugs.webkit.org/show_bug.cgi?id=277848), somewhat lower on models with less memory. Pages may go above it while the rest of the phone needs little. In the same report, users saw about 3 GB on an iPhone 15 Pro, and 1.5 to 3 GB on an iPhone 12 Pro, falling in the days after a restart. A [second report](https://bugs.webkit.org/show_bug.cgi?id=227636) shows a page closed above 1.5 GB. WebKit also counts a page's graphics memory [towards the page](https://bugs.webkit.org/show_bug.cgi?id=256703). A 2026 study of language models in the browser gives [under 500 MB](https://arxiv.org/abs/2605.20706) [part] for iPhones, without saying how it was measured; it fits none of the other reports.

**Millions of points on weak phones.** Still no measurement found. Arm gives [180 MB for what the vertices hand over](https://developer.arm.com/community/arm-community-blogs/b/mobile-graphics-and-gaming-blog/posts/memory-limits-with-vulkan-on-mali-gpus) on the Mali processors of that time (2019) [part], enough for about 2 million vertices at 64 bytes. An answer in [Arm's forum](https://community.arm.com/support-forums/f/graphics-gaming-and-vr-forum/48178/question-about-vertex-limitation-opengl-es-api) says OpenGL ES splits the work by itself when the number of points is known at the call, so the danger there is slowness rather than a crash (own conclusion for WebGL). Figures for "splats" are a poor guide: they are sorted and overlap, our tiles are not and do not.

**Unpacking in the browser.** No phone figures found. On an Apple M2, [zip.js](https://jsr.io/@zip-js/zip-js/2.15.0/BENCHMARKS.md) [part] unpacked one 20 MB text in 66 ms with `DecompressionStream` and 78 ms with WebAssembly. For 5,000 files of 2 KB it was the other way round, 628 against 476 ms. So: few large pieces.

**Not reachable:** the full text of [WebAssembly and WebGPU on five phones](https://doi.org/10.1145/3822517.3848678) (November 2026). It is marked open, but the publisher's site did not hand it to an automated request.

## Third round: questions about the step from stations to tiles

**Has anyone published many step functions on one common axis for many targets?** No earlier version and no counter-example was found. Two neighbours:
- [masspcf](https://arxiv.org/abs/2404.07183) (2024) [text], a program for piecewise constant functions. It walks through two functions at a time and builds a common axis on the way. Many functions are joined in a tree of pairs. It has no targets that share sources, and SIMD is not mentioned.
- Seen as arithmetic, the step is a known one: a sparse table (tiles by stations) times a full table (stations by axis), with "smallest of sums" in place of "sum of products". So experience with that product applies. The newest work for ordinary processors, [BRIK](https://arxiv.org/abs/2612.13422) (December 2026) [text], keeps a result row in registers over up to eight entries, or loads an input row once for up to four result rows. It is 1.45 to 5.53 times as fast as four other programs, on neural-network tables with ordinary sums.
  *Tried on our step:* registers over 4, 6 and 8 walks instead of 2, in WebAssembly, Germany from and to Berlin, 3 rounds: 519 to 530 ms (from) and 584 to 598 ms (to) in the last round for all four forms, same values. **Nothing to gain.** The second idea, one row for several tiles, was not tried.

**Can the lists be smaller and still be read without unpacking?** Hardly. [PackSELL](https://arxiv.org/abs/2604.13433) (Kyoto, April 2026) [part] puts the step to the next column and the value into one word, with a marked extra word where the step is too large. It was made for graphics processors. Worked out for our 10.8 million walks in Germany, to the exact second, station lists included:

| Layout | Bytes per tile |
|---|---|
| Today: 1 byte station, 2 bytes seconds | 23.2 |
| PackSELL's way, words of 16 bits, 3 bits for the step (21% need an extra word) | 19.3 |
| As few bits as the block needs | 19.7 |
| As few bits as the tile needs for the seconds | 19.4 |

About 4 bytes per tile, some 6 MB for Germany, for more work at every reading: not worth it.

**Chinese work on a whole day per grid cell, with running times?** None found in Chinese; the keyword search in OpenAlex returned unrelated articles, and the journal's site refused the Wuhan paper of 2017. Nearest in English: [Fayyaz et al.](https://doi.org/10.1371/journal.pone.0185333) (2017) [part], between stops only. 134 stops, every 5 minutes from 5 to 20 h: 210 s. The 6,265 stops of Utah's network, every 10 minutes: almost 6 days.

## Fourth round: four questions from the regions and storage sessions

**How far is a table chosen by a rule of thumb from the smallest one?** For timetables, still nobody measured it. For streets there is now a good comparison: [Bökler and others](https://arxiv.org/abs/2406.19164) (2024) [part] worked out the true optimum for networks that keep all distances up to a factor. On ten US street networks (5,000 to 17,000 points) the simple greedy choice was a median of 0.0%, 0.1% and 0.5% heavier than the optimum, for factors 1.2, 1.5 and 2. Where all edges count the same, it was much worse: up to 129% in one group of small random networks at factor 3, there against a lower bound.
*For us:* encouraging, not a proof. They allow detours and weigh edges by length; we need exact arrivals and count rides, which is nearer to their bad case. The exact problem is [hard even on parts of a grid](https://arxiv.org/abs/2603.21442) (2026) [part], and that paper has no measurements.
*One idea can be taken over:* they fix every edge that all permitted ways of some pair use. In the same way, count the rides that every permitted way of some needed connection uses. If "needed" is defined without our own choices, that count is a lower limit for the table, and the distance to our table an upper limit for what could still be saved (own conclusion, not tried).

**Can one region be updated alone, and how fast?** Yes, in principle. [T-REX](https://arxiv.org/abs/2605.18778) (2026) [part] calculates again only the cells with changed changes between trips, from small cells to large, and skips a larger cell when nothing changed below it. No time for a single cell is given. Measured with up to 128 threads: all of Europe, two days, 24 s for the changes between trips and 54 s for the cells; only the hours from 7 to 9, 8 s and 5 s. Germany as a whole: 5 s and 11 s. One thread for Europe's cells: 46 minutes. The quick form of the update never removes entries that are no longer needed, so the authors advise a full run now and then. For Connection Scan with cells, [the paper](https://arxiv.org/abs/1703.05997) [part] gives only full runs: 114 to 329 s for Germany with 16 threads.
*For us:* what can be caught inside a region depends on that region's rides only, so it can be kept for unchanged regions. Which connections are needed depends on all regions and has to be chosen again (own conclusion).

**Has a compact timetable been searched directly, one place to everywhere, for a whole day?** No exact match, two near ones:
- [Bast and Storandt](https://doi.org/10.1145/2666310.2666405) (second round) search trips joined into "every p minutes", one to all.
- [Witt](https://arxiv.org/abs/2109.14143) (2021) [text] keeps each trip once with a row of bits for its days, up to a year, and searches that form for a whole day. But from one stop to one other, with tables of changes prepared in advance (26 minutes for Germany with up to 128 threads; 163 GB if the changes of all days are laid out). The compact form was about 4 times slower than two days laid out flat, 8 times in Madrid. Being at most a tenth slower, as the storage session measured, is therefore a good result, though the methods differ.

One more search each in Japanese and Chinese led only to the known English and German papers.

**Is reading rides out of order inside a short window known?** Yes, for ordinary shortest paths, under several names. A point may be finished early if its value is no more than the smallest open value plus its shortest incoming edge: no later step can still improve it. [Crauser and others](https://doi.org/10.1007/BFb0055823) (1998) call it the IN criterion, Goldberg the "caliber lemma"; both as told by [Kainer and Träff](https://arxiv.org/abs/1903.12085) (2019) [part], who prove a stronger form and say that such points may be finished "in some order, or in parallel". For timetables, with the change time as the shortest edge, nothing was found.
*For us:* call it a known principle, newly applied, not a new one. The rule rests on the smallest step between two rides. Between two rides of the same trip there is no change time, so those must stay in order (own conclusion).

## Languages and gaps

- **Chinese and Japanese:** CNKI, Wanfang and CiNii gave nothing readable, Baidu Xueshu asks for a robot check, DBLP and Semantic Scholar refuse automated requests. The search therefore went through OpenAlex by language and country and through English papers by groups there. On timetable search, the results were almost all about making timetables, not searching them; an article on Xiamen ([layered search](https://doi.org/10.13229/j.cnki.jdxbgxb.20240841), 2024) [abstract] brings nothing new for us. This does not show that nothing exists, only that nothing could be reached.
- Programs of Japanese and Chinese route planners: nothing technical found.
- A Korean study on travel-time areas is behind a robot check and known by title only.
- Several places in one timetable search over a whole day: nothing published was found. Our own measurements are the better source.
