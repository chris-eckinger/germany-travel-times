# Regions and the shared table: the rides, calculated

`shared_table.sh` finds the rides that the shared table needs so that the search in stages (the place's region, the shared table, every region) gives the same
times as the search over everything. It uses no sample journeys. The method, why it is exact and its sources: `research/regions-and-shared-table.md`.

    trials/regions/shared_table.sh <dump folder> <region file> <output folder> [weekday friday saturday sunday] [all|ticket|both]

After a change (new days, walks, a new country) only the changed regions afresh, as exact as a full run:

    trials/regions/update_table.sh <old dump folder> <old cut> <new dump folder> <store> <new, empty output folder> [weekday friday saturday sunday] [all|ticket|both]

The store is filled by a run with `KEEP_REGIONS=<store>` before `shared_table.sh`, or by the first update. An empty store means a full run.

- Needs g++ and a processor with AVX-512 (BW). It uses all cores.
- Memory: rides and arrivals lie on disk, one region is worked on at a time. Measured on a weekday with 17 countries: at most 1.4 GB of its own (2.9 GB with
  file pages, which the system can take back at any time) and about 6 GB on disk beside the output while it runs.
- Since `reach.h` one step needs more: 3.3 GB of its own at most with 20 countries. It grows with the square of the crossing rides (104,073 there).
- Needs regions without walks between them, and stops otherwise.
- `check_window.c` first: does the window hold exactly the rides that today's search reads? It uses none of `window.h`. `check.c` alone cannot see a fault in the window.
- `check.c` compares the stages with the full search (rules and profiles of `engine/engine.c`) at every station and hour, in both directions. It reads the file written by `export.cpp`.

| File | What it does |
|---|---|
| `dump.mjs` | the timetable as the page joins it, as plain number files |
| `cut.py` | a stand-in cut for trials; needs pymetis (MIT licence) with METIS (Apache licence 2.0), neither is part of this repository |
| `window.h`, `local.h`, `graph.h` | 48 hours cut into regions; earliest arrivals inside a region, 16 starts at once; the graph over crossing rides |
| `needed.cpp` | which links between crossing rides some best journey needs, over all destinations |
| `choose.cpp` | for these links the rides, as few new ones as possible; goes on until it has seen every link work with the rides of the table alone |
| `export.cpp`, `check.c` | the comparison |

`marks-17-countries/`: results for the 17 countries and the cut `regions-weekday-17-countries.bin` of `prototype/always-on`, packed with zlib. All connections and D-Ticket only (`-ticket`): complete and compared.

`cut_groups.patch`: a proposal for `prototype/always-on/part2.py` (apply with `patch -p1`). Stations joined by walks count as one point before the cut is made, and the
British Isles are cut by themselves with room for a larger London region. With 18 countries, Great Britain included: 45,634 crossing rides on a weekday instead of 192,518.

`marks-18-countries/`: rehearsal with Great Britain (published state 6962248, export of `prototype/always-on`): the cut made with `cut_groups.patch` (`regions.zz`, one byte per
station, zlib) and the weekday, all connections. Compared at 14 places.

`from_outside.cpp`, `time_split.mjs`: which rides of a region are needed from outside, and where the time of one search goes; results in `research/regions-and-shared-table.md`, last section.
