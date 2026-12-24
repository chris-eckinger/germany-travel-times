# Kept searches: far regions make room first

On phones the 200 MB for kept searches are full after 8 or 9 searches (22 to 27 MB each). With three places that is two or three of the eight views, and going back means calculating again. The limit stays. Now a search shown longest ago first loses the regions its last view did not need, and only then goes as a whole.

## How it works

- With every search the store notes which regions the view needs (`near` in `web/keptsearches.js`), and again when the map has been at rest for a second.
- When room is short, the searches shown longest ago are cut down to these regions, one after another, until the new one fits. Only if that is not enough do whole searches go. Long lists are not cut.
- A search kept in part is shown without calculating, as long as its regions cover the view. When the map moves out of them, that place is searched once more, the lacking regions first. What was kept stays on the map meanwhile, and the whole search then takes the place of the part.

So "only the missing regions" holds for the order, not for the total: the search calculates the lacking regions first, but then goes on to all others, so that the place is whole again.

## Measured

Phone size, three places, nine presses in a row, Chromium, computer not slowed, three runs each in mixed order. Program: `ideas/living-navigation/measure/next-press/back.js` in commit 2239d88d. Seconds until the view is complete:

| Press | Before | With this change |
|---|---|---|
| 5, back to "from" | 4.3 to 4.4 | 3.3 to 3.7 |
| 8, back to "to, Saturday" | 9.5 to 10.2 | 3.8 to 4.2 |
| 9, back to "to, Mon-Thu" | 16.6 to 16.9 | 4.4 to 5.1 |
| Five new views, average | 14.7 | 14.9 |
| Searches kept at the end | 9 | 15 (198 MB) |

The 0.2 s for new views are smaller than the spread of single runs (up to 2 s), so whether they are real is open.

## Checked

- `node checks/site/kept_region_map_check.js chromium laptop|phone room`: with 42 MB of room, the older of two searches is shown again without a search, with the map elsewhere, with the station list 2 s late, and after a long list. Each time the same minutes in every tile as in a browser that kept nothing.
- `webkit_room_check.py` (here; needs `webkit_browser.py`): the same in WebKit at phone size, with the opening view and with Budapest, two rounds.

The checks found two faults of this change, both cured. When the station list came after the first look at the view, the lacking regions were never searched and the map stayed empty (at phone size in 2 of 5 runs, and one of the others was cut off). And after "Delete them" the store came back, empty.

## Commits

- **a0802cfa**: the change alone, on ea892c69.
- **48c2852f**: its merge with c5d0fa03 and 714e386e (page of the walks and tiles work, with places kept in part on mobile data). The two kinds of "in part" stay apart: entries of mobile data are marked `isPart` and count by search region; they are never cut and never read as the ones here.

Checked on a0802cfa: stopped searches 12 + 12, early moves 24 + 24, two tabs 7 + 7, shortest times 14 + 14, second list 25 + 26, Paris and Lyon failing 15, failing files 10, kept lists 20 + 20, kept searches 17, region map 10 + 10, picture 19 (laptop + phone size). All but the kept lists at phone size, kept searches, region map and picture ran before the last cure ("Delete them").
Checked on the merge: kept searches 17, region map 10 + 10 and with little room 5 + 5, picture 19, slow storage 4, late walks 2 + 2, two tabs 7 + 7, stopped searches 12 + 12, early moves 24 + 24, mobile data (`kept_part.js` in 8745f710) at both sizes, `webkit_room_check.py`. Long lists were not checked again on the merge.

## Not known

- Not tested: Firefox, Safari itself, real devices.
- The times were measured before the change was joined with the newer page, not on the joined state.
