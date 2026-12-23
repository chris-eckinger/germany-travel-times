# Regions and the shared table: the rides, calculated

`shared_table.sh` finds the rides that the shared table needs so that the search in stages (the place's region, the shared table, every region) gives the same
times as the search over everything. It uses no sample journeys. The method, why it is exact and its sources: `research/regions-and-shared-table.md`.

    trials/regions/shared_table.sh <dump folder> <region file> <output folder> [weekday friday saturday sunday] [all|ticket|both]

- Needs g++, a processor with AVX-512 (BW), about 12 GB of memory. It uses all cores.
- Needs regions without walks between them, and stops otherwise.
- `check.c` compares the stages with the full search (rules and profiles of `engine/engine.c`) at every station and hour, in both directions. It reads the file written by `export.cpp`.

| File | What it does |
|---|---|
| `dump.mjs` | the timetable as the page joins it, as plain number files |
| `cut.py` | a stand-in cut for trials; needs pymetis (MIT licence) with METIS (Apache licence 2.0), neither is part of this repository |
| `window.h`, `local.h`, `graph.h` | 48 hours cut into regions; earliest arrivals inside a region, 16 starts at once; the graph over crossing rides |
| `needed.cpp` | which links between crossing rides some best journey needs, over all destinations |
| `choose.cpp` | for these links the rides, as few new ones as possible; goes on until it has seen every link work with the rides of the table alone |
| `export.cpp`, `check.c` | the comparison |

`marks-17-countries/`: results for the 17 countries and the cut `regions-weekday-17-countries.bin` of `prototype/always-on`, packed with zlib. The weekday file is complete for weekday searches.
