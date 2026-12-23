# Trial: the way between street and platform

Result: `ideas/genetics-search.md`, "The way between street and platform". Simplified network, station to station, as in `trials/reach-sketch/`.

1. `prep.py` and `weight.py` from `trials/reach-sketch/`, then `modes.py germany <folder>`
2. `gcc -O3 -march=native -o ways ways.c`
3. In that folder: `ways <list of station numbers> <result> <seconds, S-Bahn and underground> <seconds, train> <seed>`. Per station four numbers: weight of all pairs, added minutes, weight of pairs whose last ride is by rail, minutes (all weighted with residents).

**How much of the way our walk already contains:** `pick.py <folder> <address of an Overpass server>` draws 60 stations and fetches paths and platforms (OpenStreetMap, ODbL, © OpenStreetMap contributors; not kept here), then `compare.py <folder> t`. Needs numpy and scipy.
