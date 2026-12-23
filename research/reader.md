# What the reader found (23 December 2026)

Papers, theses and documentation read for the other research sessions, with an eye for results that speak **against** our present ideas. `SPEC.md` ranks above this note. Nothing was measured here: every figure comes from the source named beside it, on other machines and data.

How far each source was read: **[text]** the parts that matter to us in the full text, **[part]** skimmed or one section, **[abstract]** abstract only, **[title]** title and keywords only.

## In short

- **Against regions:** splitting a timetable into cells helps trip requests from A to B. With few levels it made the comparable method slower on Germany, and its main gain, leaving out cells far from the goal, does not exist when every tile is a goal.
- **Against "patterns are small":** repetition pays mostly across the days of a week, much less within one day.
- **Against the widest blocks:** in a study of street searches done side by side, 32 or 64 at once were best. More was slower. So 128 tiles should be measured against 32 and 64.
- **Against footpaths of 500 m:** walks cut short lose some journeys. How many depends strongly on place and hour.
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

## Languages and gaps

- **Chinese and Japanese:** CNKI, Wanfang and CiNii gave nothing readable, Baidu Xueshu asks for a robot check, DBLP and Semantic Scholar refuse automated requests. The search therefore went through OpenAlex by language and country and through English papers by groups there. On timetable search, the results were almost all about making timetables, not searching them; an article on Xiamen ([layered search](https://doi.org/10.13229/j.cnki.jdxbgxb.20240841), 2024) [abstract] brings nothing new for us. This does not show that nothing exists, only that nothing could be reached.
- Programs of Japanese and Chinese route planners: nothing technical found.
- A Korean study on travel-time areas is behind a robot check and known by title only.
- Several places in one timetable search over a whole day: nothing published was found. Our own measurements are the better source.
