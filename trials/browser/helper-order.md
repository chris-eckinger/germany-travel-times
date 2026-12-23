# A search on the wrong region's data

Found on 23 December 2026, on the evening the new page went live; repaired there the same evening.

## In short

- A search helper (`regionhelper.js`) took several jobs at once. While one waited after loading its region, another could put its own region into the calculation engine. The first then searched data that was not its own.
- In WebKit (the technology of Safari and of every browser on an iPhone) this mostly showed as the error "Out of bounds memory access". In Chromium it could also give **wrong travel times without any error**.
- It needs the additional set for Paris and Lyon: only since then does a helper really get several jobs at the same time.
- Repair: the jobs wait in a queue. `memory/helper-queue.patch` for the sources, `memory/helper-queue-live.patch` for the published files of 2ef9ebc5.

## What was measured

| Test | Before | With the queue |
|---|---|---|
| WebKit, one place, one browser at a time | 3 of 6 runs fail in the last series | 12 of 12 finish |
| WebKit, three places, one at a time | all earlier runs failed | 4 of 4 finish |
| WebKit, three browsers at a time, one and three places | 2 of 6 fail (one place) | 18 of 18 finish |
| Chromium, phone size, order forced by random pauses of up to 0.12 s; Berlin, Paris, Lyon | tab crashes in 11 of 15 runs, one stops with an error, **one finishes with 122,229 of 288,640 tiles wrong, by up to 120 minutes** | 3 of 3 the same as without pauses |
| Chromium, not forced, 16 visits with zooming and moving | no case seen | not needed |
| Chromium, seconds until all is done, 6 runs each: Berlin / three places | 5.0 / 11.8 | 5.2 / 11.9, within the scatter |

A missing file does not hold up the queue, and changing direction in the middle of a search is as quick as before. The other workers of the page already had a queue for everything that touches their engine.

## A wrong track

For an hour we took it for a fault in WebKit's compiler: with one of its stages switched off, one run each came through. With nine runs each, those settings failed as well (3 and 5 of 9). A fault that depends on timing needs many runs before a cause can be named; what settled it was a record of the order in which regions were loaded and searched. There is nothing to report to the WebKit project.

## Kept searches

A finished search is kept in the browser, so a wrong one could outlive the repair. Tested by writing Berlin's kept search over that of Paris: the page of that evening never read its kept searches, and the next version looks under another address. Neither used the wrong one. `memory/kept-again.patch` adds a number to raise whenever older kept searches must go.

## WebKit after the repair

Published files of 23 December (4fb4a0823a), Paris in view, values compared with Chromium's (122 or 128 pieces of the map a run): from and to the place, with and without D-Ticket, one and three places, coming back. All runs that finished have the same values. **One run in 19 of one case (three places, to the place, D-Ticket) did not finish within 200 s**; it could not be repeated and is not explained.

The net for a page that the browser ends: WebKit's page process was killed while it calculated, and the page loaded again. The visitor lands in the previous version once, with a note, and its link leads back. Killed after the calculation, or loaded again without a crash, the visitor stays on the new page. One run each. The previous version shows only places in countries switched on there; the others stay kept.

## Not tested

A real iPhone or a Mac; Firefox; lists of 49 places with the forced order.
