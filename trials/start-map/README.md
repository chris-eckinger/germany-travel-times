# Start map: how well each tile reaches everyone

Result and pictures: `research/start-map/README.md`.

1. `sample.py`: destinations drawn by residents, 8 parts of 64.
2. `times_to_destinations.c` (built like `../regions/search_places.c`; `FULLONLY=1 TOONLY=1`, three processes): exact average time by day from every large tile to each destination.
3. `rank.py`: the average, its error and its colours. `draw.py`: pictures. `size.py`: size of a file for the page.

It uses the list of large tiles and the dump of the built timetables described in `../regions/early-colours/page/README.md`. Folder names in the programs are fixed.
