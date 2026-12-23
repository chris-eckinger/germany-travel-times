# Trial: from stations to tiles

Programs behind `research/walks-and-tiles.md`. The result itself is `engine/walks.c`.

| File | What it does |
|---|---|
| `compare.c` | native: old and new step on real data, every value and the times (`-DROUNDS=5`, `-DBLOCK_TILES=64`) |
| `in_wasm.mjs` | the same in WebAssembly under Node, as the page's worker does it |
| `in_browser.js` | the real page, two site folders in turn: seconds of search and tile step |
| `with_countries.js` | the real page with other countries on: are all values the same? |
| `side_by_side.js` | the real page with several places and 1, 2, 3 ... engines: seconds to the first and to the last, memory |
| `profiles_only.c` | the fast step from a search's results alone, without a timetable |
| `mixed_tiles.py` | puts a country's small and large tiles into one file for the native programs |
| `useless_walks.c` | how many walks can never win, and what leaving out more would cost |
| `undecided.c` | the most that bounds per group of tiles could save |

The C programs take the options of `engine/list_results.c`; compile with `gcc -O3 -o PROGRAM FILE.c -lm`. Measure on a quiet machine.
