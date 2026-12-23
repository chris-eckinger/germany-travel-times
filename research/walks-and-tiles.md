# From stations to tiles, faster: what was read, tried and measured

23 December 2026. The search gives, for every station, all connections of the day. The step after it works out, for every tile and every hour, the exact mean over all 3,600 leaving seconds of the best of its stations plus the walk (`evaluate_tiles`, `TECHNICAL-NOTES.md` 3.6 and 3.7). It took longer than the search itself.

## Result

A new form of this step gives **the same values to the last bit, about 3 to 4 times as fast in the page**, and keeps the walks in a third of the memory. It is built in (`engine/walks.c`, `web/worker.js`) on this branch and not published.

Seconds of the tile step in the real page (Chromium, 4 processor cores, laptop size, Germany, 1,619,098 tiles; middle of 3 runs, lowest and highest in brackets):

| View | Before | Now |
|---|---|---|
| from Oberursel, weekday | 4.14 (3.44-4.47) | 1.18 (1.17-1.39) |
| to Oberursel, weekday | 4.97 (4.32-5.07) | 1.24 (1.07-1.39) |
| to Trier, Saturday, D-Ticket only | 2.83 (2.26-2.88) | 1.06 (0.80-1.08) |

All 15 other countries on (4,489,899 tiles, from Aachen, weekday): 6.4 before, 2.3 now, from one run each while another check ran beside it, so only a rough figure. The search takes 1 to 3.5 s in both cases and is not changed.

The step alone, native program, middle of 5 runs:

| Country, place | Direction | Before (s) | Now (s) | Times as fast |
|---|---|---|---|---|
| Germany, Berlin | from | 2.186 (1.907-2.275) | 0.483 (0.414-0.624) | 4.5 |
| Germany, Berlin | to | 3.338 (2.942-3.419) | 0.600 (0.543-0.648) | 5.6 |
| Sweden, Stockholm | from | 0.819 (0.811-0.826) | 0.221 (0.215-0.235) | 3.7 |
| Sweden, Stockholm | to | 0.968 (0.962-0.982) | 0.237 (0.232-0.237) | 4.1 |
| Netherlands, Utrecht | from | 0.664 (0.510-0.697) | 0.189 (0.163-0.219) | 3.5 |
| Netherlands, Utrecht | to | 0.697 (0.586-0.790) | 0.201 (0.166-0.227) | 3.5 |

In WebAssembly under Node the factors are 4 to 5.5. The speed of the machine drifts by up to 40% between runs, so read the factors, not the seconds.

**Where it is not faster:** when only every 49th tile is asked for (the page's first rough picture), the new form is 5 to 20% slower: 0.074 instead of 0.062 s for Germany from Berlin. For every 7th tile it is 1.4 to 2.2 times as fast.

**Against the other new form.** The session on the search made `evaluate_tiles` itself faster, with eight tiles at a time (its commit 84a88b5). Both in one WebAssembly program, taking turns, 3 rounds, the whole step in ms:

| Place, direction | Eight at a time | Blocks of 128 | Times as fast |
|---|---|---|---|
| Berlin, from / to | 1,337 / 1,806 | 702 / 554 | 1.9 / 3.3 |
| Eifel, from / to | 1,049 / 1,597 | 562 / 615 | 1.9 / 2.6 |
| Stockholm, from / to | 591 / 802 | 401 / 335 | 1.5 / 2.4 |
| Utrecht, from / to | 388 / 413 | 171 / 205 | 2.3 / 2.0 |

All values agree, so three separately written forms confirm each other. (Compiled natively with gcc the eight-at-a-time form is slower than the old one; it was built for WebAssembly, so that says nothing against it.)

**Thin tile lists.** With only one tile per hexagon of resolution 7, neighbours share fewer stations: 1.4 (from) and 2.1 (to) times as fast in Germany, 2.5 and 3.4 in Sweden; 33 and 22 bytes per tile (native, against the old form).

**Without a timetable.** The step needs only the search's results per station (`trials/tile-step/profiles_only.c`: 0 different values in both directions). `station_count` has to be set before `add_walks`.

**What is left.** Reading and preparing the stations' connections takes about 19% (from) and 34% (to) of the step in Germany. The search session tried handing them over ready sorted (Germany, WebAssembly, middle of 5): village 0.46 to 0.40 s (to) and 0.44 to 0.40 s (from), Berlin 1.05 to 0.69 s and 0.97 to 0.84 s with overlapping spreads. Writing the lists costs 0.05 to 0.15 s, so little is left and it was dropped.

## How it works

1. **Neighbours together.** Up to 128 tiles that follow each other in the tile list share a block. A block names its stations once: half a station per tile in Germany instead of nearly seven.
2. **One axis for the whole block.** Through one station the arrival is a staircase over the leaving second. All steps of all the block's stations are laid on one common axis. A station is then a plain row of numbers, and a tile is the smallest of (row + walk), four numbers per instruction. Before, every tile merged its staircases by itself, with unpredictable jumps in the program.
3. **Towards the place the axes are swapped:** the axis holds the arrivals, a row says how late one may be at the station for each of them, and the tile takes the largest of (row - walk).
4. **The 24 hourly sums** come from one pass along the axis. No rounding is involved anywhere, therefore the values are identical.
5. **Walks:** station number within the block (1 byte), seconds (2 bytes), number of walks per tile (1 byte): 21 to 25 bytes per tile instead of about 44 (Germany: 6.7 walks of 6 bytes and 4 bytes for where they start) and without the copy of the lists the page made for every step. Walks of 18.2 hours or more, which only the D-Ticket lists abroad contain, are held exactly through a second entry for the station.

Fewer than 4 tiles asked for in a block are done the old way, one by one.

## Checked

- Real page before and after, fingerprints of all tiles and shown values: four views (both directions, four kinds of day, D-Ticket, two places) at laptop and phone size; with Luxembourg, the Netherlands, Denmark and Belgium on and D-Ticket only, both directions; with the Netherlands alone; with all 15 countries. All the same.
- `checks/site/small_tiles_check.js` (small tiles arriving while the page runs, other direction, third place, weights): 15 of 15 passed.
- Native, Germany, Sweden, the Netherlands, both directions, for all tiles, a stretch, every 7th and every 49th tile: 0 different values. Earlier the same for 14 further random places and Saturday and Sunday (112 comparisons).
- `checks/walks_small_cases.c`: made-up extreme cases (tiles without stations, one station many times, trips after midnight, walks up to 27 hours, thousands of connections): 1,500 cases, 25 million values equal; 250 cases also with the compiler's checks for memory errors and undefined behaviour.
- Counted out second by second from the search's connections, sharing no code with either step: every 499th tile in Germany, 199th in Sweden, 97th in the Netherlands, both directions: 589,488 values, 0 different (`RECOUNT_EVERY` in `trials/tile-step/in_wasm.mjs`).
- A browser without WebAssembly SIMD (made up: the test program is refused) says in a plain sentence that it is too old, instead of waiting (`checks/site/old_browser_check.js`).
- `small_cases`, `starter_regression`, `three_tables`, `refine_tiles`: passed.

**Two mistakes found on the way.** The comparison program packed the walks after the search, which discards the search's result: for one direction both ways then saw only the walk and agreed about nothing. It now searches again and prints the share of values that contain timetables. And the first version refused walks above 18.2 hours, which would have stopped the page for D-Ticket only with a neighbouring country on; the check over all files found it.

**Not tested:** a real phone; Safari and Firefox (the engine now needs WebAssembly SIMD, which the reader of the ready-made lists needed already; a browser without it could so far still calculate and now only gets the sentence); graphics processor; helpers on a phone; `engine_speed` and `symmetry` (their data is not here).

## Ready-made lists stay valid

They are made by the old step in `engine.c`, which is untouched; the values are the same. The page's engine is built from `engine/page_engine.c` (`engine.c` plus `walks.c`), so the fingerprint that ties the lists to `engine.c` does not change.

## Tried and dropped

| Idea | What the measurement says |
|---|---|
| Leave out stations that can never win (walk to another station plus footpath is shorter) | 15 of 10.83 million walks in Germany, 1 in the Netherlands, 1,286 in Sweden. Nothing to gain. With 15 s tolerance 8.5% (Germany) and 5.2% (Sweden) fewer walks, but 1.1% and 0.6% of values differ, some by many hours |
| Decide groups of tiles by bounds, skip those inside one colour step | At best 9 to 29% of the tile-hours in groups of 7 and 0 to 12% in groups of 49 could be settled, and real bounds settle fewer. Settled for all 24 hours: 0% in Germany, 5 to 6% in Sweden. As the 24 hours come from one pass, that saves almost nothing. Colour steps assumed: 5 minutes below 2 hours, 15 above |
| Blocks of 32 or 64 instead of 128 | Germany from Berlin: 3.6, 4.4 and 4.8 times as fast. Sweden to Kiruna, thinly served: no clear difference between 64 and 128. 128 needs the least memory |
| Predict a tile's walk from its neighbour's | Neighbours' walks to the same station differ by 299 s (Germany) and 538 s (Sweden) in the middle: not similar enough |
| Four, six or eight walks at once instead of two in the innermost loop (tried by the reader session, after [BRIK](https://arxiv.org/abs/2612.13422)) | Berlin, in WebAssembly: all forms 519 to 530 ms (from) and 584 to 598 ms (to). No gain |
| Number and seconds of a walk packed into one word (worked out by the reader session, after [PackSELL](https://arxiv.org/abs/2604.13433)) | 19.3 to 19.7 instead of 23.2 bytes per tile by its count, about 6 MB for Germany, for more work at every reading. Not built |
| Several helpers that share the blocks (built and measured by the browser session: a trial page in Chromium, Germany, 6 searches, middle of 5 runs, packing and hand-over counted) | 398 to 577 ms without helpers, 257 to 434 with two, which is the best; more are slower again. Two helpers take 152 MB. 0 values differ. Not worth about 0.14 s. Not measured on phones |

Not tried: numbers of 16 bits instead of 32 (eight at a time); prefix sums for tiles with one station; tile numbers and centres worked out from the hexagon tree instead of stored (16 bytes per tile, probably under 5; an estimate).

## Memory: the lists are the smaller part

Worked out from the page's arrays, not measured: a tile costs about 69 bytes in the page, about 52 in every worker, and **48 in every result kept (up to 12, on phones 4)**, plus about 96 for the sums. The packed walks save some 20 to 45 bytes per tile and worker. To hold every country, fewer or smaller results matter more than smaller lists.

## What was read

"Read" means the paper or the relevant chapters; otherwise it says so. Languages in brackets where not English.

**Useful**
- [PHAST](https://www.microsoft.com/en-us/research/wp-content/uploads/2010/09/phastTR.pdf): one sweep for all targets, many sources side by side in SIMD; order in memory counts more than arithmetic. The model for the blocks.
- [Zippo, thesis, chapter 14](https://flore.unifi.it/bitstream/2158/1320671/1/Raffaele%20Zippo%27s%20PhD%20Thesis.pdf): envelopes of staircases, and swapping the axes. The model for the direction to the place.
- [ULTRA-PHAST](https://doi.org/10.4230/OASIcs.ATMOS.2020.1): also a separate last walk to all points, in one sweep in a fixed order; about a seventh of the plain way's time for the whole query in Germany (figures from another session's reading).
- [Kujala et al. 2017](https://doi.org/10.1016/j.compenvurbsys.2017.08.012): travel times as exact profiles over the day instead of samples.
- [Hub Labels, technical report](https://microsoft.com/en-us/research/wp-content/uploads/2010/12/HL-TR.pdf): small numbers of 8 bits inside a group make lists smaller and faster at once. The model for the walks.
- [Conveyal R5](https://github.com/conveyal/r5) (MIT licence, code read, nothing taken over): also goes from stops to points in a step of its own, but with sampled minutes.
- [A thesis from Karlsruhe, 2026](https://doi.org/10.5445/IR/1000196146) (read by another session, sections 4.9.1 and 7.6): bundles of 32 to 64 neighbouring road searches are best. Here 128 did as well or better.

**Against, or not fitting**
- [Geisberger and Sanders 2010](https://drops.dagstuhl.de/entities/document/10.4230/OASIcs.ATMOS.2010.74): bounds do not pay for short functions. Our count agrees.
- [CATCHUp](https://arxiv.org/pdf/1910.12726), [Baum et al., isochrones](https://arxiv.org/abs/1512.09090): for roads, not for this step.
- [QUAD](https://doi.org/10.1145/3318464.3380561), [tKDC](https://doi.org/10.1145/3035918.3064035) (abstract only): whole groups of pixels decided by bounds; see "dropped".
- [PALMA](https://arxiv.org/pdf/2601.17028) and an [Aizu report](https://u-aizu.ac.jp/files/page/research/techreport/2010-002.pdf): smallest-of-sums kernels in SIMD gain less when the data does not fit the near memory.
- Theory of min-plus products: [Chi, Duan, Xie, Zhang](https://arxiv.org/pdf/2204.04500), an [implementation that is slower in practice](https://arxiv.org/pdf/2603.25449), [Blauth](https://arxiv.org/pdf/2205.00889). For sizes far beyond ours.
- Packed lists: [Clustered Elias-Fano](https://pages.di.unipi.it/pibiri/papers/TOIS17.pdf), [Log(Graph)](https://arxiv.org/pdf/2010.15879), [Stream VByte](https://arxiv.org/pdf/1709.08990), [SIMD-BP128](https://arxiv.org/pdf/1209.2137), [Hub Label Compression](https://www.microsoft.com/en-us/research/wp-content/uploads/2013/01/paper21.pdf): smaller, but to be unpacked before every use.
- Hexagon numbering: [h3o-zip](https://docs.rs/crate/h3o-zip/latest) (BSD-3), [H3 child positions](https://h3geo.org/docs/api/hierarchy/), [Gosper curve](https://html.rhhz.net/CHXB/html/2019-2-226.htm) (Chinese), [three-axis codes](https://www.dqxxkx.cn/CN/abstract/article/1560-8999/53259) (Chinese, abstract only).
- Accuracy of sampled departure times: [Stępniak et al.](https://doi.org/10.1016/j.jtrangeo.2019.01.007), [sampling errors](https://doi.org/10.5198/jtlu.2019.1379), [r5r](https://doi.org/10.32866/001c.21262). They sample because the exact mean is thought expensive; here it no longer is.

No publication was found that evaluates a whole block of targets on one common axis of steps; the reader session looked separately and found none either. The nearest is [masspcf](https://arxiv.org/abs/2404.07183), which joins step functions in pairs. That says little about whether one exists.

## What was searched

Web search, OpenAlex, arXiv and GitHub, also CiNii (Japanese) and HAL (French), up to December 2026.
- English: lower envelope, min-plus convolution, profile search, SIMD batched shortest paths, isochrones, accessibility at scale, bounds, compact adjacency lists.
- German: untere Hülle, Profilsuche. French: enveloppe inférieure, algèbre min-plus. Japanese: 到達圏, 下側エンベロープ. Italian: a thesis.
- Chinese: 下包络, 最小加卷积, 分段线性函数, 向量化归并, 等时圈, 公交可达性, 六边形离散格网, and whole questions about grid accessibility over a day with parallel calculation.

**Gaps.** CNKI and Baidu Xueshu refused automated access and were left alone; Wanfang was partly unreachable, partly not searched; DBLP and Semantic Scholar did not answer. Coverage in Chinese and Japanese is thin. The closest Chinese find, a [Wuhan paper of 2017](https://c-s-a.org.cn/csa/ch/reader/view_abstract.aspx?file_no=20170328&flag=1) on accessibility from timetables, could not be opened; only a search summary was seen.
