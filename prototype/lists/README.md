# Ready-made lists for all countries

A list with many places (the largest one has 49) takes a while to calculate in the browser. This folder makes the finished means in advance, one file per list and view, for the tile regions of the joined page. A view is: kind of day (4), from or to, with all trains or the D-Ticket. The page reads a file region by region.

State: a prototype, tried on 17 countries. The files of the real site are to be made after the common rebuild of all countries' data. Nothing here is built into the page yet.

## One command

    ./make_lists.sh <site folder> <folder of dump.mjs> <folder of build_regions.mjs> <work folder> <target folder> [kinds] [tickets] [lists]

It makes whatever is missing, so a run that was interrupted can be repeated. It refuses a target folder made with other data or programs. The steps:

1. `list_inputs.mjs`: the order of the tiles and stations in the regions, the places of the lists, their walks (from the page's own module).
2. `list_sums.c`: the exact sums. Each place is calculated once per view and added to all its lists: the 6 lists share 47 different tiles.
3. `pack_region_list.c`: packs a list, reads the file back the way the page does, stops if anything differs, and measures the quality against the exact means.
4. `list_index.mjs`: `index.json` with the mark of the regions, the list of files, and the shared position file of the stations.

It needs `host.h` and `common.h` of the folder `always-on` (another place can be named with `ALWAYS_ON`), and `homeTiles`, the number of German tiles, in the dump's `meta.json`. `dump.mjs` of the timetables branch writes it since 83fdf43, with the part "base".

Checks: `check_sums.mjs` compares the sums with the page's own calculation. `check_reader.mjs` reads finished files in Chromium. `check_values.mjs` compares what the page would show, values and blank tiles, with the exact sums.

## What is in a file

- The mean at the stations, then the tiles as "walk + value of the station, the best of its stations" plus small corrections. This is the method of `engine/list_file.c`. Each region and class (a, b, c) is a section of its own. Class b needs a of the same region, c needs a and b.
- About half of all tiles are never reached by at least one place of the list in 24 hours. The page shows them blank whatever hours are counted, so the file only marks them.
- All other tiles have their 24 hourly means. A single hour without a connection counts as 24 hours, as on the page.
- The hours without a connection: per tile only the largest sets among the places. A set that lies inside another changes nothing. Every choice of hours therefore gives the same blank tiles as the exact calculation.

A file fits its list only as it stands. Once a visitor removes a place or changes a weight, the page has to drop it and calculate, because a blank tile may then get a value the file does not have.

The reader is `regionlists.js` with its worker `regionlistworker.js`. Its head describes the calls. `keyOfList()` makes the key of a list from its tiles and weights, in any order; `createFileSums()` gives the values of a region for a choice of hours, in place of the accumulator of `combine.js`. The reader returns null instead of a value when a file is damaged, was made for other regions, or does not fit the walks.

## Measured

17 countries, 6,903,129 tiles, 4 processes.

Size and quality of the files that were made (the list of 49 and a list of 7; the four other lists only on weekdays with all trains):

| view | list of 49 | regional lists | shown values in the right colour step |
|---|---|---|---|
| from, all trains | 2.2 to 2.5 MB | 2.1 to 2.7 MB | 99.07 to 99.21% |
| to, all trains | 3.6 to 3.8 MB | 3.7 to 4.3 MB | 99.09 to 99.25% |
| from, D-Ticket | 1.0 to 1.1 MB | 1.1 to 1.4 MB | 99.13 to 99.24% |
| to, D-Ticket | 1.7 to 2.1 MB | 2.2 to 2.6 MB | 99.14 to 99.31% |

"Shown values" is the mean with the page's usual weights for the times of day. No such value was two colour steps off, and none was off by more than 25 minutes. A single hour can be off by up to about 70 minutes: the rule allows 15 minutes or 5% of the value, whichever is more. Of the single hours, 96.6 to 97.8% are in the right colour step. For places under 4 hours away the shown value is off by about 0.6 minutes on average. The files for Germany alone, as on the site today, are finer: 15 minutes at most for a single hour, 99.5% of the shown values in the right step. Smaller steps are possible: the list of 49 "to" on a weekday takes 5.0 instead of 3.8 MB at 99.32% (measured before the positions of the stations were corrected, which saved about 5%).

All 96 files (6 lists, 16 views), estimated from the 36 that were made: about 240 MB, and 1 MB for the positions. The lists of the site today take 272 MB for Germany alone.

Computing time on 4 cores, estimated from the same runs: about 1 hour for all 96. Per view with all trains, the sums take 163 to 182 seconds and packing 6 lists 97 to 121 seconds (two runs per direction). With the D-Ticket the sums take 81 to 110 seconds (one run per view). The dump of the timetables comes on top and is not counted. Memory: up to 8 GB in use. Work folder: up to 6.5 GB.

Reading in Chromium on the same machine: 0.14 to 0.37 seconds to open a file once it is loaded, then for all regions of all countries together 0.4 to 0.6 seconds for class a, 1.4 to 2.7 for b, 3.4 to 6.6 for c. The longest single answer took 0.18 seconds.

At a phone's speed, imitated: the whole browser on a quarter of one processor core, a page of a phone's size, the list of 49 on a weekday, the 53 regions in and around Germany, three runs. Opening 0.8 to 1.8 seconds, class a 0.2 to 1.0, class b 3.4 to 5.3, class c 10.5 to 13.6, for all these regions together. The longest single answer took 0.7 seconds. The page process took at most 340 MB, the check's own data included.

## Checked

- The sums and the hours without a connection against the page's own calculation, for the list of 7, all tiles: "to" on a weekday, "to" on Friday, "from" on Saturday, and with the D-Ticket "from" on a weekday and "to" on Friday; and for the list of 49 "from" on a weekday. 165,675,096 sums each, none different.
- The values shown, for the list of 49 ("from", weekday) and the list of 7 (the same with the D-Ticket), five choices of hours, all tiles: no tile wrongly blank or wrongly not blank. When only one hour is counted, 96.2 to 98.3% of the values are in the right colour step, the largest error is 64 minutes. Wish of the lead for the page: when a visitor counts one single hour, show the file's values and then calculate the list exactly, if that is simple to build.
- Two runs made the same files, byte for byte (12 files, weekday, all trains, before the walks of the D-Ticket were added).
- Chromium: five views, every region and class came back. A file with one changed bit is refused. Walks that were changed are refused, or change nothing because the tiles are blank or the walks are longer than 4.5 hours, which is where the file stops counting them.

With the D-Ticket, tiles abroad have additional walks, to the nearest stations the ticket covers (`addTicketLists()` in `countries.js`): 44,407,285 walks instead of 41,324,971. The region files did not hold them when this was written. The page has to pass them on, or the D-Ticket files are refused.

Not tested: Firefox, WebKit, real phones, the page itself, more than 17 countries.
