# A start and a stop time for the search

"Overall" counts only the hours of leaving from 6:00 to 20:00. The search can therefore leave out all rides before 6:00 and those after a stop time on the next day. The idea and the test with Germany alone are in `ideas/fair-division.md`, section 17, on claude/ideas-fair-division. Here it is tried with the search by regions and 17 countries.

**Result: don't build it into the page.** In the browser the first colours come a little sooner, but the finished map comes later (next section). The function itself is safe and useful to have if the night is ever left out for good. The best stop time is 12:00 of the next day (36 h).

## In the browser, on the live page

State of 23 December, 17:28 UTC (614c4410), Chromium without a graphics card on the cloud machine, files from the same machine, "to" on Mon-Thu, `page_times.js`. Milliseconds, middle of 5 runs (one place) or 4 (three), smallest and largest in brackets. Phone means the size of the window and the page's phone settings, not a slower processor.

- **live:** the page as it is.
- **short only:** the whole search never comes. This is the most that can be gained.
- **short and whole:** both in every region while it is loaded. This is the price for the finished map. Its first colours are not those of a finished version, which would lie near "short only".

| Opening the page | First colours, live | short only | View finished, live | short only | short and whole |
|---|---|---|---|---|---|
| Laptop, 1 place | 5240 (4151-6387) | 4982 (4020-5688) | 7553 (5633-8853) | 7175 (5569-8119) | 8271 (7315-10664) |
| Laptop, 3 places | 7339 (6681-7437) | 6141 (4940-7025) | 20459 (16787-22657) | 16186 (13081-18814) | 24321 (21908-25959) |
| Phone, 1 place | 6322 (5375-6781) | 5160 (5059-5436) | 7901 (6813-8222) | 6747 (6486-7050) | 9230 (8369-9449) |
| Phone, 3 places | 6821 (6457-6857) | 6009 (5358-6385) | 28725 (25048-29245) | 22409 (19890-24079) | 33157 (32065-35606) |

| Changing "to" into "from" | First colours, live | short only | View finished, live | short only | short and whole |
|---|---|---|---|---|---|
| Laptop, 1 place | 2715 (2123-3042) | 2379 (1875-3320) | 4654 (3525-5117) | 3969 (3172-5268) | 4814 (4472-7333) |
| Laptop, 3 places | 3125 (2794-3552) | 2766 (2396-3313) | 12551 (12400-16652) | 10486 (9908-14496) | 16831 (14261-19291) |
| Phone, 1 place | 3451 (2926-3718) | 3002 (2482-3256) | 4924 (4320-5036) | 4428 (3592-4690) | 5784 (4762-6810) |
| Phone, 3 places | 3319 (2774-4017) | 3174 (1803-3343) | 19450 (18652-21147) | 18633 (14495-19010) | 25664 (22804-26272) |

- First colours come at most 0.1 to 1.2 s sooner, and most ranges overlap.
- The finished view comes 0.2 to 6 s later.
- **Why so little:** the helpers forget a region before they take the next. Of their time 35 to 47% goes into loading regions (laptop size; one run with one place, four with three), which a shorter search does not change.

## What helps with a few places: search them together

With three places the page loads every region three times, 144 loads instead of 48. It also finishes the regions out of view for the first place before it begins the second. The way for long lists does neither. Tried with three places by lowering `severalMostPlaces` to 2, 4 runs each, taking turns:

| 3 places | First colours, live | together | View finished, live | together |
|---|---|---|---|---|
| Laptop, opening | 7663 (6963-7952) | 11577 (10624-11886) | 20634 (20089-21800) | 16554 (15545-16751) |
| Laptop, "from" | 3008 (2930-3818) | 5293 (4573-5768) | 14404 (12960-15373) | 8810 (8132-9021) |
| Phone, opening | 6821 (6457-6857) | 5270 (4868-5361) | 28725 (25048-29245) | 17181 (16157-18076) |
| Phone, "from" | 3319 (2774-4017) | 2397 (2252-2734) | 19450 (18652-21147) | 10081 (9724-12063) |

- The view is finished 20 to 48% sooner, with one search and final values.
- On the laptop the first colours come 2 to 4 s later. The live page's first colours belong to the first place alone and change when the others arrive; that is how I read its order of searches, I did not check it on the picture.
- The two reasons (one load per region, only regions in view) were not measured apart. The way for long lists keeps less per place, so lowering the limit is a trial and no finished solution. The values of the two ways were not compared here.

## How it works

- `window.patch` adds one function, `set_window(from, until)`, in seconds since 0:00 of today. It only moves the first and the last ride that the search reads. The search loops, the timetables and the files stay as they are.
- The same loaded timetables serve the short and the whole search. `choose_days` ends the window.
- It works for one place, for several places at once, and for the regions. It fits with and without `trials/first-boarding/first_boarding.patch`; the figures here are with it.
- **When is a tile final?** When somebody who leaves at 19:59:59 arrives by the stop time. The moment matters: with 19:55 the check missed thousands of tiles, because the engine averages over every second of an hour.

## Results

Six places (Berlin, Zittau, a village near Heidelberg, Vienna, Brussels, Copenhagen), 166,873 tiles, the older cut into 29 regions. Times: WebAssembly on the cloud machine, one search over all regions one after another, the fastest of 3 runs for each place, then the mean.

| | Search, whole | until 36 h | until 39 h | Pairs, whole | until 36 h |
|---|---|---|---|---|---|
| Mon-Thu, to | 1.81 s | 1.11 s | 1.27 s | 8.9 million | 5.1 |
| Mon-Thu, from | 1.38 s | 0.94 s | 1.10 s | 5.7 | 4.4 |
| Saturday, to | 0.91 s | 0.57 s | 0.64 s | 6.1 | 3.6 |
| Saturday, from | 0.71 s | 0.51 s | 0.56 s | 4.0 | 3.1 |
| D-Ticket, Mon-Thu, to | 0.82 s | 0.52 s | 0.59 s | 2.9 | 1.7 |
| D-Ticket, Mon-Thu, from | 0.63 s | 0.44 s | 0.50 s | 1.9 | 1.4 |
| D-Ticket, Saturday, to | 0.51 s | 0.32 s | 0.38 s | 2.0 | 1.2 |
| D-Ticket, Saturday, from | 0.41 s | 0.29 s | 0.32 s | 1.3 | 1.0 |

Final at once, in percent of the tiles, all connections:

| Distance from the place | Mon-Thu to, 36 h | 39 h | Mon-Thu from, 36 h | 39 h | Saturday to, 36 h | 39 h | Saturday from, 36 h | 39 h |
|---|---|---|---|---|---|---|---|---|
| below 100 km | 99.7 | 100.0 | 100.0 | 100.0 | 99.1 | 100.0 | 100.0 | 100.0 |
| 100 to 300 km | 94.4 | 98.7 | 96.0 | 99.7 | 89.0 | 95.5 | 94.2 | 99.1 |
| 300 to 700 km | 64.1 | 83.1 | 69.6 | 85.8 | 66.8 | 79.9 | 67.0 | 83.9 |
| further | 1.7 | 7.8 | 2.1 | 7.4 | 2.7 | 7.5 | 2.0 | 6.8 |
| all | 29.3 | 38.8 | 31.2 | 39.3 | 30.2 | 37.4 | 30.3 | 38.4 |

- **Safe:** in 288 comparisons (6 places, 2 directions, 4 kinds of question, 6 stop times) no tile was wrong without being known as open.
- **More is right than is known to be final.** With 36 h the colour of "Overall" is already right for 97.5 to 99.0% of all tiles with all connections, and for 99.5 to 99.7% with the D-Ticket. So the open tiles could be shown at once and corrected quietly. That is a choice for the page, not for the engine.
- **D-Ticket by the old rule** (Germany only): most tiles can't be reached at all, which the short search cannot know. They stay open until the whole search. The new rule for abroad was not measured.
- **Several places at once** gives the same values as one place at a time: 100 million hourly values in two regions, four windows, none differ.
- All stop times: `results.txt`.

## What it costs

The short search and then the whole one take 1.6 to 1.7 times as long as the whole one alone, counting only the search.

## The new D-Ticket files (c5d14fff)

- The 54 region files were made again from the marks: byte for byte the same.
- Search by regions against the search over everything, 6 places at borders (Salzburg, Strasbourg, Kleve, Flensburg, Prague, Liège), both directions, all four kinds of day, with and without D-Ticket, 384,478 tiles: 96 comparisons, no difference in the printed three decimals of a percent, no value faster.
- Not done: a run in the real page with the D-Ticket.
- This shows that the region files give what the marked timetables say. Whether the marking itself follows the rule was not checked.

## Not tested

Real phones, Firefox, Safari, a slow line; memory in megabytes (only the number of pairs); tiles whose stations lie in several regions (3,731 of the asked ones, left out); Friday and Sunday; more than 17 countries; starting later than 6:00.

## Running it

    patch -p1 < trials/window/window.patch        then build engq.wasm as prototype/always-on/prepare.sh does
    PART=<part.mjs of prototype/always-on> node --max-old-space-size=9000 window_regions.mjs <region files> <dump> engq.wasm 0,0,0 0 places.txt 40 3 30,33,36,39,42,48
    PART=<...> node window_places.mjs <region files> <dump> engq.wasm 08
