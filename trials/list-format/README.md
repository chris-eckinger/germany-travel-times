# A smaller file for the ready-made lists

In use: `prestore_lists.mjs` writes the lists this way and the page reads them. The layout before, still used for what the browser keeps of the visitor's own lists, is `web/compact.js` ("today" below). It is not deflate but already an adaptive range coder with a prediction from nearby tiles, so a better coder alone gains little. What is new is the prediction and the rounding.

## The layout

1. **Stations first.** For the stations that matter (50,000 to 97,000 of 244,000) the file holds the 24 hourly means at the station itself. The engine can write them: a station is evaluated like a tile that is 0 seconds from it.
2. **Then the tiles, as corrections.** The decoder works out "walk + value of the station", the best of the tile's stations for every hour, from the walking tables the page has. In the direction "to the places" a walk also moves the clock, so part of the hour falls into the next one. The correction is predicted from earlier tiles with the same stations, and only the rest is stored.
3. **24 hours as a few numbers.** The rest is written as shares in typical daily courses (24 x 24 numbers in the file's head, worked out per file). On most tiles few or none are needed.
4. **Rounding by colour.** One step is 3 minutes up to 150 minutes and 2% beyond, as today. The encoder drops what costs more than it is worth: errors near a border between colour steps weigh about four times those far from one, and the mean of each daypart is held closer than the single hours. The decoder knows nothing of this, so the rule can be changed without touching the page.
5. **Two rounds.** The coarse tile set (coarse tiles and the middle children of split ones) comes first with its stations. It can be read without the fine tiles' tables, and about 60% of the file gives a complete coarse picture. Compared with one round this costs between -1% and +2%.

6. **No hour more than 15 minutes off.** At times of many hours a step is large, and 0.06% of the hours came out further off than that. The file marks them, and the reader moves them by 20 minutes. Costs about 1%; a limit of 10 minutes would have cost about 20%.

Nothing depends on tile or station numbers: every order comes from the tile list and the access lists. File and walking tables must belong together, though. With another country on, Germany's own access lists have to be passed, without the added stations.

## Measured

Against exact sums, calculated here from the site's data for 8 of the 16 views, all six lists in 4 of them. See `results.md`. 34 files: 201.4 MB become 85.1 MB (42%). For all 96 files that gives about 235 MB instead of 546 MB; this includes about 5 MB for the hours without a connection, which stay exact as in `web/compact.js` and are not in the sizes of `results.md`. The other 8 views are assumed to shrink alike.

| Tried | Result |
|---|---|
| Hour by hour, station values learned from earlier tiles | larger than today (11 to 12 MB instead of 7.3; tried on values read back from today's files, not on exact ones) |
| Tiles from similar tiles, 24 hours as typical courses | North: "from" 3.2 instead of 4.7 MB, "to" 6.0 instead of 7.3 |
| With all stations in front | "from" 2.4 MB, "to" 4.7 MB |
| With rounding by colour and only the stations that matter | "from" 1.8 MB, "to" 3.2 MB |
| Friday from Monday to Thursday (all Germany, before the choice of stations) | "to" 2.9 instead of 4.0 MB, "from" hardly smaller; two downloads for one view |
| Ticket view from the view without the limit | no gain |
| A region from all Germany | 3.2 instead of 3.9 MB; two downloads |
| All Germany as the sum of the regions | exact but for one place, which two regions share and all Germany counts once; five downloads instead of one, not built |
| A second value per station, 15 or 30 minutes on | tiles smaller, file not |
| Mixing four context models | no gain over one once the rounding is chosen by cost |

## The setting in use

The careful one: `step=1.2 dayparts=4 largest=1.1`. About 270 MB for all files (estimated from four files). Six views checked with the final code (mean of the hours in the right colour step 97.8 to 98.5%, the value shown on the map 99.5 to 99.7%); the largest error of a single hour was about 31 minutes, at values of many hours; since then limited to 15. The earlier rows of `results.md` were made with the coarser setting (step 1.35).

## Files

- `engine/list_file.c`: reading, and the arithmetic shared with writing; `engine/list_file_writer.h` and `engine/list_file_encoder.h`: writing; `web/listfile.js`: the page's reader.
- `measure.c`: packs a file, reads it back in pieces, compares bit for bit, measures against exact values.
- `check_reader.mjs`: the page's reader under Node. `prepare.mjs`, `sums.c`: input for the measurements.

```
clang -O3 -ffp-contract=off -o measure trials/list-format/measure.c -lm
clang --target=wasm32 -O3 -nostdlib -ffreestanding -fno-builtin-memcpy -msimd128 -mbulk-memory -ffp-contract=off -Wl,--no-entry -Wl,--strip-all -o list_file.wasm engine/list_file.c
```

`-ffp-contract=off` is needed: writing and reading must do the same arithmetic to the last bit.

## Memory and time

All Germany, Monday to Thursday, "to the places", in Node on the machine used here:

| | Today | New |
|---|---|---|
| Memory while reading | about 230 MB (whole minutes 74, sums 148, file 7) | 180 MB (reader 103, values 74, file 3) |
| Memory afterwards | 148 MB | 74 MB, once the page keeps the values as they come (1/16 minutes) |
| Reading | 1.7 to 2.1 s | 2.1 to 2.9 s |
| Download | 7.1 MB | 3.3 MB |

The walking tables go through the reader in pieces of 8192 tiles, so they are never copied as a whole.

## Damaged files

A file is used only if its check sum is right, the walking tables are the ones it was made with, and the values come out as the encoder had them. Anything else gives no result, and the page calculates. Tried with one file: 200 files with one changed bit, 100 cut short, an empty file, an error page, a file of the old layout, and four kinds of changed walking tables. All were refused. With other station numbers in the access lists the same file gives the same values.

## Pictures

`picture-germany.png` and `picture-city.png` (Cologne, 50 km across): the list West, "from the places", Monday to Thursday; exact, today's file and the new one side by side, made with `picture.py`.

- In the map colours no seam and no pattern is to be seen, neither for the shown value nor for a single hour (8 to 9).
- The error maps differ. Today's errors are fine grain, tile by tile. The new ones form patches a few kilometres wide in which all tiles are a few minutes too long or too short, since the error of a station carries over to the tiles around it. Full colour stands for 6 minutes or 4% of the value. In the map this can move a colour border by a tile or so over such a patch.

## All 96 files

A complete run of `prestore_lists.mjs --tile-set mixed --processes 2` on the data and with the engine published on 22 December 2026 (trip numbers of 23 bits included): 29 minutes on 4 cores, 272.4 MB (546 MB before), largest file 4.39 MB. Worst file: 97.7% of the hours and 99.5% of the values as first shown in the right colour step; no hour more than 15 minutes off.

## In the browser

`browser_test.mjs`, Chromium at phone size, first visit, connection of 20 Mbit/s with 50 ms delay, all Germany "to the places", three runs each, median. Both on the data before 22 December; the new files still without the 15-minute limit.

| Until the map is coloured | Before | New |
|---|---|---|
| Processor at full speed | 32.2 s | 30.9 s |
| Processor slowed four times | 48.5 s | 46.5 s |
| Of that, loading the list file | 5.5 to 5.7 s | 3.3 to 3.9 s |

Most of the wait is the tiles and the walking tables, which every visit needs. Without a slowed connection the new files take about a second longer than the old ones on the slowed processor.

## Open

- Not tried on a real phone.
