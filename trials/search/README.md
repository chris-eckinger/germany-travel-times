# Faster search: research and trials (23 December 2026)

What was read, what was tried against the present engine on the published data, and what came out. Working notes; `SPEC.md` ranks above them.

**In short**
- For Germany's 1.62 million tiles, the step from stations to tiles took longer than the search. It now works on eight tiles at once: 1.7 to 3.8 times as fast in WebAssembly, every value the same. This is in `engine/engine.c`.
- Several places in one search: 8 places take 30 to 47% of the time they take one by one, 4 places 53 to 63%. Tile values the same. Prototype in `batch.h`, not in the engine yet.
- No published method was found that beats the present kind of search for one place to all stations over a whole day.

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

## The tile step, eight tiles at a time (in the engine)

Eight neighbouring tiles have 54 walks to stations, but only 15 different stations. Before, each tile read its stations' lists by itself. Now each list is read once for the eight, in one merged order, and the tiles are worked out side by side (`group_means` in `engine/engine.c`). A group with more than 256 stations, or the last few tiles, go the old way. The function's arguments are unchanged.

WebAssembly under Node, tile step in seconds, middle of 3 (least to most):

| | Before | Eight at a time |
|---|---|---|
| Village, to | 3.84 (3.00–4.49) | 2.31 (2.12–2.44) |
| Village, from | 3.89 (2.79–4.06) | 1.02 (0.89–1.25) |
| Berlin, to | 4.33 (4.27–4.63) | 2.46 (2.32–2.80) |
| Berlin, from | 3.88 (3.26–6.21) | 1.56 (1.42–1.71) |

"To" became another 6% faster afterwards (2.12 to 2.00, own comparison). The search shows no difference beyond the noise with the SIMD build (9 rounds, two places).

**Checked:** 853 million values, eight at a time against tile by tile: all four kinds of day in Germany, a weekday with all countries, tiles in order and in random order, with and without the direct walk; none different (`check_groups.c`). `checks/every_second_mean.mjs`, a recount second by second, agrees on 103,104 values (one place, weekday, both ticket modes); it and `checks/engine_host.mjs` still read the lists in the layout from before the change times and were corrected. `small_cases`, `starter_regression`, `three_tables`, `symmetry`, `independent` and `native_matches_wasm` pass.

**Not tested:** a real phone, the page itself, a browser without WebAssembly SIMD (the ready-made lists already need it).

## Several places in one search (prototype)

Every ride and station is visited once for 4 or 8 places, whose arrivals lie side by side (`batch.h`). Native, places in different German cities, or also in Praha and Amsterdam in the second half of the table. "Taking apart" turns the common result into one ordinary result per place.

| | One by one | Together | Taking apart | Memory of the lists |
|---|---|---|---|---|
| Germany, 4 places, to | 12.8 s | 6.9 s | 0.5 s | 453 MB |
| Germany, 4 places, from | 6.5 s | 4.1 s | 0.4 s | 265 MB |
| Germany, 8 places, to | 26.5 s | 9.9 s | 1.4 s | 908 MB |
| Germany, 8 places, from | 14.9 s | 7.0 s | 1.0 s | 531 MB |
| All countries, 4 places, to | 23.9 s | 12.7 s | 1.2 s | 620 MB |
| All countries, 4 places, from | 15.6 s | 8.2 s | 0.7 s | 375 MB |
| All countries, 8 places, to | 40.0 s | 17.1 s | 1.9 s | 1,220 MB |
| All countries, 8 places, from | 35.4 s | 10.4 s | 1.8 s | 742 MB |

One or two rounds only, so these are rough. **Values:** none of 311 million tile values differs for 4 places (weekday) and none of 1.24 billion for 8 places (Friday and Saturday), both directions, Germany (`check_batch.c`). About 2% of the stations keep a redundant pair more or fewer (same arrival), which changes no value. **Not tested yet:** values with other countries or the D-Ticket, WebAssembly, and whether it beats several engines side by side on a real device.

## Tried and dropped

- **A mark "changing here never helps" on every ride.** After 32 random places, 17% of the rides had ever had a useful change, and one more place added about 0.2%. But even perfect marks for exactly the place asked for saved little: village 1.23 to 1.15 s (to), 0.86 to 0.90 s (from); Berlin 2.67 to 1.90 s and 1.69 to 1.47 s. The rides still have to be read. The marks would only pay with a layout that skips whole stretches of a trip, and they would have to be worked out again for the D-Ticket and for every set of countries.
- **Leaving out rides late on the next day.** Not built: 1% of the stations still need rides after 39 to 44 h, so it would take a second search for them, for at most about a third of the next day's rides.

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
- **Several places in one search with SIMD:** no publication found. The Connection Scan paper uses SIMD for the number of changes only.
- **Means over a time window:** [r5r](https://findingspress.org/article/21262-r5r-rapid-realistic-routing-on-multimodal-transport-networks-with-r-5-in-r) (2021) and [Owen and Murphy](https://jtlu.org/index.php/jtlu/article/view/1379/1460) (2019) sample departure minutes; regular steps of 5 to 15 minutes give systematic errors. The engine's mean over every second is already better than that.
- Abstract only: the first partition paper for Connection Scan (2014), work on many starting points at once in time-dependent networks (2023).

## Running it

```
node --max-old-space-size=9000 trials/search/export_inputs.mjs docs <folder> [all]
clang -O3 -msse4.1 -Wno-psabi -o <program> trials/search/bench.c -lm            # bench <folder> 0 3 178395,774957
node trials/search/bench_wasm.mjs <folder> weekday 3 178395 <old engine.wasm> <new engine.wasm>
```
`check_groups.c`, `bench_batch.c` and `check_batch.c` (with `-DCOLUMNS=4` or `8`) are compiled the same way; `count.c` counts without timing.
