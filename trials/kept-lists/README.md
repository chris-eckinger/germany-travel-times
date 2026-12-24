# Kept long lists: larger on phones, and patient with a slow storage

`on-9ecfc044.patch` belongs on 9ecfc044 (step B, branch claude/research-walks-tiles): `git apply trials/kept-lists/on-9ecfc044.patch`. It replaces the version of `web/` on this branch (891a69d4 and 4ba221db), which stands on an older state of the page.

## What was wrong, and what changes

| Fault on the published page | Change |
|---|---|
| **Phone, 49 places: every visit worked for 31 to 41 s.** The view needs 296 tile groups, 17 MB; the limit was 15 MB, so 73 groups were left out each time. | 40 MB per list on phones too. The limit for everything together stays at 200 MB. |
| **A kept list was not used when the storage answered later than 0.8 s.** WebKit takes 0.9 to 2.5 s for it while the page starts. | The page waits up to 3 s. An answer that comes still later is taken too: the calculation under way is stopped first, so that nothing is counted twice. Before the storage has answered nothing is stored, as a small part would take the place of the whole list. |
| **Every single Blob is slow to read in WebKit**, about 0.2 s and more. | A kept list is read in one go and unpacked from memory. |
| **A visit in which Paris and Lyon could not be loaded removed everything that was kept.** | That visit finds and stores nothing, and removes nothing. |
| **Something kept that cannot be read stopped the map.** | Three tries, then it is worked out anew. A tile file whose reading by way of a Blob fails is read once more without one. |

## Measured

49 places, whole page, the same browser profile from visit to visit, seconds until complete, on step A (e5c1713f) without and with the patch. The machine has 4 cores and no real phone or Safari.

| | Published | With the patch |
|---|---|---|
| Chromium, phone size, later visits | 31 and 34 | 2.6 to 3.8 (4 visits) |
| Chromium, laptop size, later visits | 2.3 to 3.4 (10 visits) | 2.0 to 3.2 (4 visits) |
| The same, storage made to answer 1 s late | 55 to 58 (2 visits) | 3.5 and 3.7 |
| WebKit, laptop size, later visits | 5.2, 62 to 71 (1 of 4 from the storage) | 4.5 to 5.9 (4 of 4) |
| WebKit, laptop size, first visit | 64 and 65 | 70 and 71 |
| Chromium, phone size, highest memory, first visit | 1,824 MB | 1,922 MB |
| The same, later visits | 1,634 to 1,715 MB | 901 to 942 MB |

- The first visit in WebKit: measured again in turns, 67.0, 72.4 and 77.0 s with the patch, 65.9, 73.3 and 75.3 s without. No difference; the machine got slower with time.
- The rows for Chromium were measured before the last two changes (the visit without Paris and Lyon; tile files through a Blob again), those for WebKit after them.
- 14 places in WebKit: 10 of 10 reloads from the storage, 1.8 to 2.2 s; 0 of 15 visits stopped.

Checks on 9ecfc044 with the patch, in Chromium: kept lists 20 of 20 at laptop and at phone size (sums and gaps bit for bit as worked out anew), kept searches 15 of 15, region map with what is kept 10 of 10, picture of the last visit 19 of 19. In WebKit, on step A with the patch: long lists 9 of 9.

**Joined** with the lower memory of phones (fbaf2b13) and the third list of trials (53ce9620): commit ea892c69, checked in Chromium at laptop and phone size. Kept lists 20 of 20 each, two open tabs 7 of 7 each, stopped searches 12 of 12 each, the check of the third list. Before the third list was joined also: moves right after adding a place, shortest times, second list, failing files, Paris and Lyon failing, kept searches, region map, kept picture. WebKit was not run on the joined state.

The check with two tabs found a fault of the page itself: a redraw stopped when kept sums arrived before the shapes of their tiles. It is cured there.

## Tried and taken back

Unpacking the tile files from memory as well, without a Blob. Coming back to a list left half finished then took 3.7 to 4.2 s instead of 0.5 to 0.6, because the tile workers did not get round to answering. Neither writing small files at once nor a pause after each portion helped. The check had allowed 5 s for this; it now allows 2 (3 at phone size).

## Not known

- The tester saw a third visit at laptop size worked out anew. A late answer explains it and looks the same, but it did not happen by itself here.
- The error seen once in WebKit ("The I/O read operation failed") did not occur here. That it comes from the Blobs is an assumption.
- Not tested: Firefox, Safari itself, real devices; the comparison of all kinds of day on this patch.
