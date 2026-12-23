# Real delays instead of a timetable that is always on time

Every trip of the ordinary weekday gets the real delay history of a trip of the same kind, nearby, of similar length (trains: also at a similar hour). The engine then calculates as always.

1. `live.py`: snapshots of the open live feed (buses, trams) into a table.
2. `pools.py`: the pools of delay histories, trains from an open archive, buses and trams from step 1.
3. `driven.py`: a weekday table "as driven". With `-` as kinds nothing is late: the result must equal the timetable's exactly (it does).
4. `compare.mjs`: day means for pairs of neighbouring places.

The first lines of each file say how to run it. Needs `numpy`, `scipy`, `duckdb`. The delay data are not in the repository.

Sources: train archive `piebro/deutsche-bahn-data` on Hugging Face (CC BY 4.0, data from Deutsche Bahn); live feed of gtfs.de (CC BY-SA 4.0).

Results: `ideas/planned-and-real.md` (the large run is still being evaluated).
