# Faster search: research and trials (23 December 2026)

What was read, what was tried against the present engine on the published data, and what came out. Working notes; `SPEC.md` ranks above them.

**In short**
- **Several places in one search** pays where the network is cut into regions: with 8 places at a time the search over all regions is 1.6 to 1.7 times as fast, every value the same. Finished as a file of its own, `prototype/always-on/places.h`, for the design with all countries always on. For a single place it changes nothing.
- With Germany as one table it does not pay: several ordinary engines side by side are faster within the same memory.
- **The step from stations to tiles** took longer than the search. A first faster form (eight tiles at once) was built here and has been replaced by a better one (`claude/research-walks-tiles`).
- No published method was found that beats the present kind of search for one place to all stations over a whole day. A second reader looked for evidence against this and found none.

## Where the time goes

Natively, one thread, Monday–Thursday, before any change, seconds (least to most of 3 runs):

| | Search | Tiles |
|---|---|---|
| Germany, village (Dobbertin), to | 1.0–1.5 | 2.5–2.6 |
| Germany, village, from | 0.8–1.1 | 2.0 |
| Germany, Berlin Alexanderplatz, to | 1.6–1.9 | 3.1–3.2 |
| Germany, Berlin Alexanderplatz, from | 1.2–1.3 | 2.8 |
| 14 further countries joined, village, to | 3.3–3.6 | 3.3–3.8 |
| 14 further countries joined, village, from | 3.3–4.1 | 3.1–3.4 |

- "14 further countries" has 32.6 instead of 15.9 million rides and 4.46 instead of 1.62 million tiles (large ones abroad). Twice the rides took 3 to 4 times as long. Likely cause, not measured: more of the data lies outside the processor's cache.
- **Lists:** a list of 49 was not run as a whole. The page calculates each place by itself, so it costs about 49 times one place, divided by the engines running side by side.
- **How far into the next day the search is needed:** when leaving at 24:00, 50% of Germany's stations have arrived (or are reached) by 33 to 38 h, 99% by 39 to 44 h, the last at 48 to 56 h.
- **The machine is shared and noisy.** The same search took up to three times as long at other moments. Figures below come from builds taking turns; compare only within one table.

## Several places in one search

Every ride and every station is visited once for 8 places, whose arrivals lie side by side and are compared together (WebAssembly SIMD). Afterwards one place at a time is taken out in the engine's usual form, so everything behind the search stays as it is.

### In regions: worth it

**The real region files** (29 regions and the shared table, 14 countries, weekday), the search step by step as the page does it, 16 places at random stations, one engine, milliseconds for all places together, middle (least to most) of 3 rounds:

| | | One by one | 8 at once | of it taking out |
|---|---|---|---|---|
| Own regions | to | 2,473 (2,468–2,474) | 3,294 (3,155–3,401) | 182 |
| | from | 2,076 (1,823–2,077) | 2,489 (2,425–3,201) | 157 |
| Shared table | to | 2,032 (1,769–2,715) | 1,266 (982–1,384) | 352 |
| | from | 1,686 (1,673–1,895) | 1,165 (1,151–1,400) | 318 |
| Every region | to | 25,690 (24,837–25,857) | 15,116 (14,232–15,775) | 2,737 |
| | from | 19,808 (18,870–20,033) | 12,172 (11,494–13,365) | 2,187 |

4 at once, in a run of its own: every region 25,940 → 20,337 (to) and 22,344 → 17,446 (from), so only 1.3 times as fast. The engine's memory, used by both ways in turn, was 194 MB with 8 at once and 130 MB with 4.

"Own regions" is the search in the region a place lies in; there only a few places share a region, and with fewer than about four an ordinary search each is better. "Taking out" is part of the time before it.

**Checked** in the same runs: of 4.99 million numbers handed from part to part and 421 million hourly means of all stations, none differs, with 8 and with 4 at once. For Germany as one table, 311 million tile values with 4 at once: none differs (`check_batch.c`). About 2% of the stations keep a pair more or fewer with the same arrival, which changes no answer.

**Cut-outs of Germany**, made for the first test: rides with an end inside a box, what comes from outside taken from a search of the whole table and put in at the edge. 16 places, milliseconds together, middle of 5:

| Box, places | | One by one | 4 at once | 8 at once | 16 at once |
|---|---|---|---|---|---|
| Around Munich, places all over Germany | to | 1,018 | 653 | 591 | 453 |
| | from | 801 | 512 | 387 | 357 |
| Around Munich, places close together | to | 1,166 | 600 | 483 | 446 |
| | from | 725 | 437 | 350 | 323 |
| Cologne and the Ruhr, places close together | to | 1,443 | 1,039 | 864 | 1,173 |
| | from | 1,052 | 678 | 561 | 624 |
| North-east, places all over Germany | to | 663 | 443 | 381 | 437 |
| | from | 450 | 310 | 277 | 277 |

The rounds spread by 10 to 60%. None of 761 million tile values differs. Eight is the best size: sixteen gains little or loses, and needs up to 226 instead of 130 MB. Places close together gain somewhat more, as expected.

### Germany as one table: not worth it

12 places at random, search and tiles, several engines side by side, seconds, middle (least to most) of 4 rounds:

| | To | From | Memory per engine | First place ready (to / from) |
|---|---|---|---|---|
| 3 engines, one place at a time | 21.3 (20.8–22.2) | 17.9 (15.4–18.1) | 380 MB | 3.8 / 3.8 |
| 2 engines, 4 places at a time | 32.5 (30.6–32.9) | 24.2 (23.1–25.9) | 716 MB | 17.3 / 13.1 |
| 3 engines, 4 places at a time | 21.8 (19.1–21.9) | 14.0 (11.8–14.7) | 716 MB | 16.8 / 11.6 |

The page allows its engines 1,500 MB together, so the first two lines are the fair comparison. The lists of the shared search alone take 0.3 to 0.45 GB for 4 places, and a first result comes much later. In first native runs the search alone had looked twice as fast; that did not hold in WebAssembly with engines side by side.

**In the page** (measured by the session for the always-on timetables, 23 December 2026, not here): a list of 49, 14 countries, weekday, 3 helpers in the browser, search and handing over without tiles: 22 instead of about 80 s (to), 19 instead of about 67 s (from). That is more than the factor above, because each region is now also loaded once for all places. 132 million hourly means: none different. Room for the results should be taken before the first search; taken afterwards, the engines grew to 1.5 GB instead of 745 MB.

**Not tested here:** a real phone, the page itself, other kinds of day in the region files (only the weekday exists yet), "D-Ticket only".

## The tile step

Eight neighbouring tiles have 54 walks to stations but only 15 different stations. Reading each station's list once for eight tiles made the step 1.7 to 3.8 times as fast (commit 84a88b5). The session for walks and tiles lays the lists of 128 tiles on one common axis; in its comparison of both, taking turns in one program, its form took 31 to 70% less time than this one, with the same values. So this one was taken out of the engine again.

## Tried and dropped

- **A mark "changing here never helps" on every ride.** After 32 random places, 17% of the rides had ever had a useful change, and one more place added about 0.2%. But even perfect marks for exactly the place asked for saved little: village 1.23 to 1.15 s (to), 0.86 to 0.90 s (from); Berlin 2.67 to 1.90 s and 1.69 to 1.47 s. The rides still have to be read. The marks would only pay with a layout that skips whole stretches of a trip, and they would have to be worked out again for the D-Ticket and for every set of countries.
- **Leaving out rides late on the next day.** Not built: 1% of the stations still need rides after 39 to 44 h, so it would take a second search for them, for at most about a third of the next day's rides.

- **Station lists in ready form for the tile step** (rising, arrivals worked out, beaten pairs left out). Tried with the tile step of `claude/research-walks-tiles`, Germany, WebAssembly, middle of 5: village 0.46 to 0.40 s (to), 0.44 to 0.40 s (from); Berlin 1.05 to 0.69 s and 0.97 to 0.84 s, with overlapping spreads; values the same. Writing the lists costs 0.05 to 0.15 s, which eats up much of it, and they hold only 1 to 10% fewer pairs.

- **Several places at once over the packed timetables** of `claude/storage-format`: not tried. That session compared its format inside the regions and found it 27 to 33% slower to search there, so the regions keep the sorted table that `places.h` reads.

## What the literature says

Two readers went through the papers' relevant sections, not every page. "Abstract" marks what was only seen as an abstract. "One to one" means a single trip request.

**The present method and its relatives**
- [Connection Scan](https://arxiv.org/abs/1703.05997) (2017): our method. All stations to one place over the day, Germany with 46.2 million rides: 1.68 s natively. Its speed-up by partition (47 ms) is one to one; with every station as a goal nothing can be left out. Its "limited walking" needs footpaths that are complete in themselves, ours are not; the engine's own comparison (last boarding at the same station) is safe.
- [RAPTOR](https://www.microsoft.com/en-us/research/wp-content/uploads/2012/01/raptor_alenex.pdf) (2012) and [HypRAPTOR](https://drops.dagstuhl.de/entities/document/10.4230/OASIcs.ATMOS.2017.8) (2017): the Connection Scan paper gives 6.27 s for the range form, one to all, Germany. Slower. No test.
- [Trip-based routing](https://arxiv.org/abs/1504.07149) (2015): removes almost 90% of all changes in advance (Germany: 1,826 to 186 million, 1,141 MB). Too large to download; the idea behind the mark tried above. [With search trees](https://arxiv.org/abs/1607.01299) (2016): 2.14 s per station for one to all, 23 GB.
- [Parallel best connections](https://publikationen.bibliothek.kit.edu/1000012903/975304) (2009): one to all over the day, split over processor cores, 3.6 to 4.7 times as fast on 8 cores. A matter for threads.

**Large tables prepared in advance: no test, too large and one to one**
- [Transfer patterns](http://ad-publications.informatik.uni-freiburg.de/ALENEX_scalable_tp_BHS_2016.pdf) (2016): Germany 1,160 MB.
- [Public transit labels](https://arxiv.org/abs/1505.01446) (2015): Sweden 700 MB. The authors themselves name scans as faster for one to all.
- [Contracting stations](https://arxiv.org/abs/0908.1528) (2009): no footpaths.
- [ULTRA](https://arxiv.org/abs/1906.04832) (2019) and [its one-to-many form](https://publikationen.bibliothek.kit.edu/1000138880/129361674) (2020): unlimited walking, one departure at a time, 8 to 9.5 hours of preparation.
- [FLASH-TB](https://arxiv.org/abs/2312.13146) (2023): one to one, 0.28 to 35 GB, 28 hours and more on 128 threads. [T-REX](https://arxiv.org/abs/2605.18778) (2026): one to one, Europe in 8.7 ms, 8.5 GB.

**New and close to our question**
- [Profiles in linear time](https://arxiv.org/abs/2211.12136) (2023): one value per station with the rides in two orders. Theory, no measurements. The engine already settles nearly every question with a station's newest pair, so little gain is expected for one place. Not tested.
- [Adding rides to a finished one-to-all result](https://arxiv.org/abs/2611.06387) (November 2026): only what improves is passed on. Theory, without footpaths or change times. It needs one kept value per ride (about 128 MB per place for 32 million rides). Fits "a country is switched on", which goes away when all are always on.
- [Removing beaten rides](https://arxiv.org/abs/2603.11729) (2026): warns that leaving out a ride because another between the same stops is no worse gives wrong results as soon as changing takes time.
- **Several places in one search with SIMD:** no publication found for timetables. The Connection Scan paper uses SIMD for the number of changes, 8 values at once: 1.9 times as fast, which is about what several places give here.

**Added by a second reader** (branch `claude/research-reader`, `research/reader.md`; not read again here)
- [Many starting points in one pass on street networks](https://doi.org/10.5445/IR/1000196146) and [MITra](https://doi.org/10.14778/3603581.3603594) (2023): pays when the starting points lie close together.
- [Repeating patterns instead of single rides](https://doi.org/10.1145/2666310.2666405) (2014): exact; faster than Connection Scan for a week, 1.8 times slower for one day.
- [Unlimited walking compared](https://arxiv.org/abs/2604.16149) (2026): Connection Scan is the fastest when only the travel time counts, one to one.
- [Early pruning](https://arxiv.org/abs/2603.12592) (2026): no gain for Connection Scan, and it needs a goal.

**Second search, 23 December 2026** (OpenAlex: by meaning in Chinese, Japanese and English, by keyword in Chinese, and the newest 25 of the 33 works since 2025 that cite the Connection Scan paper. The search in German failed twice at the server. Three papers were then read by a helper, the others only as abstracts.)
- [Earliest and fastest paths](https://doi.org/10.1109/access.2026.3667711) (2026): the only new work on one place to everywhere; it claims up to 58 and 69 times. The published version could not be opened. The first version from 2024 was read: against a plain scan its large networks are 1.7 to 4.5 times as fast, the big factors come from small ones. It knows no change times and no footpaths, and gives only the shortest duration, not every departure. It saves by skipping rides, but pays about 160 to 250 ns for each ride it touches. Our scan inside a region takes roughly 30 ns per ride, and 17% of the rides in Germany are ever useful, so even the best case would be about even. Not built. **Open:** what the published version adds.
- [Many starting points at once, made automatically](https://doi.org/10.1145/3810900.3810904) (2026): for general graphs. Confirms that taking the smaller arrival needs no note of which place is active, as long as "not reached" is a very large number. `places.h` already works that way.
- [T-REX](https://doi.org/10.4230/lipics.esa.2026.9) (2026): one place to one place only; its savings need a destination.
- The searches in Chinese and Japanese brought up the known papers and nothing new for this question.

**Other points**
- **Means over a time window:** [r5r](https://findingspress.org/article/21262-r5r-rapid-realistic-routing-on-multimodal-transport-networks-with-r-5-in-r) (2021) and [Owen and Murphy](https://jtlu.org/index.php/jtlu/article/view/1379/1460) (2019) sample departure minutes; regular steps of 5 to 15 minutes give systematic errors. The engine's mean over every second is already better than that.
- Abstract only: the first partition paper for Connection Scan (2014), work on many starting points at once in time-dependent networks (2023).

## The comparison for networks too large for one browser engine

`prototype/always-on/compare_large.mjs` does what `multi.mjs` does there (same arguments and figures), but today's search runs natively (`reference.c`) with a copy of `engine.c` that `wide_engine.py` writes: four words per ride instead of three, room for 268 million stations instead of 1 million. `prepare-large.patch` puts it into `prepare.sh`.

Tested on the 17 countries, 200,281 tiles, 3 places, both directions:
- The wider copy against `engine.c`, both native: 221 million values, none different; also with all stations numbered from 20 million and all trips from 9.5 million.
- Weekday with the right rides in the shared table: no difference, as with `multi.mjs`.
- Shared table from too few samples: the same shares as `multi.mjs`, up to 0.2997% other colours, exit code 1. A single value of today's search made one minute slower: found, exit code 1.
- Friday, all connections and D-Ticket, with an empty shared table on purpose: the same shares as `multi.mjs`.

Not tested: a network that is really larger, and Friday to Sunday or the D-Ticket with the right rides in the shared table.

**Found on the way, in today's engine:** a pair is dropped when another leaves later and arrives earlier *after the change time has been taken off*. For the first boarding, which needs none, that can lose a real connection: a train at 14:20:00 (3:30 taken off, arrival 18:59:35) went missing because of another vehicle at 14:19:00 (2:00 taken off, arrival 18:45:35), so whoever comes at 14:20 gets 19:59:35. It made one tile's hourly mean one minute too long. Counted in `trials/first-boarding`: 1 in 60,000 hourly values differs, 1 in 3 million changes its colour step.

## Running it

```
node --max-old-space-size=9000 trials/search/export_inputs.mjs docs <folder> [all]
clang --target=wasm32 -O3 -nostdlib -ffreestanding -fno-builtin -msimd128 -mbulk-memory -Wl,--no-entry -Wl,--strip-all -o engine_batch.wasm trials/search/engine_batch.c
node --max-old-space-size=8000 trials/search/bench_region.mjs <folder> 5 47.6,10.8,48.7,12.9 list0:spread engine_batch.wasm
node trials/search/bench_places.mjs <folder> weekday 4 12 3:engine/engine.wasm 2:engine_batch.wasm
node prototype/always-on/places_check.mjs <folder with regions.json> <engine for the regions, with places.h> 16 3
```
`-DCOLUMNS=4` or `16` changes the number of places. `bench.c` (one place, search and tiles), `bench_batch.c`, `check_batch.c` and `count.c` are native: `clang -O3 -msse4.1 -Wno-psabi -o <program> trials/search/bench.c -lm`. `bench_wasm.mjs` compares builds of the engine for one place.
