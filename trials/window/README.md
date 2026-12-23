# A start and a stop time for the search

"Overall" counts only the hours of leaving from 6:00 to 20:00. The search can therefore leave out all rides before 6:00 and those after a stop time on the next day. The idea and the test with Germany alone are in `ideas/fair-division.md`, section 17, on claude/ideas-fair-division. Here it is tried with the search by regions and 17 countries.

**Recommendation: rides from 6:00 until 12:00 of the next day (36 h) for the first picture.** The search then takes 28 to 39% less time. 94 to 100% of the tiles within 300 km are final at once, on Saturday 89 to 100%. Far tiles are mostly not: beyond 700 km only about 2%.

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

The short search and then the whole one take 1.6 to 1.7 times as long as the whole one alone. It pays when the first picture counts and the rest can wait: for one place, or for a list if the night is worked out only when somebody asks. For a list that needs every far tile exact it is a loss.

## Not tested

Phones and browsers; memory in megabytes (only the number of pairs); tiles whose stations lie in several regions (3,731 of the asked ones, left out); Friday and Sunday; more than 17 countries; starting later than 6:00.

## Running it

    patch -p1 < trials/window/window.patch        then build engq.wasm as prototype/always-on/prepare.sh does
    PART=<part.mjs of prototype/always-on> node --max-old-space-size=9000 window_regions.mjs <region files> <dump> engq.wasm 0,0,0 0 places.txt 40 3 30,33,36,39,42,48
    PART=<...> node window_places.mjs <region files> <dump> engq.wasm 08
