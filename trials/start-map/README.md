# Start map: how well each tile reaches everyone

Result and pictures: `research/start-map/README.md`.

1. `sample.py`: destinations drawn by residents, 8 parts of 64.
2. `times_to_destinations.c` (built like `../regions/search_places.c`; `FULLONLY=1 TOONLY=1`, three processes): exact average time by day from every large tile to each destination.
3. `rank.py`: the average, its error and its colours. `draw.py`: pictures. `size.py`: size of a file for the page.

It uses the list of large tiles and the dump of the built timetables described in `../regions/early-colours/page/README.md`. Folder names in the programs are fixed.

## Nearest of many goals (feasibility only, 24 December 2026)

`nearest_goal.c`: the same exact search, but from all goal tiles at once; every tile gets the average by day of the time to the goal that is quickest at each departure. Tried with 1,000 towns as stand-ins (162,559 goal tiles), for all 12.7 million tiles: under 2 minutes with one process (search 33 seconds, tiles 62), about 2.1 MB for minutes in steps of 5 up to 2 hours (`band_size.py`; two thirds of the tiles are farther). With four goals it was compared with four single searches on the large tiles: never slower, except for 98 tiles where the direct walk is limited to 3 kilometres here and 12 there. For use the limit has to go up to 10 kilometres, the two-hour walk.
