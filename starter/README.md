# Starter code from the tests of 19 December 2026

This is test-grade code. It proves that a browser can do the whole-day travel-time calculation for all of Germany. It is a starting point, not the structure of the final project. `SPEC.md` ranks above everything in here.

## What is here

| Folder | Contents |
|---|---|
| `engine/` | `engine.c`: the calculation, written for WebAssembly without a C library. `build.sh` compiles it. |
| `web/` | Templates of the test page and `make_site.py`, which builds the page into `site/`. |
| `site/` | The runnable test page with its two data files: one weekday of the national timetable and the stations. |
| `fixtures/` | `expected.json`: the results the engine must keep producing on that data. |
| `checks/` | `engine_regression.mjs` (the regression check) and the analysis scripts of 19 December. |
| `prep/` | Scripts that turn the timetable download into the data files. |
| `native/` | The first, native versions of the calculation, kept for reference. |

## Commands

All commands run in the `starter` folder, in a Linux shell (on Windows: WSL).

Regression check (needs Node 18 or newer):

```
node checks/engine_regression.mjs
```

Open the test page locally, then visit `http://127.0.0.1:8765/`:

```
python3 -m http.server 8765 --bind 127.0.0.1 --directory site
```

Rebuild the engine and the page (needs clang with the WebAssembly target and wasm-ld):

```
sh engine/build.sh
python3 web/make_site.py
```

## Rebuilding the data from the timetable download

The scripts take their paths as arguments and expect the unzipped feed in one folder. Run them in this order:

1. `prep/inspect_feed.py`: loads the feed into a DuckDB file and lists which services run on which date. Its date window is written into the script.
2. `prep/build_days.py`: numbers the stations, builds straight-line footpaths, and writes two-day tables for the native programs.
3. `prep/build_service_day.py`: packs one service day for the browser (`site/timetable-weekday.json`).
4. `prep/build_stations_file.py`: packs stations and footpaths (`site/stations.json`).

`prep/build_connections.py` and `prep/build_footpaths.py` are the first versions of step 2 and are superseded by it.

A rebuild from a newer feed changes the results, so `fixtures/expected.json` then has to be recorded again:

```
node checks/engine_regression.mjs --write
```

## The analysis scripts in `checks/`

| Script | What it did |
|---|---|
| `day_similarity.py` | Share of trips each weekday has in common with Tuesday. |
| `pick_targets.py`, `compare_days.py`, `compare_days_usable.py` | Travel-time differences between the kinds of day for 16 test places. |
| `count_tiles.py` | Census cells to tiles, and the count of populated and served tiles. |
| `walking_range_check.py` | Straight-line distance from residents and tiles to the nearest stop. |
| `decode_frankfurt_map.py`, `compare_frankfurt.py` | Extracts the hourly matrix from the Frankfurt map and compares the new results with it. |
| `timetable_download_size.py` | First measurement of how small a service day packs. |
| `page_test.py` | Runs the test page in Chrome through Playwright. |

## Shortcuts in this code

All of these are replaced in step 1 of the build:

- straight-line walking instead of real paths;
- station to station instead of tile to tile;
- the "to the place" direction only;
- one weekday table used for yesterday, today and tomorrow;
- data wrapped as base64 text in JSON;
- a reading-ahead option in the engine that brought no gain and can be removed.
