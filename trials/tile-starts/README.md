# Walks start where the houses are

**The mistake.** The walk of a tile starts at its middle and is tied to the path point nearest to it. A small tile is about 300 m wide. Its middle may lie in a field, behind a railway or on a path that leads elsewhere, while all houses stand along a street at one side. An example near Luxembourg city: 784 residents, 2½ minutes to the stop on average, 11½ minutes on our map.

**The remedy.** Start at the average position of the houses in the tile. `tile-starts.patch` is for always-on-timetables at a0c5ec51:

- `extract_walk_graph` writes `houses.bin`: one corner of every building in which people may live (not garages, barns, schools, shops and the like).
- `build_walking_tables` chooses the starts from it. The tables keep the middles, because the page puts its markers there. Without `houses.bin` everything stays as it is. It needs one more Rust library, `h3o`.
- **Two safeguards against cut-off pieces of path.** If less than half of the tile's houses can be reached within 1.5 km on foot from the start, it moves to the group of paths that holds more of them. If a tile has fewer than five houses and no stop within 1.5 km on foot, it moves to a path at most 150 m farther away that has at least five times as many paths around it.
- **Tiles still begin only on their own country's paths** (`own_starts.py`), also after a move.
- **Links** take the starts from the countries. Each country's build packs them into `built/tile-starts.bin` (`tile_starts.py`; Luxembourg 21 kB), so the border strips need no houses. Beside the Dutch strip alone these would have been 29 MB.
- The start depends only on the tile's own number and houses, not on which other tiles are asked for. Numbers that are no tiles (changes on foot between stations) stay where they are.

## Which start is best

Judged by the house addresses on the open map: how far is the walk from the start to the nearest stop from the average walk of the houses? Tiles with at least five addresses, counted by residents. This is a calculation of the walks alone, before the safeguards, with every rule on the same tiles.

| Start of the walk | 24 areas of Germany: over 2 min off | over 5 min | Berlin: over 2 | over 5 | Luxembourg: over 2 | over 5 | Denmark, Norway: over 2 | over 5 |
|---|---|---|---|---|---|---|---|---|
| Middle of the tile (today) | 7.0% | 0.78% | 4.4% | 0.55% | 18.2% | 4.4% | 11.9% | 2.1% |
| Building nearest to the average position | 4.0% | 0.23% | 3.8% | 0.33% | 6.8% | 0.7% | 4.1% | 0.1% |
| Building in the middle of the others (smallest sum of distances) | 4.0% | 0.21% | 4.5% | 0.41% | 6.5% | 0.8% | 4.7% | 0.1% |
| **Average position itself (chosen)** | 3.6% | 0.20% | 3.6% | 0.27% | 6.7% | 0.5% | 3.7% | 0.3% |
| Average position, but the middle where that is less than 40 m away | 3.9% | 0.22% | 3.5% | 0.35% | 7.1% | 0.6% | 4.3% | 0.3% |

Residents judged: Germany 4.1 million, Berlin 3.6 million, Luxembourg 425,000, Denmark and Norway 52,000 (country around Silkeborg, islands south of Funen, coast near Ålesund).

- **The average position wins narrowly.** The three rules with houses are close to each other; the gain comes from leaving the middle. In Denmark and Norway the average position has slightly more errors over 5 minutes than the buildings.
- **Whose walk changes by two minutes or more, and is it better?** Germany: 7.4% of the residents, better for 75%. Berlin 5.7%, better for 66%. Luxembourg 16.4%, 89%. Denmark and Norway 9.8%, 88%.
- **Leaving the start in the middle when the houses lie evenly does not help.** A few percent more of the changes are then for the better, but more residents keep a wrong walk, except for errors over 2 minutes in Berlin.
- What remains cannot be mended with one point: houses all over a tile have different walks. Averaging the walks of several houses would do it; that is not built.

## The finished tables

Real table builder with both safeguards, compared with tables from the middles. The stop compared is the one nearest from the middle by the calculation above.

| | Over 2 min off | Over 5 min off | Changed by 2 min or more | Better for |
|---|---|---|---|---|
| Luxembourg, joined with its neighbours' strips | 17.2 → 6.5% | 3.3 → 0.4% | 15.5% of residents | 88% |
| Berlin | 4.1 → 3.5% | 0.4 → 0.2% | 5.8% | 62% |
| Country around Silkeborg, Denmark | 12.0 → 7.2% | 2.1 → 0.1% | 14.5% | 67% |
| Islands south of Funen, Denmark | 10.6 → 6.0% | 0.9 → 0.1% | 10.8% | 75% |
| Coast and islands near Ålesund, Norway | 12.1 → 7.5% | 2.0 → 0.7% | 12.8% | 72% |

- **No tile lost its walks**, in any of these areas nor in two rural ones in France, and every tile is tied to a path.
- **A nearest stop farther by over 10 minutes:** 11 of 13,461 tiles in Luxembourg, with 306 residents; nearer by as much: 120 tiles, 3,775 residents. Two of the 11 have enough addresses to check: one is now right (28 minutes, the map said 3 before, now 29), the other is 4 minutes too long instead of 10 too short.
- **Berlin from start to end** (live timetable, live engine, 37 homes drawn by residents): 6.1% of the tiles get another colour (3.4 to 14.3%). 14.5% change by two minutes or more, 1.1% by five or more.
- Tables from the packed starts are the same, byte for byte, as those from the houses (Luxembourg, joined graph).

## Limits

- Every house counts the same, a tower as much as a cottage. Barns and halls that carry only `building=yes` count too.
- Tiles without mapped houses keep the middle: in Luxembourg 44% of the small tiles.
- The two French areas have too few addresses with a stop nearby for a verdict: in one 46 tiles, where the average error fell from 68 to 62 seconds but errors over 2 minutes rose from 14.9 to 16.7%; in the other none.
- **Not run:** a whole country with all steps of the build, and a link. The changed build scripts were only checked for their syntax.

Where the idea comes from: `ideas/genetics-search.md`. Map: OpenStreetMap, ODbL, © OpenStreetMap contributors, 23/24 December 2026.
