# The website

Plain HTML, CSS and JavaScript modules; no framework and no build chain. `SPEC.md` ranks above this file.

## Commands (from the repository folder)

```
python3 -I package_site.py                      # builds site/ from web/ and data/ (10 s; first run downloads census and libraries)
(cd site && python3 -m http.server 8000)        # then open http://localhost:8000/
node checks/site/site_check.js                  # the browser checks (4 minutes); see checks/site/README.md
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
| `settings.js` | Everything adjustable: map style address, search address, limits, walking speed. |
| `main.js` | Places, switches, dayparts, search box, legend, status; wires the rest together. |
| `data.js` | Manifest, downloads with the cache, the container format. |
| `tiles.js` | The tiles, their access lists and residents; the coarser hexagons for zoomed-out views. |
| `calculations.js` | Queue of calculations, one at a time; keeps results; starts and releases the worker. |
| `worker.js` | The WebAssembly engine: loads the tables of one kind of day, runs a calculation, returns 24 hourly minutes per tile. |
| `combine.js` | Weighted mean over places and dayparts, summaries for coarser hexagons, colours. |
| `mapview.js` | MapLibre map, hexagon picture underneath the labels, selection outline, markers, credits. |
| `search.js` | Photon address search with pause, spacing and reuse; fallback over the station names. |

## How it behaves

- **One calculation** = one place, one direction, one kind of day: a search over the whole timetable from the place's access list (footpath extension on), then the exact door-to-door rule for all 537,215 tiles. The direct walk is straight line × 1.33 at 4.8 km/h; walks of 24 hours or more are passed as "none".
- **Memory:** a worker holds the tables of one kind of day. Another kind of day means a new worker, which releases the old tables. After 90 s without work the worker is released too; results (26 MB per calculation) stay: those of the current view, plus the 6 most recently used others (3 on phones).
- **Value of a tile:** weighted mean over places of the weighted mean over dayparts of the mean over the daypart's hours. An hour without a usable connection counts as 24 hours; a tile with no usable connection to one of the places in any counted hour is grey.
- **Zoom:** at most 20,000 hexagons are drawn. Zoomed out, hexagons of resolution 7, 6 or 5 show the mean of their tiles weighted by residents (plain mean where nobody lives). A tile without a connection counts as 24 hours in that mean; a hexagon is grey only if none of its tiles has a connection. The hexagons are painted on one canvas that the map shows as a picture.
- **Colours:** "minutes" fits its scale to the area on screen (2nd to 98th percentile, by ratio, never above 24 hours); "percentile" is the share of all tiles of Germany with a longer travel time ("better than 97% of tiles").
- **Without the map service or the search service** the page keeps working: plain background, search over station names.
