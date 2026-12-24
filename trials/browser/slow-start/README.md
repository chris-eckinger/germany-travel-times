# When a file fails, or never answers

A visitor on a recent Android phone once saw no map within half a minute. We looked at what the page does when a single file does not come, as happens on mobile networks. What we found fits that report. Whether it was the cause then, we cannot say.

## What the page did until now

| What goes wrong, once | What the visitor saw |
|---|---|
| One of the page's own program files breaks off | "Loading the map…" for good, without a word (26 of 30 files) |
| The description of the street map fails | a note, and no street map for the whole visit |
| The list of its tiles, or its first tiles, fail | no street map for the whole visit, without a word |
| Its first tiles or its letters never answer | the same |

The browser asks for a program file once, and the map library asks for a tile once. Neither tries again, and neither gives up on a line that has gone silent.

## What `loading.patch` changes

- **Program files** (`index.html`): a small loader fetches them first, each up to three times, and starts them from the browser's cache. From the second try on it goes past the cache, in case a broken copy lies there. "Silent" means that nothing at all has arrived for 6, 10, then 15 seconds, so a slow line is not mistaken for a dead one. After the third try comes one sentence with a "Try again" button.
- **A file that arrives broken**: the page loads itself again once, past the cache.
- **Street map** (new file `streets.js`): each of its files is asked for again until it is there or no longer needed, with growing pauses, and at once when the device is connected again. If it keeps failing, the note about the background map appears; it goes away when the map comes.
- The shading of the hills waits for the first tiles.

The loader reads from the files which others they need, so there is no list to keep up to date. A fresh address for the second try would not reach the modules that others name; going past the cache does.

The patch is made for 53ce9620 and also fits 0ec65d18.

## Tried

One file at a time was hurt, the first time it was asked for. "Starts" means that the page is ready for a place.

| | page before | with the patch |
|---|---|---|
| breaks off half way | 4 of 30 start | 34 of 34, after about 1.3 s |
| server error | not tried | 34 of 34, after about 1.3 s |
| never answers | not tried | 34 of 34, after about 7.5 s |
| arrives cut short | not tried | 34 of 34, after about 1 s |
| always fails (5 files) | not tried | sentence and button after 2.8 s |
| street map, each kind of file fails | 3 of 6 kinds: no map within 30 s | map after about 3 s |
| street map, each kind never answers | 4 of 6 kinds: no map within 30 s | map after about 11 s |

In WebKit for Linux 4 to 6 program files were tried per case, all start. The values for Paris are the same as before.

On a slow line (4 times slower processor, 10 Mbit/s, 100 ms, three runs each in turn) the loader costs nothing we could measure: map frame after 1.5 to 1.6 s (before: 1.4 to 1.6), street map after 13.0 to 14.3 s (before: 13.6 to 15.4).

Not tried: Firefox, real phones, the street map's failures in WebKit, a page that fails while `index.html` itself is loading (nothing in the page can help there).

`failing_files.js` and `street_files.js` are the two tests; the first lines say how to run them.

## Joined with the storage and memory steps

`4139cd7c` holds this patch on `ea892c69`, with the repair for a silent storage. Looked at on that state (computer without a graphics card, so nothing here says how fast a phone draws):

| Check | Result |
|---|---|
| Each program file broken off once (Chromium) | 34 of 34 start, about 1.3 s each. Always failing: sentence and button after 2.8 s, 34 of 34 |
| Street map in WebKit, each kind of its files broken off once | the map comes in all 6 cases, after 5 to 8 s. Page before, style broken off: no map within 90 s |
| The same, silent instead of broken | the map comes after 4 to 13 s; with all 20 font files silent after 52 s over HTTP/1.1, where WebKit has only six lines (Chromium 26 s). Page before: no map within 90 s |
| Storage late or silent, in WebKit (`slow_storage_webkit.js`) | 4 of 4 finish; without the repair 2 of 4 |
| Chromium with 0, 1, 10 and 60 MB of storage, and with storage refused (`small_storage.js`) | finished every time, also when loaded again |
| WebKit, phone size: Paris; 14 places; there, back and Friday | same values as Chromium in 2 of 2, 1 of 1 and 2 of 2 visits; one more visit to Paris after the last change. Highest memory 1.67 and 1.70 GB with Friday |
| WebKit, laptop size: 49 places loaded again | from the storage 2 of 2, in 3.5 and 4.3 s |
| `failed_files_check.js`, `updated_site_check.js` | passed |

`14 places`, `49 places` and `Friday` ran before the repair for the silent storage was added. `site_check.js` stops early, with this patch and without it: it asks the page for something only the older page had. Not tested: Firefox, real phones, 49 places at phone size.

## The street map first (`street_map_first.patch`, made on 30e45236)

On a first visit over a slow line, without a place in the address or from before, the page waits with all countries until the first tiles of the street map are there, for 20 seconds at most. A tap or a new place does not wait. Four changes:

- Slow means below 1.5 MB/s, measured on the file of the map library, waiting time included. In our bench a phone at 25 Mbit/s had 1.2 to 1.5 and a laptop at 50 Mbit/s 1.6 to 1.8, so the limit lies close between them.
- While the street map loads, the outlines come in their pieces and not as one file of 1.9 MB.
- Until a new place has its first colours, only the regions of the places are loaded over a slow line. Before, all of Europe stood in the same queue.
- A worker no longer stops for a large file on its way: a place gets its turn meanwhile. Outlines are asked for a few at a time.

Seconds after opening the page, lowest to highest of three visits in turn. Phone size with the processor slowed four times, in Chromium. "Early" is a tap about 3 to 4 seconds after opening, "late" one when the street map stands.

| Line | Street map, before | with | Colours, early, before | with | Colours, late, before | with |
|---|---|---|---|---|---|---|
| 10 Mbit/s | 14.0-17.5 | 9.8-10.7 | 22.6-30.4 | 14.1-14.7 | 24.0-29.9 | 20.1-22.0 |
| 25 Mbit/s | 12.1-13.3 | 7.5-8.7 | 15.6-37.6 | 10.9-13.5 | 19.2-22.2 | 16.9-19.9 |
| 4 Mbit/s | 22.2-23.9 | 16.7-16.9 | 28.7-34.6 | 26.5-26.9 | 32.1-37.2 | 32.6-33.4 |
| Laptop, 50 Mbit/s | 5.4-5.9 | 5.2-5.3 | 6.8-7.6 | 6.8-7.1 | 7.8-8.8 | 7.5-7.9 |

The street map columns are the visits with the late tap. The rows for 10 and 25 Mbit/s, and "before" at 4 Mbit/s, were measured on 0ec65d18 (with the first patch); "with" at 4 Mbit/s and the laptop row on c5d0fa03. The laptop keeps the order it had: with the street map first it had that after 3.2 to 3.8 seconds, but the first colours about 0.4 seconds later.

What it costs: without a tap the grey tiles of the countries come later, at 10 Mbit/s after 10.3 to 10.5 instead of 5.4 to 5.9 seconds, at 4 Mbit/s after about 18 instead of about 10. The shapes of the countries stand from the start.

Values: with the slow way forced, WebKit at phone size gives the same as Chromium on c5d0fa03 without the patch: Paris 2 of 2 visits, Paris with Lyon and Berlin 2 of 2, 14 places 1 of 1. `failed_files_check.js` and `slow_storage_check.js` pass both ways. `stopped_search_check.js` at phone size fails 5 of its steps with and without the patch, because it finds no tiles to compare. Not tested: Firefox, real phones, real mobile networks.

**Repaired and checked on 24 December.** The first version (16cc5808) could leave the map unfinished for good on a return visit with several places: once the regions of the places had their times, nothing asked for the others. The table above is from that version. Do not use it; use the patch as it is here now.

Measured again with the repair on 714e386e, two rounds in turn, nothing else running, both values given:

| Line | Street map, before | with | Colours, early, before | with | Colours, late, before | with |
|---|---|---|---|---|---|---|
| 10 Mbit/s | 21.7, 22.1 | 10.7, 10.9 | 25.8, 28.0 | 15.0, 15.7 | 31.4, 34.3 | 22.4, 23.0 |
| 25 Mbit/s | 16.4, 23.4 | 7.9, 8.2 | 20.4, 21.4 | 13.7, 14.2 | 24.8, 38.2 | 19.5, 20.0 |
| 4 Mbit/s | 22.2, 22.4 | 16.4, 17.4 | 29.0, 29.4 | 26.3, 27.0 | 33.0, 33.8 | 32.9, 33.0 |

The grey tiles without a tap: at 10 Mbit/s after 11.6 and 11.7 instead of 6.1 and 6.2 seconds, at 25 after 9.0 and 9.1 instead of 5.0 and 5.9, at 4 after 17.2 and 18.2 instead of 9.6 and 10.2. The seconds are higher than in the first table, before the patch too, because the machine was slower by then; compare within one table only.

| Check of the repaired patch | Result |
|---|---|
| Return visits with three places, Chromium, phone size | 12 of 12 finish, half of them with the slow way forced |
| `region_page_check.js`, phone and laptop with the slow way forced, phone without | 40 of 41 each; among them the list of 49 places, the next visit, and the values as the weighted mean of the single places |
| The one step that failed: "before any place the tiles are grey" | With the slow way forced it has to fail, as the grey comes later by design. Without, it failed once while other tests kept the machine busy, and passed 2 of 2 times when nothing else ran |
| WebKit, phone size, slow way forced, against Chromium | first and return visit with three places 2 of 2, 14 places 1 of 1, no value different |

**Together with the start map, 24 December.** The page now opens with the start map instead of the example. It asks for its file (0.36 MB) only after the first tiles, so the order becomes street map, tiles, start map, and neither had to be changed. Measured on 7eed0417 with the start map added, phone size, processor slowed four times, two rounds in turn, nothing else running:

| Line | Street map, before | with | Own colours, early tap, before | with | Own colours, late tap, before | with |
|---|---|---|---|---|---|---|
| 10 Mbit/s | 20.0, 21.9 | 9.7, 10.9 | 25.4, 29.5 | 15.4, 15.8 | 33.4, 37.3 | 21.2, 23.0 |
| 25 Mbit/s | 15.4, 16.9 | 7.7, 8.1 | 18.7, 21.3 | 13.7, 14.1 | 24.2, 25.0 | 18.3, 20.1 |
| 4 Mbit/s | 24.0, 25.3 | 16.5, 16.9 | 30.0, 30.4 | 26.7, 27.1 | 39.1, 39.6 | 32.9, 33.8 |

The start map's colours if nobody taps, one visit each with the patch, two before: at 10 Mbit/s after 13.2 seconds (before 12.4 and 13.3), at 4 after 22.8 (22.0 and 21.7), at 25 after 11.7 (9.1 and 7.1). So on a middling line they come 3 to 4 seconds later; that is the price.

The same patch on 30e45236, which has the start map built in: `region_page_check.js` at phone size passes 40 of 43. The three failures come with the same numbers on 30e45236 without the patch:

| Step that fails | Why |
|---|---|
| "before any place the tiles are grey" | the start map colours them now; the check does not know it yet |
| "now" | the page works out the trips that leave now, the check still expects the average of the weekday |
| "Clear" leaves grey tiles | the start map comes back, as it should |

Memory at rest without a place, phone size, in Chromium's own books: the page 112.0 MB of buffers with and without the patch, each of the two tile workers 68. No difference. In them stand three times 32 MB, the working memory of the hexagon library in the page and in each tile worker. That looks like 96 MB to gain and is not: it is reserved, not used. Loading the library in Node adds 32 MB in the books and 3.5 MB in fact (three runs). Memory while calculating was not measured with the patch.
