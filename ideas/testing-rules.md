# Rules that must always hold: testing without knowing the right answer

Nobody has a list of right travel times to compare with. Software testing has a way around that, called metamorphic testing: do not check one answer, check how two answers must relate. If the sine of x and of x + 360 degrees differ, one is wrong, whatever the right value is.

Programs: `trials/rules/`. All figures: published site of 23 December 2026, Germany alone, unless another state is named.

## Results in short

1. **Neighbouring tiles: a real gap in the lists of walks.** Many tiles take far longer than the tile beside them plus the walk there. A remedy was tried and removes about 60% of it.
2. **Both directions: the rule finds a rare weakness of the search**, already known and counted. Small effect.
3. **Three more rules hold** everywhere they were tried.

## 1. No tile may take longer than its neighbour plus the walk there

Where two tiles have a stop in common, the walk between them is known without a map: to that stop and on to the neighbour. The real walk is at most that long. So a tile that takes longer than its neighbour plus this walk is too slow for certain. Tiles without a common stop are not judged: mostly there is a river, a dyke or a military area between them, and the difference is right.

Measured over 8 random places in both directions, Monday to Thursday, mean of the day. "Too slow" = after the walk to the neighbour has been taken off.

| Too slow by | Published lists | New lists (stops chosen by line, up to 4 km) |
|---|---|---|
| 10 min or more, for at least one of the places | 81,207 tiles, 3.2 million residents | 53,152 tiles, 1.6 million residents |
| 30 min or more, for at least one | 20,310 tiles, 574,000 residents | 11,943 tiles, 281,000 residents |
| 10 min or more, for every one of the places | 5,526 tiles, 179,000 residents | 2,533 tiles, 49,000 residents |

Examples: 48.1597,8.6589 (403 residents) at least 117 minutes too slow on the published site, compared with 48.1616,8.6516. In the new lists 50.4742,7.8022 (470 residents) at least 46 minutes, compared with 50.4687,7.7981.

**Likely reason:** the lists end at a distance and a number of stops. A tile just inside the limit has the good stop, the next one has not. Seen in the examples, not proven for all.

**How sure:** the day's mean of someone who first walks to the neighbour is shifted by that walk, so a minute or two can come from this. Read the rows from 10 minutes on. Residents are the census count of the large tile, as the page has them.

### A remedy: borrow the neighbour's stops

A tile takes over stops of the tiles beside it, by the walk over the common stop. These walks can be a little longer than the shortest path, never shorter than possible. Then `trials/useless-walks/` throws out what is of no use. Tried on the new lists; the check uses 8 places that played no part in the repair.

| New lists | Walks | 10 min or more too slow for at least one place |
|---|---|---|
| As they are | 15.5 million | 1,958,000 residents |
| Useless walks left out (changes no value but in rare cases) | 13.2 million | not measured again |
| Every tile borrows, once (measured on other places: 1,628,000 before) | 20.1 million | 1,067,000 |
| Only tiles that 20 sample places show as 5 minutes too slow borrow, once | 13.8 million | 1,278,000 |
| The same, three rounds | 14.6 million | 760,000 |

- So with both steps the lists are 6% shorter than now, and about 60% of these faults are gone.
- For every one of the places 10 minutes or more too slow: 49,000 residents before, 11,000 after.
- Time: about 10 minutes for the three rounds.
- **Better still, not tried:** the program that makes the lists has the map of paths. For the tiles found here it could look farther than 4 km itself, with the exact walks.
- Not tried: other countries, seconds and megabytes in the page.

## 2. The same journey, asked from its start and from its end

"From here to B" and "to B from here" must give the same time. `checks/symmetry.mjs` tests this with 24,000 values and finds nothing. With 1.6 million values (pairs of stations, six samples, two of them with the D-Ticket only) 40 differ, 39 of them by 1 minute and one by 2. 31 of the 40 end at the same stop. A plain search that shares no code with the engine says who is wrong:

- **"From the place", known:** an arrival can be some seconds late, because arrivals are sorted by the moment one is ready to change. The rule finds this kind on the published site as well.
- **"To the place", the same weakness at the other end:** whoever starts at a stop can lose a departure. Departures are sorted by the moment one must be ready to *change*. A tram that leaves 30 seconds after a bus needs 30 seconds more for changing, so both have the same moment, and only the bus is kept if it arrives earlier. But whoever starts at the stop needs no change and would still catch the tram.
  - Real case, Monday to Thursday: station 22658 to station 22726, start at 3:40. Right is arrival 4:18:30, the engine says 4:41:50. The hour's mean is 44 instead of 42 minutes.
  - Made-up case: `trials/rules/lost_departure.c`, right 2000, the engine says 5600.
  - The loss lasts only for the seconds between the two departures, but then costs the wait for the next vehicle. So it matters most where little runs.
- Both only make times longer, never shorter.

**Already known.** `trials/first-boarding/` (branch claude/research-search) described this weakness earlier the same day, counted it over 18 countries (0.0012 to 0.0025% of the hourly values, 1 in 3 million in another colour) and tried a cure in both directions: dropped departures go into a small second list that only the tile step reads. Price there: 0.04% more pairs, no measurable time. So nothing new here, but a good test of the rule: it finds the weakness without knowing of it, in 6 of 6 samples. After the cure this rule should be run between tiles; between stations it only passes if the second lists are read there too.

## 3. Rules that hold

`trials/rules/rules.mjs`, door to door, random places near and far: 24 places for Monday to Thursday and Saturday, 14 for Friday. Nothing broken.

- Leaving an hour later never means arriving earlier.
- D-Ticket only is never quicker than all connections.
- A fifth of all trips taken away never makes a journey shorter (the other way round: an added trip never makes one longer).

Not tested: whether these three would notice a fault put in on purpose. "One more country switched on never makes a time longer" is covered by `checks/site/slower_tiles.js`.

## What the literature gave

| Source | Read | What it gave |
|---|---|---|
| [Metamorphic testing of OpenStreetMap](https://doi.org/10.1016/j.infsof.2021.106631) (2021) | first half of the full text | Rules for map data itself: every road has a way in and a way out. Found faults in all four cities tried. Led to rule 1, which tests data and not the program |
| [Metamorphic testing of navigation software](https://doi.org/10.24251/hicss.2018.713) (2018) | abstract only, the site checks for robots | First use on a route planner, real faults found |
| [The oracle problem in software testing](https://doi.org/10.1109/tse.2014.2372785) (2014) | abstract | Survey: what to do when nobody knows the right answer |
| [A survey on metamorphic testing](https://doi.org/10.1109/tse.2016.2532875) (2016) | abstract | Overview |
| [Performance-driven metamorphic testing](https://doi.org/10.1109/tr.2022.3193070) (2022) | abstract | More than 88% of faults put in on purpose were found |
| [Metamorphic relation generation](https://arxiv.org/abs/2406.05397) (2024) | abstract | How such rules are found |

Still open: the surveys in full, and work in other languages.

## Running it

`<inputs>` is a folder written by `trials/useless-walks/export_network.mjs` or by `trials/search/export_inputs.mjs` (branch claude/research-search), with all four kinds of day.

- `node --max-old-space-size=9000 trials/rules/rules.mjs <inputs> <engine.wasm> checks/engine_host.mjs weekday 1 24`: the four rules, 3 minutes.
- The same with `PAIRS=110` before it: only both directions, on 290,400 values; `TICKET=1` for the D-Ticket; `PLAIN=checks/plain_search.mjs` says who is wrong.
- `node --max-old-space-size=9000 trials/rules/neighbours.mjs <inputs> <engine.wasm> checks/engine_host.mjs 5 8`: the rule for neighbours, 2 minutes.
- `trials/rules/borrow.mjs`: the remedy, usage in the file.
