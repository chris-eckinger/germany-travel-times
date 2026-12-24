# Memory on phones: what WebKit says, and what we can measure without an iPhone

State: 24 December 2026. No iPhone was at hand. The figures come from WebKit for Linux 2.52.6 with phone settings, without a graphics card.

## In short

- An iPhone closes a page at 1.5 or 2 GB, depending on the model. Plan for 1.5.
- The new page needs 0.3 GB less at its peak than the page it replaces, with one place and with three.
- **Corrected on 24 December:** the figures marked "wide window" below come from a window 1024 points wide instead of 390 and are too high for a phone. See the next section.
- Its peak is still slightly above 1.5 GB in this measurement. So a closed page cannot be ruled out, before or after the change.

## A mistake in our window, and the figures for a real phone's width

The runs by hand were meant to have the size of a phone. The test browser ignored the size it was given: the page saw a window 1024 points wide, at 3 pixels per point. Found on 24 December by asking the page itself. The area drawn was much larger than a phone's, and with software graphics every pixel costs memory in the page's process.

What stays valid: comparisons between two states or two ways, since both sides had the same window. What does not: the absolute figures. They are marked "wide window" below. The runs by the test driver (the next table) are not affected as far as we know; their figures fit the narrow window.

Same page (79a5f44a), same work, only the window differs. Highest memory of the page's process:

| Phone mode, sharpness 3 | 390 x 844 | 1024 wide |
|---|---|---|
| No place chosen, at the peak (2 runs) | 1.05 and 1.09 GB | 1.31 and 1.31 GB |
| No place chosen, at rest | 0.97 GB | 1.25 and 1.29 GB |
| First visit, Paris, one place, at the peak (2 runs) | 1.50 and 1.62 GB | 1.96 and 2.00 GB |

How much of the drawing an iPhone counts towards the page is still not known.

**Packing in portions and giving back early** (commits 1757ce92 to 462f3643 of the tiles session, joined by us with 00b2973c for a test), first visit, Paris, one place, 390 x 844, four runs each in turn: 1.53, 1.54, 1.56, 1.53 GB without, **1.39, 1.35, 1.40, 1.39 GB** with. All values the same as in Chromium in three runs with three places, "to" and Friday (wide window).

## What the memory consists of at a phone's width (79a5f44a)

390 x 844, sharpness 3, phone mode, no place chosen, at rest, two runs each, found by adding one part after the other. The system library was told to give memory back at once (see below).

| Part | MB |
|---|---|
| Empty page | 226, of these 94 the browser's program files |
| Map library, drawing a plain background | 105 |
| Street map | 280-300 |
| Our own page: tiles of all Europe, workers, code | 290-315 |
| **Together** | **914-941** |

**About 0.25 GB of our figures come from the test bench, not from the page:**
- 123 MB are the browser's program files, unchanged in memory. As far as we know iPhones do not count such files.
- About 120 MB at rest are held back by the Linux system library after use. Told to give them back at once (`MALLOC_TRIM_THRESHOLD_`, `MALLOC_MMAP_THRESHOLD_`), it holds 65 MB instead of 185. At the peak this changes little.
- The graphics software compiles code of its own. A second driver without that (softpipe) needs more in all, but the street map's share is similar there (214 MB), so that is not what makes it large.

**The street map: tried, little gain.** It was the surprise of the table, but no single part of it is large.

| Tried | No place, at rest | Paris, at the peak |
|---|---|---|
| Nothing changed | 908-919 | 1575, 1568, 1591, 1543 |
| One worker of the map library instead of two (`setWorkerCount(1)`; the library uses up to three in Safari) | 852 and 904 | 1555, 1529, 1517 |
| The same, and without the relief shading | 823 and 847 | 1571, 1540, 1510, 1503 |
| Layers for near views switched off in far views | 910 and 912 | not measured |

So one worker brings about 35 MB at the peak, close to the scatter, and the relief nothing more. Not worth a change of the look. Whether one worker makes the street map slower was not measured. The lever for the peak is the packing of the finished search, see above.

## The new page against the page of before

`webkit_memory.py`, three rounds each, first visit. Highest memory of the page's process in MB over all steps: open, Friday, back, other direction, back. Lowest-middle-highest of the rounds.

| | 1 place | 3 places |
|---|---|---|
| Page of before (live on 23 December) | 1892-1899-1901 | 2073-2090-2094 |
| New page, b8eeed8 | 1556-1564-1591 | 1640-1649-1681 |
| New page, a945bf6 | 1559-1578-1594 | 1744-1745-1760 |

An empty page takes 281 of that. With three places, 12 s after the change of direction, the three hold 1311, 1159 and 1283 MB (middle values).
The two pages do not hold the same: the old one has all 1.6 million tiles of Germany and no other country (seen in the page's state), the new one what is in view, with all 19 countries on. With more countries the old page can only need more; that was not measured.
Until everything is finished after a change of direction with three places: 18 s (before), 26 and 28 s (new). The first colours come earlier; they were not timed here.

The state before these (0eefa60) reached 1575 with one place and 2213 with three, one round each. The step from 2.2 to 1.65 GB was made in the tiles' own work: searches are packed one after the other, the search is let go early, the workers keep only a few exact tile lists.

## Going back to a view already calculated (1880fc5)

This state lets go of the hours of the view before. Two rounds: highest memory 1485-1504 with one place, 1695-1764 with three. The gain is within the scatter with three places. But going back from Friday to Mon-Thu with three places took 29-31 s instead of 1.3, longer than a new search needs for the tiles in view.

*Cause:* the kept hours are unpacked again, seven regions for each region and place, 50 to 240 ms, while the calculation takes 5 to 10. The packed bytes went through a `Blob`. In WebKit that is slow while the page is busy; alone it costs 1 ms instead of 0.2. That the way leads over the page's main thread is our guess, not checked in WebKit's source.

*Repair:* write the bytes directly into the `DecompressionStream`. Until everything is there again, three places, WebKit: 25-27 s before, **5.4 and 5.7 s** after. Peak unchanged. In Chromium all values of the 84 blocks held by both states are the same, over five steps (open, Friday, back, other direction, back). Holding 40 or 80 unpacked regions instead of 16 did not help. Our first patch for this broke return visits, where the pieces come from the storage as Blobs, and is gone; the version of the tiles session (7f9a4a53) handles both.

## Coming back on another visit (5d0cacf)

In WebKit a kept search made the visit *slower*: with three places everything was done after 41 to 52 s, and after 28 to 34 s when the kept searches were deleted first. Only the first colours came sooner.

*Cause:* a search is kept as 624 pieces. WebKit takes about 0.2 s to read each single one from the storage, against 0.02 s to unpack it. Reading all in one go did not help by itself, because the page then wrapped every piece in a `Blob` again.

*Repair:* read once and unpack without a `Blob`: `kept-read-at-once.patch` (made for fa0cb389), `kept-read-at-once-tiles.patch` (for 29c310c8, which has the second half already; not run by us).

*Wide window, see above, in the lines with phone mode.*

| Return visit, WebKit, until all is done | Before | With the repair |
|---|---|---|
| Three places | 44-49 s | 13-20 s |
| Three places, phone mode | 58 s | 22-24 s |
| One place, phone mode (one run) | 30 s | 18 s |
| **Highest memory, three places, phone mode** | **1.40 GB** | **1.90-1.96 GB** |
| Highest memory, one place, phone mode (one run) | 1.43 GB | 1.64 GB |

So it costs memory: about as much as the first visit reaches anyway (1.9-2.0 GB with three places, 1.85-1.94 with one). Values are the same as before in Chromium (129 pieces of the map) and in WebKit (122). Chromium itself: 7.4-8.5 s before, 7.0-8.9 after, no difference.

**The first visit is higher here than in the tables above** (1.49-1.59 GB with one place). The reason was found later: the wide window, see above. At a phone's width it is 1.50-1.62 GB, about as in the tables above.

### Can the return be fast without the extra memory? Not in the ways tried

Phone mode, wide window, Paris, Lyon and Berlin, WebKit, highest memory of the page's process on return:

| Way | Until all is done | Highest memory |
|---|---|---|
| As published: each piece read by itself | 58 s | 1.40 GB |
| All read once (`kept-read-at-once.patch`) | 20-24 s | 1.85-1.96 GB |
| 20 bundles of 32 pieces a search, the last 12 held in each worker (3 runs) | 59-66 s | 1.71-2.12 GB |
| All read once, unpacked by our own code in one buffer that is used again (3 runs) | 22-25 s | 1.85-1.96 GB |
| Bundles of 32 in map order, the last 24 held (2 runs) | 31-32 s | 1.79 and 1.94 GB |
| Bundles of 64 in today's order, the last 24 held (2 runs) | 23-26 s | 1.96 and 2.09 GB |

*Why the first bundles were slow:* neighbours on the map lie far apart in the list, so each bundle was read 7 to 9 times, and a read takes about 0.2 s whatever its size. Map order (a curve that fills the plane) cures that: by calculation from the recorded order of requests 57 reads instead of 680. It needs no new stored form, since the bundles can be put together at reading time. But the memory stays high in every fast way, so the simplest one, reading all at once, remains the candidate. *Why the memory stays high* is open: neither the packed pieces (68 MB for three places) nor what unpacking leaves behind explains it.

## The first visit with Paris in view (4fb4a0823a)

One place, phone mode, wide window (see above), highest memory of every 2 s, typical run: 0.9 GB at the start, 1.6 after 10 s, 1.7 when all is done at 18-20 s, **1.92-1.97 for 2 to 4 s right after that**, 1.4 at rest.

| Left out or changed | Highest memory |
|---|---|
| Nothing (12 runs) | 1.91-1.97 GB |
| No packing of the finished search | **1.75 and 1.79** |
| The search is packed but not kept for the next visit | 1.84 and 1.85 |
| No start picture stored; no working ahead | 1.93-1.97 |
| Packing: one region at a time per worker; no `Blob`; one buffer used again | 1.87-1.98, no reliable gain |
| WebKit told that the device has 512 MB instead of 1.5 GB | 1.90 and 1.93, so it is not waste waiting to be cleared |

The peak comes from packing all times at the end. The tiles session found the same on its own and packs in portions, giving back the raw times as it goes; that is the way that gets built. The two search engines are not the cause here: 101 and 66 MB (one run). Of the plateau of 1.6-1.7 GB before the end, the page without any place already takes 1.14-1.18 GB (peak 1.19-1.23), with 789,924 coarse tiles of all Europe loaded.

| Without any place, phone mode, wide window, one run each | At screen sharpness 3 | At sharpness 1 |
|---|---|---|
| Empty page | 0.27 GB | 0.13 GB |
| Map library with a plain background | 0.43 GB | 0.22 GB |
| Our page | 1.21 GB | 0.79 GB |

So about 0.4 GB depended on the number of pixels in that window, on a phone's width less. Here software draws them inside the page's process; how much of that an iPhone counts towards the page is not known. The other 0.8 GB does not depend on the pixels, and most of it is our page's own (tiles, street map, code).

These figures leave out WebKit's network process, which holds what is kept as `Blob`s.

## What the memory consists of with no place chosen (0eefa60)

Middle values 30 s after opening, mostly 2 to 6 runs, scatter about 40 MB either way. Found by leaving parts out, so the shares are approximate.

| Part | MB |
|---|---|
| Empty page: browser, libraries, graphics by software | 336 (281 with a smaller window and the engine told 1.5 GB) |
| Map library | 135 |
| Street map | 135-150 |
| The rest of the page | 130 |
| Two workers without tiles | 12 |
| 694,566 coarse tiles of all Europe | 260, at the peak 380 |
| **Together** | **1017-1059, at the peak 1129-1181** |

| Tried | Effect |
|---|---|
| Workers give up exact tile lists; page loads its copy only when needed | about 100 MB less at rest, 100-130 at the peak; the newer states do both in their own way |
| Fresh engine in each worker when at rest | about 25 MB less at rest, nothing at the peak; not used |
| One worker instead of two; map at sharpness 2 instead of 3; files let go earlier; no painting room | no gain beyond the scatter |

## When does an iPhone close a page?

| Source | What it says |
|---|---|
| [WebKit's source, MemoryFootprintMonitor.cpp](https://github.com/WebKit/WebKit/blob/main/Source/WebKit/UIProcess/MemoryFootprintMonitor.cpp), read 23 December 2026 | On iOS the limit can be 1.5 GB (soft), 2 GB (hard) or that of the whole task, depending on the device. iPads have no limit of their own for pages |
| [WebKit change 75420](https://github.com/WebKit/WebKit/pull/75420), October 2026 | Generally 1536 or 2048 MB |
| [WebKit bug 277848](https://bugs.webkit.org/show_bug.cgi?id=277848), August 2024 | A developer: about 1.5 GB, soft, so more is possible while other apps need little; somewhat lower on models with less memory. The reporter saw 1.5 GB on an iPhone 12 Pro and 3 GB on a 15 Pro |
| [A developer's log](https://github.com/musetric/musetric/issues/1088), autumn 2026 | iPhone 16e (iOS 26.1 and 27.0.1) and 17 Pro: closed at 2048 MB, hard |

"Soft" means: above it the page is closed when the phone needs the memory for something else. No list by model was found; which of the older models have 1.5 GB is open.

## How far can Linux be compared?

- **Same:** the engine for scripts and WebAssembly, so arrays, workers and calculation memory. The script tells it that the device has 1.5 GB, because WebKit cleans up more eagerly then.
- **Different:** here the graphics are done by the processor inside the page's process. As far as we know an iPhone does part of that in another process. So these figures are probably somewhat high; how much is not known.
- **Different:** the way the system counts, the pace of cleaning, and the window (447 instead of 390 points wide, at sharpness 3).
- So the figures are good for comparing two states of the page, and only a rough guide to the real limit.

## Measure a new state

    python3 webkit_memory.py SITE --path trial/ --places 1,3 --rounds 3

The top of the script says what has to be installed. A round that does not finish is reported as broken off and gives no figure. Nothing else may run meanwhile.

## A wrong result found on the way

With more than 12 places a whole region could show "no connection" to every place after zooming out and in. One worker pass emptied the arrays of a block for which another pass was already waiting. Seen in 5 of 6 runs of 0eefa60 with 16 places. The blocks are now dropped without being emptied. In a945bf6 all regions that both states hold have the same values as in the repaired trial (two runs, 16 places, two views).

## Not tested

A real iPhone; long use over many places and views; memory with long lists; other apps open at the same time.
