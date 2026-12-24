# Early colours far away: programs of the comparison

What came out is in `research/regions-and-shared-table.md`, "Early colours far away: four ways compared". `results.txt` and `results-smaller-patterns.txt` hold the full figures.

The programs expect a folder `work/` with `europe/` (the dump of the built files that `../dump.mjs` writes, the marks of the shared table and the region of every station), `run/` and `run3/`.

1. `choose.py DATA RUN countries`: 72 places per country (cities and random ones), the large tiles of the wide views, the fine ones around the place, the scout stations. `addreg.py`: the search region of every tile. `stops.py`: the stops of the shared table in the box of the country. `places.py`: 120 more places to learn from.
2. `search_places.c`: for each place the rough search, the full search and the 24 hours at the table's stops, both directions. It includes `common.h` and `engine_wide.c`: a copy of `engine/engine.c` with `engine_wide.patch` on it (more trips and stations, more memory). Built with `clang -O3 -o search_places search_places.c -lm`.
3. `judge.py RUN RUN3 country DATA`: scout, stored minutes, patterns (two ways). `hubs.py`: the station table, with exact times to its stations. `judge_smaller_patterns.py`: 6 to 32 patterns, weights per stop counted. `judge_blank_rules.py ... 1e9`: which rule for blanks.

Needs numpy and scipy (both BSD).
