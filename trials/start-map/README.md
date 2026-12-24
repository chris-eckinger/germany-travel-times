# Start map: how well each tile reaches everyone

Result and pictures: `research/start-map/README.md`.

1. `sample.py`: destinations drawn by residents, 8 parts of 64.
2. `times_to_destinations.c` (built like `../regions/search_places.c`; `FULLONLY=1 TOONLY=1`, three processes): exact average time by day from every large tile to each destination.
3. `rank.py`: the average, its error and its colours. `draw.py`: pictures. `size.py`: size of a file for the page.

It uses the list of large tiles and the dump of the built timetables described in `../regions/early-colours/page/README.md`. Folder names in the programs are fixed.

## For a new state of the timetables

`recompute.sh SITE INDEX COUNTRIES WORK` does everything: export of the built timetables, list of large tiles, the times, the average and the file for the page. The 512 destinations stand in `destinations.txt` as map cells, because the numbers of the tiles change with every rebuild; if one is no tile any more, it stops and says so. Tiles without a walk to a stop count as over 24 hours, except to what they reach on foot. Tried on the data of 24 December 2026: the first six destinations gave the same times as before, and from the times of all 512 came the same file, byte for byte.

On the final data of the evening of 24 December (`5c4d0a52`) everything ran, export included: 26 minutes.

The minutes to the nearest city use the same search: `../nearest-city/`.
