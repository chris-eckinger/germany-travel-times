# The website

Plain HTML, CSS and JavaScript modules; no framework and no build chain. `SPEC.md` ranks above this file.

## Commands (from the repository folder)

```
python3 -I package_site.py                      # builds site/ from web/ and data/ (10 s; first run downloads census and libraries)
(cd site && python3 -m http.server 8000)        # then open http://localhost:8000/
node checks/site/site_check.js                  # the browser checks (12 minutes); see checks/site/README.md
```

`package_site.py` needs the outputs of `prep/` and `walking/` and `engine/engine.wasm`. It stops if the walking tables were built for another stations file than the timetable, or if a file is above 25 MB. `site/` is what gets published; it is not committed.

## What is in site/

| Path | Contents |
|---|---|
| `index.html`, `style.css`, `*.js` | The page (copied from `web/`). |
| `legal-notice.html`, `privacy.html`, `notice.css` | Placeholders for the owner to fill in. |
| `vendor/` | MapLibre GL JS 5.24.2 and h3-js 4.5.0 with their licence texts, fetched once from cdn.jsdelivr.net when packaging. |
| `manifest.json` | Feed version, the dates of the four kinds of day with their fill dates, which tables stand for yesterday, today and tomorrow, counts, population totals, and every data file with its size. |
| `data/*.<hash>.bin`, `data/engine.<hash>.wasm` | Four service days, stations, footpaths on real paths, three tile parts, residents per tile (`tile-population`, one stream `population`, u32 per tile in tile order), the engine. |

Data file names carry a content hash. The page reads `manifest.json` afresh on every visit and keeps the data files in the browser's Cache storage, so a returning visitor downloads only what changed.

## Files in web/

| File | What it does |
|---|---|
| `settings.js` | Everything adjustable: map style address, search address, limits, walking speed; the choices of the switches. |
| `main.js` | Places, switches, dayparts, search box, legend, status; wires the rest together. |
| `data.js` | Manifest, downloads with the cache, the container format. |
| `tiles.js` | The tiles, their access lists and residents; the coarser hexagons for zoomed-out views. |
| `calculations.js` | Queue of calculations, one at a time; holds the most recently used results in memory; writes single results to the result store when the list of places is short; starts and releases the worker. |
| `storage.js` | The result store: results kept in this browser across reloads (Cache storage, compressed without loss, per timetable version, with a size ceiling). |
| `lists.json` | The prestored lists of places: per list a name, per place a name, the station it stands for and that station's coordinates (weight optional, 1 when absent). The page takes the tile that contains the point, so the file holds no station numbers and survives a new timetable. |
| `worker.js` | The WebAssembly engine: loads the tables of one kind of day, runs a calculation, returns 24 hourly minutes per tile. |
| `combine.js` | Hourly sums over the places (`createAccumulator`), weighted mean over places and dayparts, colours. |
| `mapview.js` | MapLibre map, hexagon picture underneath the labels, selection outline, markers, credits. |
| `search.js` | Photon address search with pause, spacing and reuse; fallback over the station names. |

## How it behaves

- **One calculation** = one place, one direction, one kind of day: a search over the whole timetable from the place's access list (footpath extension on), then the exact door-to-door rule for all 537,215 tiles. The direct walk is straight line × 1.33 at 4.8 km/h; walks of 24 hours or more are passed as "none".
- **D-Ticket only:** the switch next to direction and kind of day. The worker loads the same service-day files, and before it hands a table to the engine it sets `hop_flags` to 0 for every hop of a trip whose `trip_deutschlandticket` marker is 0. Nobody can board or leave such a trip, so the search never uses it. The engine is unchanged and needs the same memory. The tables are built with the marks applied, so changing the switch starts a new worker and loads the tables again (about 1 s from the browser's cache, then the calculation). Results are kept per place, direction, kind of day and ticket setting; legend, status line and calculation list say "D‑Ticket only". The marker and its limits are described in `prep/README.md`.
- **Memory:** a worker holds the tables of one kind of day. Another kind of day means a new worker, which releases the old tables. After 90 s without work the worker is released too. Results (26 MB per calculation) stay in memory up to a fixed number: the 12 most recently used (4 on phones), `resultsKeptInMemory` in `settings.js`.
- **Many places:** the map does not need all results at once. `combine.js` keeps one sum per tile and hour over the places (weight × minutes; 52 MB however many places) and, per place, the tiles that have hours without a connection. A new result, a changed weight or a removed place costs one pass over that one result; a daypart costs none. Two places on the same tile share one calculation and their weights add up. With more places than results fit in memory, the older results are dropped once they are in the sums; changing the weight of such a place, or removing it, calculates that one place again (about 5 s) to take it out of the sums exactly. If the device closes the page in the middle of a list of more than 6 places (a phone out of memory), the reloaded page says so and does not start again by itself.
- **Results kept across reloads:** `storage.js` keeps results in the browser's Cache storage, on the device only. A short list (up to the number of results held in memory) keeps each place's result (26 MB, about 8 MB stored); a longer list keeps only its sums and no-connection marks as one file (52 MB, stored: about 14 MB for 8 places, 21 MB for 49), under a name made from direction, kind of day, ticket setting and the exact places with their weights. After a reload the page colours the map from these without loading the timetable or the engine; dayparts stay instant. Everything is stored with the browser's own lossless compression (`deflate-raw`); byte reordering and differences between hours or tiles were measured and gained at most about 15%, so they are not used. The store belongs to one timetable version (a hash of the feed version, the data file names and `resultFormat`); results of other versions are deleted when the page starts. It holds at most 400 MB (`resultStorageMegabytes`); beyond that the least recently used files go. A stored file whose length is wrong is deleted and calculated again; if storage is switched off, full or cleared, the page calculates as if nothing had been kept. The Calculations section says how much is kept and has a button to delete it.
- **Lists:** the Places section loads a prestored list (`lists.json`) or an own one; loading replaces the current places and asks first when they are not stored in any list. "Save as…" keeps the current places under a name in this browser only, next to the other settings; own lists can be renamed and deleted. With a list loaded and the direction "to the places", a hint offers "from the places" with one tap, which is what fits a meeting place. A tile names up to 6 places; with more it says how many count.
- **Value of a tile:** weighted mean over places of the weighted mean over dayparts of the mean over the daypart's hours. An hour without a usable connection counts as 24 hours; a tile with no usable connection to one of the places in any counted hour (every counted hour at 24 hours) is grey.
- **Zoom:** at most 20,000 hexagons are drawn. Zoomed out, hexagons of resolution 7, 6 or 5 show the mean of their tiles weighted by residents (plain mean where nobody lives). A tile without a connection counts as 24 hours in that mean; a hexagon is grey only if none of its tiles has a connection. The hexagons are painted on one canvas that the map shows as a picture.
- **Colours:** fixed, the same everywhere and at every zoom, also for the coarser hexagons' means. Four ranges, each with its own hue and no blending across a border: up to 30 min blue, 30 min to 2 h amber, 2 to 6 h red, 6 to 24 h purple. Inside a range the colour runs without a pause from strong (shortest) to pale (longest), so no two different times of a range share a colour beyond the 32 shades it is drawn in, and the last range ends exactly at the 24-hour cap. The first range spreads its minutes evenly; in the other three each doubling of the time takes the same share. No connection is grey. Borders, hues and spread are `colourRanges` in `settings.js`. The hues were chosen with a simulation of red-blind, green-blind and blue-blind vision (Machado and others 2009) at the map's opacity: neighbouring ranges stay well apart in all three (smallest CIELAB difference 15, amber against red for blue-blind vision; 24 or more otherwise), and every range stays apart from the grey (8 for purple and blue-blind vision, 17 or more otherwise). Known weak spot: for red-blind and green-blind vision the first range (blue) and the last (purple) look alike; they are told apart by position, since two other ranges always lie between them.
- **Without the map service or the search service** the page keeps working: plain background, search over station names.
