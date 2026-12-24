# Walks start where the houses are

**The mistake.** The walk of a tile starts at its middle and is tied to the path point nearest to it. A small tile is about 300 m wide. Its middle may lie in a field, behind a railway or on a path that leads elsewhere, while all houses stand along a street at one side. An example near Luxembourg city: 784 residents, 2½ minutes to the stop on average, 11½ minutes on our map.

**The remedy.** Start at the house nearest to the average position of all houses in the tile. `tile-starts.patch` (for always-on-timetables at 05dc4191, with or without `houses-out-of-heights.patch`):

- `extract_walk_graph` writes `houses.bin`: one corner of every building in which people may live (not garages, barns, schools, shops and the like).
- `build_walking_tables` chooses the starts from it. The tables keep the middles, because the page puts its markers there. Without `houses.bin` everything stays as it is.
- `merge_walk_graphs.py`, `connect_stops.py`, `border_strip.py` and `border_strips_of_first.py` pass the houses on. No build script changes.

## How wrong, how much better

Judged by house addresses on the open map: average walk of the houses in a tile to the nearest stop. Half of the addresses may choose the start, the other half judges. Only tiles with at least five addresses.

| Start of the walk | Germany: over 2 min off | over 5 min | Luxembourg: over 2 min | over 5 min |
|---|---|---|---|---|
| Middle of the tile (today) | 8.1% of residents | 0.94% | 17.3% | 4.7% |
| Average position of the addresses | 4.1% | 0.17% | 6.8% | 0.6% |
| Address nearest to that | 4.0% | 0.27% | 6.5% | 0.6% |
| **Building nearest to the average of all buildings (chosen)** | 4.3% | 0.36% | 7.0% | 0.8% |
| The address whose walks to the stops are nearest to the average | 1.9% | 0.07% | 4.8% | 0.5% |

Germany: 24 areas drawn at random by residents, 5,216 tiles, 1.3 million residents; better in all 24 with the address nearest to the average (range before 4 to 17%, after 2 to 11%). Luxembourg: 1,460 tiles; all 4,083 give 18.0% and 4.8% for the middle.

Buildings were chosen, not addresses: nearly as good, and mapped in more places (in Luxembourg tiles with buildings hold 83% of the residents, with addresses 76%). The last row shows what is still to be had; it needs the walks of every house and is not built.

## Berlin from start to end

Real table builder, live timetable, live engine, station points as in `trials/station-points`; only the starts differ. From 37 homes drawn by residents:

- **7.1% of the tiles get another colour** (3.6 to 20%); more than by the station points (3.2%).
- 18% of the tiles change by two minutes or more, 1.4% by five or more; 15% and 0.5% of the residents. On average nearly nothing (0.2 minutes shorter): some get nearer, others farther.
- Building the tables takes the same time but for reading the houses. `check_tables.py`: no problems.

Of the tiles that change by two minutes or more, 150 were judged by their addresses: the walks were 113 s off on average, now 74 s. 64% came nearer to the houses, 36% did not: where houses lie all over a tile, one point cannot suit all of them.

## Limits

- Every house counts the same, a tower as much as a cottage. Barns and halls that carry only `building=yes` count too.
- For a visitor's own address the tile's walk stays an average.
- Tiles without mapped houses keep the middle: in Luxembourg 45% of the inhabited small tiles, with 17% of the residents.
- Not run: a whole country, France's and Germany's strips, other countries' building data. A strip around Luxembourg went there and back without loss and grew from 3.4 to 3.9 MB; the strip of Czechia is near its limit of 90 MB already.

Where the idea comes from: `ideas/genetics-search.md`. Map: OpenStreetMap, ODbL, © OpenStreetMap contributors, 23/24 December 2026.
