# All countries always on: prototype for the timetables

Not part of the website. It shows that all countries can stay switched on and what that costs. Nothing here is loaded by `docs/`.

## The idea

1. The network is cut into **regions** where few vehicles cross (29 for the 14 countries in use), without regard to borders.
2. A **shared table** holds the rides that cross a cut and the rides that good journeys use to pass through a region.
   They are found beforehand by calculating many sample journeys over the whole network.
3. A search runs in the place's own region first (colours for the surroundings), then in the shared table, then in every
   region by itself. Arrival times are handed over at the crossings. Regions do not depend on each other, so several
   workers can share them, and an engine forgets one region before it takes the next.
4. Tiles with stations in several regions (2.4%) are worked out at the end from the stations' connections of all of them.

## The files

One file per region for all four kinds of day, packed with "deflate", which browsers unpack themselves. A line's stops are
stored once, its running times as differences, and a trip that runs on several kinds of day once, with a mark for the days.
Per stop it says where one may board and alight, once for all connections and once for "D-Ticket only". Footpaths and
change times are in the same file. The engine writes the sorted rides straight from it (`packed.h`).

## Measured (weekday, all connections, unless noted; 4 cores; one place, Frankfurt)

| | today, Germany alone | prototype, 14 countries |
|---|---|---|
| timetables, four kinds of day | 16.9 MB | 11.6 MB (with footpaths and change times) |
| laptop size: first colours / finished | 9.6 s / 14.9 s | 1.0 s / 6.9 s (3 workers) |
| phone size at a quarter of the speed | 34.7 s / 57.3 s | 3.4 s / 37.7 s (2 workers) |
| loaded before the first colours | about 62 to 66 MB | 3.1 MB |
| most memory of the page's process, laptop / slowed phone | 1.8 GB / 1.7 GB | 0.9 GB / 0.8 GB |

The comparison favours the prototype: it paints plain dots, without background map, controls or stored results, and keeps
one value per tile instead of 24. The files came from a server on the same machine, so download time is not in the figures.
The slowed run stops and continues the page's process; no real phone was tested. The tile files of the prototype (103 MB
for everything) are provisional.

Accuracy against the present engine with all countries, at eight places near borders, both directions: at most 0.007% of the
hourly values of the tiles have another colour, 0.05% for tiles with several regions. The differences found were always too slow.
Ten random calculations not used for the samples: none to four decimals. In the browser: at most 26 of 3 million values differ.

## Open

- The shared table needs samples for every kind of day and ticket choice. **Only weekday with all connections has them so
  far; the others are not accurate yet** (4 to 7% of the values have another colour on Saturday, up to 16% with "D-Ticket only").
- On Saturday 13 values were one minute faster than with the present engine. The 10 of them on the way from Frankfurt come
  from one stop (the 3 from Emmerich were not looked at): the present engine drops an earlier arrival when a later trip is just as good for changing, and Saturday's shared
  table still lacks that later trip. The earlier arrival is a real journey.
- A list of places gives the same values as the single places added up (checked with 3 places of equal
  weight on all 6.3 million tiles; other weights are built in but not checked). The time for a list of 49 is still being measured.
- Not done: dayparts, ready-made lists, kept results, the rule for walks across open water, licences that
  need a file of their own, all of Europe (only estimated so far).

## Order of the programs

`dump.mjs` (timetables as the page joins them), `part2.py` (regions; the result used is `regions-weekday-29.bin`), `sample2.c`
(sample journeys; needs `engp.c`, the engine with `trace.patch`), `savemarks.c`, `build.cpp` (the files), `tilesplit.py`,
`tilefiles.py`. `engq.c` is the engine with `seeds.patch` and `packed.h` included at its end. `multi.mjs` compares with the
present engine, `bench.js` and `baseline.js` measure in the browser, `slow.c` slows the test browser down.
