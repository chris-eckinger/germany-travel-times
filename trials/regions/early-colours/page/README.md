# Early colours in the browser: first stage

What came out: `research/regions-and-shared-table.md`, "Early colours in the browser: first stage". The data files are not here; the steps make them.

**The page.** `page.patch` goes onto `web/` of 79a5f44a. It adds `web/early.js` and the trial "First colours far away"; in the address: `#trials=1&early=on`. Without the files (`early.json`, `data/early-*`) the page works as before.

**The files.** `WORK` is a folder for everything in between, `DUMP` the dump of the built timetables (see `../README.md`).

1. `large.py`: the large tiles of the whole map in the order of the page's files, `learn.places` (48 per country) and `judged.places` (72 in each of five countries). `all.places` is the list used: 24 per country, then those to judge by, then the other 24 (not used in the end).
2. `exact_times.c` (built like `../search_places.c`, with `FULLONLY=1`): the average time to every large tile, both directions, in four files `v.0` to `v.3`. It takes 2.6 GB of memory for each part that runs.
3. `inputs.mjs`: the hourly times at the shared table's stations, calculated with the page's own code, in `ti.0` and `ti.1`.
4. `table_stations.py`: which stations these are. `learn.py WORK DUMP 24`: station, minutes and usual error for every large tile.
5. `judge_all.py WORK DUMP 24`: how many colours are right, at the places not learnt from.
6. `pack_early.py`: writes `early.json` and the files for the page. Tiles in Slovenia go into files of their own.

**Measuring.** `put.py` puts a page folder together, `times.sh` runs `early_view.js` over a slow line for each case, `share.py` makes the table.

**Other timetables.** `other_timetable.py` judges minutes learnt on the weekday against Friday, "D-Ticket only" and an older state; it reads the learning part of `minutes_18h.py`.

The programs were written for one run each: some folder names are fixed in them. They need numpy, and scipy for `minutes_18h.py`.
