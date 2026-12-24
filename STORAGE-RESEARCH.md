# Storing timetables: research and measurements

What was read, what was tried on our own data, and what came of it. The format itself is described in `engine/PATTERN-FILE.md`. All sizes and times come from runs on this project's files (December 2026); figures from papers are marked as such. For the papers on compression, the passages around the figures were read, not every page; where only the abstract was available, it says so.

## Result

| | Until now | Pattern files |
|---|---|---|
| Download, Germany, all four kinds of day | 16.9 MB | 3.28 MB |
| Download, all 15 countries with links and groups | about 34 MB | 7.30 MB |
| Changing the kind of day or the ticket setting | loads another file | nothing to load |

Memory and speed are in the section "In memory".

## Where it stands (23 December 2026)

**The pattern files are not in use.** Today's page keeps its files, because its search is to be replaced by the search region by region. In that search the pattern format is smaller (9.4 instead of 12.1 MB for 14 countries), but searching it is 27 to 33% slower inside a region, and unpacking it into that search's own table takes longer: `trials/regions/README.md`. Speed counts more than size here, so it was not taken.

What came out of the work beside it:

- **Packed tile files** (`engine/TILE-FILE.md`): 76.5 instead of 175.7 MB for all countries, the same tiles. Built and tested, then set aside: the joined page replaces today's page before it would pay.
- `trials/tile-regions`: the tile files of the always-on prototype unpacked 2.7 times as fast.
- Each footpath stored once instead of in both directions: 0.9 MB less for the region files.

- **Kept searches** (`web/keptsearches.js`, in `web/regionmap.js`): coming back to a place needs no new search. See the section at the end.

`research/EXCHANGE.md` says what was passed between this work and the others.

## What the data looks like

- Germany's weekday has 830,000 trips with 15.9 million rides. 98.5% of its trips also run on Friday.
- Over the four kinds of day there are 2.53 million trips, 1.26 million of them different. They follow only 270,000 patterns (same stations, ride and dwell times, rules and kind of vehicle) with 4.7 million rides.
- A few thousand combinations of ride time, dwell and rules cover nearly every ride.

So the gain lies in finding what repeats, not in packing numbers more tightly.

## Ideas that were taken

| Idea | Source | What we use |
|---|---|---|
| Trips described by a pattern and start times | [Bast and Storandt 2014, frequency-based search](https://ad-publications.informatik.uni-freiburg.de/GIS_frequency_BS_2014.pdf) (read). They report 2.1 times fewer items for a day and 7 times for a week | Patterns and trips. We keep every start and do not require a regular interval |
| Read rides in order of time, no queue | [Connection Scan, Dibbelt and others](https://arxiv.org/abs/1703.05997) (read) | The search stays this one. Rides within two change times of each other can be read in any order, as long as the rides of one trip stay in order, so no sorted list is needed. This is a known principle of shortest paths, applied here to change times: a point may be finished early if no later step can still improve it (IN criterion, Crauser and others 1998; "caliber lemma", Goldberg; both as described by [Kainer and Träff](https://arxiv.org/abs/1903.12085), read in part by the reader session). Nothing was found that applies it to timetables |
| Describe a sequence by reference to a similar one | [Wandelt, Sun and Zhu 2016, column-wise compression of schedules](https://doi.org/10.1109/TITS.2016.2542131) (**abstract only**). The closest earlier work we found | "Goes on like that earlier ride", with the differences |
| Separate streams, light coding first, general compression after | [BtrBlocks](https://www.cs.cit.tum.de/fileadmin/w00cfj/dis/papers/btrblocks.pdf), [OpenZL](https://arxiv.org/abs/2510.03203), [Zeng and others 2023](https://www.vldb.org/pvldb/vol17/p148-zeng.pdf) | 17 streams of bytes, each compressed with deflate. (Zeng and others advise against such a second step because it slows reading. Here the download counts, and the browser unpacks all of Germany's streams in a fraction of a second) |
| Predict a column from another one | [Corra](https://arxiv.org/abs/2403.17229), [Virtual](https://arxiv.org/abs/2410.14066) | Ride time expected from the same leg, else from the leg in the other direction |

Nearest published work to searching the compact form directly (found and read by the reader session): [Witt 2021](https://arxiv.org/abs/2109.14143) keeps each trip once with a row of bits for its days and searches that for a whole day, but from one stop to one other and with prepared tables of changes. There the compact form was about 4 times slower than two days laid out flat, 8 times in Madrid. The methods differ too much for a direct comparison. No exact match was found, which does not prove that there is none.

## Ideas that were tried and dropped

| Idea | What the measurement said |
|---|---|
| Our own arithmetic coder (every bit with a learned likelihood) | Smallest: Germany 2.69 MB, all countries 6.07 MB. But unpacking took about a second, all in our own code. With deflate, which the browser does itself, the file is 22% larger and Germany opens in about half a second. Kept in the history of this branch |
| Brotli or Zstandard instead of deflate, on the same streams | Germany (streams before the last improvements): deflate 3.34 MB, Zstandard 3.08 MB, Brotli 2.99 MB. A page cannot rely on the browser for either: Zstandard is not available to scripts by default anywhere, Brotli not in Chrome. 8 to 11% is not worth shipping a decoder now. If browsers add it, only the last step changes |
| Stronger general compression on today's layout | Germany, same data regrouped: deflate 5.46 MB, Zstandard 4.84, Brotli 4.58, xz 4.36. All clearly behind patterns |
| Records of 12 bytes instead of 16 in the search | 5% fewer cache misses, 9% more instructions, not faster |
| Reading stations ahead in batches | 6% slower |
| Other sizes for the pieces of the ride lists, other lengths of a step | No difference beyond the noise |
| Patterns sorted by their middle station | Not faster, download 6% larger |

## In memory

Measured in WebAssembly on one server processor, fastest of three or four runs, weekday, both directions, two or three places. The processor's speed varies by 10 to 15% between runs, so small differences mean nothing.

| | Sorted list of rides (today) | Patterns |
|---|---|---|
| Germany: one search | 1.46 s | 1.58 s |
| All 15 countries: one search | 2.27 s | 2.52 s |
| All 15 countries, D-Ticket only | 1.67 s | 1.58 s |
| Germany: engine memory | 397 MB, one kind of day | 226 MB, all four |
| All 15 countries: engine memory | 800 MB, one kind of day | 390 MB, all four |
| Opening all files, unpacking included | not measured in the same way | Germany 0.5 s, all countries 1.0 to 1.3 s |

So patterns save download and memory, not search time: a search takes about as long as today or a tenth longer. Letting the compiler use SIMD changed nothing beyond the noise (1.54 against 1.58 s).

The results are identical: 15 countries, four kinds of day, with and without "D-Ticket only", 17 places, both directions, 3.59 billion hourly values, none different (`checks/patterns_same.mjs`). Two faults put in on purpose (short windows ignored; replaced trips left in) were caught.

**Not tested:** a real phone or a slowed-down browser, the page itself (it does not use these files yet), and real tiles (every station was taken as a tile instead).

Three things made the search over patterns as fast as it is:

1. **Station numbers along the map.** Neighbours lie together in memory. About a seventh faster than with the numbers of the timetable.
2. **Long windows.** Rides within twice the shortest change part of each other are read in the order of the map, not of time.
3. **Short windows only where needed.** 224 of about 540,000 stations have a change part of 30 seconds instead of 90. At first they made the windows short for everything, and with all countries the search took about 1.5 times as long as today. Now only the lines that touch such stations are read in short windows.

## Ideas that do not fit

| Idea | Why not |
|---|---|
| [SIMD-BP128](https://arxiv.org/abs/1209.2137), [Stream VByte](https://arxiv.org/abs/1709.08990), [FastLanes](https://www.vldb.org/pvldb/vol16/p2132-afroozeh.pdf) | They unpack long columns of numbers very fast. Our search spends its time looking up stations, not unpacking. A pattern ride already takes only 4 bytes. Not measured |
| Learned compression ([LeCo](https://arxiv.org/abs/2306.15374), [NeaTS](https://arxiv.org/abs/2412.16266)) | For smooth series of numbers; ours repeat instead |
| [rANS](https://arxiv.org/abs/1402.3392) | Same position as our own arithmetic coder: needs shipped code |
| Trip-based search ([Witt](https://arxiv.org/abs/1504.07149)), [ULTRA](https://arxiv.org/abs/1906.04832), Transfer Patterns, FLASH-TB | Need tables worked out beforehand, mostly larger than the timetable, or answer one pair of places instead of the whole map |
| RAPTOR for whole-day results | In the Connection Scan paper's own comparison about twice as slow for this kind of question |
| [Compression with a shared dictionary (RFC 9842)](https://www.rfc-editor.org/rfc/rfc9842) | Needs response headers that GitHub Pages does not let us set |

We found no paper on searching a compressed timetable from one place to everywhere for a whole day. The search was limited, so that is not proof that none exists.

## GitHub Pages

- Requests for part of a file work. But when the browser accepts gzip, the server compresses `.bin` files and counts the part in compressed bytes. One file per block is safer and is what we do.
- The server sends no Brotli and no Zstandard. Browsers may keep files for ten minutes without asking.

## Walks and tiles

The tile files are now far larger than the timetables. Measured on one German file of 60,000 tiles (1.59 MB); nothing is built yet:

| Part | Now | Possible |
|---|---|---|
| Coordinates of the tiles | 414 KB | about 0: they are exactly the centre of the tile's H3 cell (checked on every seventh tile of the file), so the page could work them out |
| Number of stations per tile | 85 KB as offsets | 21 KB as counts |
| Stations | 329 KB | 259 KB, by position in the list of stations last used |
| Walking seconds | 633 KB | 491 KB, as difference to an estimate from the straight line, low and high bytes apart |

Together about 0.9 MB instead of 1.6 MB, without losing anything.

## Searches kept in the browser (joined page)

A finished search is kept as the page has it in memory: 458 packed pieces, one per tile region, about 10 MB for a place in Berlin. All pieces are one entry with the lengths in front. On the next visit only this head is read; the pieces go unread to the tile workers, which need just those in view. Reading all 10 MB on the page's own thread instead took 1.5 to 2 seconds while the map was starting, against 0.1 seconds with nothing else going on.

Seconds until every tile in view has its time (region map alone without drawing, part of Germany in view, files from the same machine, Chromium, one run each; the slowing down applies to the page's thread and perhaps not to the workers):

| | New search | Kept |
|---|---|---|
| Laptop, Berlin | 2.2 | 1.1 |
| Laptop, Berlin and Hamburg | 3.9 | 1.9 |
| Phone size, slowed four times, Berlin | 4.1 | 1.2 |
| Phone size, slowed four times, both | 7.6 | 2.0 |

The first line's new search also loaded the files for the first time; with the files already there it was still 2.2. Over a real connection the difference is larger for whoever has not loaded the timetables yet, because a kept place needs none of them. The minutes of all tiles in view were the same in every case. Not tested: Firefox, Safari, a real phone.

**Could the pieces be smaller?** Tried on four real searches (megabytes):

| | As now | Counts, leave and arrival times apart | Also: numbered arrival times, each station written as a difference to one of the 32 before it |
|---|---|---|---|
| From Berlin | 10.50 | 8.26 | 5.64 |
| To Berlin | 11.66 | 9.48 | 6.89 |
| Malmö | 1.10 | 0.96 | 0.64 |
| A village | 6.45 | 5.57 | 3.76 |

Not built: the limit already holds about 57 places on a laptop and 19 on a phone, and nobody would notice the difference. The time for packing this way was not measured. It would matter if searches were ever sent over the network.

## What a first visit to the joined page downloads

Counted at the server for Berlin with part of Germany in view (region map alone; without the map background, libraries other than h3-js and the page's own surface): 17.1 MB, no file sent twice; the second visit sends nothing. 11.6 MB are timetables, 3.8 MB tiles in view, 0.95 MB the list of which tiles there are.

It would have been 19.3 MB: `stations-map.bin` held 546,432 plain numbers, 2.19 MB, and no search can start before it is there. 98% of the numbers are the one before plus 1. Written as steps the file has 31 KB and gives the same numbers; reading it took 66 milliseconds in Node. At 10 Mbit/s that is about 1.7 seconds of download less (calculated, not measured). The reader still takes the older files.

## Long lists kept in the browser

Above 12 places (6 on phones) the page holds only sums: 24 numbers per tile over all places, and per place the few tiles without a connection. These are kept per list (`web/keptlists.js`). With whole weights the sums are whole numbers, so they can be stored exactly as the difference to what the hour before and the tile before let expect. Tried on all of Germany as seen from far away, 14 countries, 47 places (118,007 tiles, 11.3 MB; the four bytes of the numbers apart, then deflate):

| As they are | Bytes apart | Difference to the hour before | To the tile before | To both |
|---|---|---|---|---|
| 6.7 MB | 4.8 | 4.1 | 4.2 | **3.7** |

Weights that are no whole numbers (the page offers steps of a half) are kept as they are, only with the bytes apart: larger, equally exact.

Seconds until the view is complete (19 countries, the 49 sections of the ready-made list on 47 tiles, region map without drawing, files on the same machine, 4 cores, Chromium, one run each; the slowing down applies to the page's thread and perhaps not to the workers):

| | Worked out anew | With what is kept |
|---|---|---|
| Germany, laptop size | 18.0 | 0.4 |
| One place taken out, next visit | 18.8 | 3.1 |
| Another weight for one place, next visit | 18.1 | 3.0 |
| One place taken out, same visit | 14.8 | 1.2 |

The last line needed no storage: the page forgot a place that was taken out of a list of more than 40 at once and then had to work out all others again. It now stays until it is subtracted. The highest memory of the page's process in that run was 1,264 instead of 1,315 MB.

Kinds of day, directions and tickets: all 16 combinations, for all of Germany and for the Berlin area, each against a new calculation in an empty browser, while up to 15 others were kept; read back; 27 switches in a row in one page; switches before the map was complete. All sums and gaps equal, and the sums of the 16 all differ from each other, so a mix-up would have shown. A switch to a day that is kept took at most 0.5 s, mostly about 0.05, instead of 7 to 13.

This check found a fault first: after some orders of switches a third of the places had no connection in one region. A region's tiles were made twice when the walks around a place ended at the wrong moment, and tiles already given back were used again. It came to light through the kept lists (8 of 8 visits in the forced order); the present tile worker, which holds a region's tiles in one place only, gives 0 of 8.

2.8 million sums and all gaps were equal to a new calculation, bit for bit. With weights such as 0.3 the last digits can differ after a place is taken out, because adding and subtracting rounds. Not tested: Firefox, Safari, a real phone.

### On the published state of 23 December (b27e2551: 21 countries, Paris and Lyon)

The same list and view, region map without drawing, Chromium, one run each; phone size with the page's thread slowed four times. "Once more": a visit after the first.

| | Laptop size | Phone size |
|---|---|---|
| Worked out anew, seconds until complete | 42 to 50 | 54 to 67 |
| Once more, seconds | 0.5 to 0.6 | 0.9 to 1.1 |
| One place taken out, next visit, seconds | 4.3 | 6.1 |
| Another weight for one place, next visit, seconds | 4.7 | 6.0 |
| Highest memory of the page's process, anew | 1,759 MB | 1,487 MB |
| The same, once more | 373 MB | 329 MB |

Stored: 5.5 MB for all of Germany from far away, 8.3 MB with the Berlin area. Limits: 40 MB for a list (first 15 on phones, which was too little for 49 places: 17 MB); 600 MB for all kept searches and lists together (200 on phones), and never more than half of what the browser would still give. When a list is too large, what was seen longest ago goes; when the store is full, the search or list used longest ago.

When it is out of date: the marks of the map's files, of the timetables and of the additional sets decide, as for kept searches; the lists have no mark of their own. If an additional set cannot be loaded in a visit, that visit uses and stores nothing, and what was kept stays for the next one.

A list that is left before it is complete keeps its finished part, also when the page is hidden: of all of Germany the first 20 of 96 pieces were there after 31 s, and after 0.5 s when coming back. If the browser is closed at once, that part can be lost.

Reading: a kept list is read in one go and unpacked by writing the bytes straight into the browser's unpacking stream, because in WebKit every single Blob takes about 0.2 s (measured by the browser technology research). In Chromium the times stay the same.

### On the published page (step A, and the patch for step B)

`trials/kept-lists` has the patch, the measurements and what is open. In short, 49 places, later visits: phone size in Chromium 2.6 to 3.8 s instead of 31 to 34; WebKit 4.5 to 5.9 s and always from the storage, instead of 62 to 71 s in three of four visits. The causes were a limit that was too small for phones, and a storage that answers later than the page waited.
