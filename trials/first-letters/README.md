# Trial: which stations after the first letters?

Belongs to `ideas/first-letters.md`. Nothing here is used by the page.

- `stations.py`: one entry per train station of the published countries: name, place, trains on a weekday, residents nearest to it. WORK points to a folder with the published data (`docs/data`), the coarse tiles (`ac/coarse`) and Germany's residents (`ac/pop.bin`). Writes `ac/s.json`.
- `letters.mjs LIST COUNTRY|all COUNT EXAMPLES station|town`: how many letters until the station meant is in the list, for the page's own `searchStations` and three other orders. Needs `search.js`, `settings.js`, `typing.js` and `data.js` of the page as `page/*.mjs` beside it, without the `?v=` marks.

## The patch for the page

`first-letters.patch`, made for `claude/always-on-tiles` at `ff7b2f30`, which contains the source of the live page. The changes also fit the packed files that are live at `5d0cacfe`; the browser check below was made on those. `git apply trials/first-letters/first-letters.patch`.

| File | What changes |
|---|---|
| `prototype/trains_per_station.py` (new) | one byte per train station from the timetables, the same way for all countries. `pack_trial.py` runs it at every update. About 18 kB over the line. Paris and Lyon get a file of their own, because of their licence |
| `prototype/names_by_region.mjs` (from "Networks", unchanged) | one small file of names per region, 5.7 MB in 571 files. Run after `build_regions.mjs`: `node prototype/names_by_region.mjs <site folder> <region folder> web`; `pack_trial.py` stops when it was forgotten |
| `web/search.js` | one entry per town, most trains first; "hl. st." counts as main station |
| `web/regionmap.js`, `web/main.js` | "Near ..." comes from the small file. The names of all stations are now loaded when the search field is chosen, not after the first tap |
| `checks/station_order.mjs` (new) | first letters of ten towns in ten countries, and eight names in full |

Checked in Chromium, laptop size, with the live data and the online services shut off:

| | Live | With the patch |
|---|---|---|
| "lon" | Lonzée, Longwy, Longton | London Bridge, Long Eaton, Longbridge |
| loaded after the first tap (Frankfurt) | 13.75 MB | 0.26 MB |
| `station_order.mjs` | 2 of 18 fail | all 18 good |

- Without the new files the page works as before. In central Paris it still loads all names, because the stops there belong to the additional set.
- Not checked: Safari, phones, the address search answering (not reachable from here), a complete run of `pack_trial.py`, the other checks of the page.
