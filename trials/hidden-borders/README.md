# Hidden borders: programs

What came out: `ideas/hidden-borders.md`. Every program reads the folder in the environment variable `WORK`.

1. `pick.py` chooses 4,590 places: the most populated tile of every 9 km square of Germany. Its result is also in `trials/one-line-missing/places.npz`.
2. `day_matrix.c` is `engine/tile_matrix.c`, cut down to the average over the day. Four processes, about an hour for 4,590 times 4,590 places.
3. `border.py` compares journeys across a county line with others; 40 turned and shifted county maps as a control.
4. `map.py` works out what each piece of border costs, without being told where counties are. A tenth of the pairs is held back to check it.
5. `draw.py` draws `map.png`, `top.py` lists the costliest places.

Counties: Eurostat GISCO, NUTS 2024, level 3, 1:1 million, © EuroGeographics. Needs numpy, scipy, shapely, matplotlib, duckdb.

## National borders

`countries_make.py` (joins the finished weekday files of all countries on one clock, picks the places), `countries.c` (times between places up to 40 km apart, box by box), `countries_look.py` (the figure per border and its range), `countries_draw.py` (the picture). Outlines of the countries: Natural Earth, from the npm package `world-atlas`. These copies have only their paths changed.
