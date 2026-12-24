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
