# A slider for each place, and the list of towns

`0001-…patch` fits `claude/equal-countries-ui` at 30e45236 (`git am`). It changes `web/`, `prototype/` and `checks/site/`; the packed page has to be packed anew. `pack_trial.py` copies the new file `alltowns.json`.

- **A slider for each place** (`slider-per-place.jpg`): with 2 to 12 places (6 on phones) each has one slim line under its name. A tile keeps its colour only if it passes "Show tiles" and every place's own range. Longer lists say why there are none. Old "at most" values become the upper handle.
- **List of towns** (`list-of-towns.jpg`): every town from 500 people whose tile is coloured on the map in view, no other rule. Quickest first, copy for a spreadsheet. `alltowns.json` has 52,937 places and is 607 KB to load, once, when somebody opens the list.

Measured in Chromium on a server, not on a real phone:

- One step of a place's handle: about 16 ms at phone size, 32 to 59 ms at laptop size; "Show tiles" in the same runs 15 and 35 to 46 ms. The first step after a pause: about 60 to 150 ms.
- Painted colours against the hours of each place: at most 9 of 3,449 points differ (at most 0.3 %), not looked at one by one.
- 24,538 towns worked out in 68 to 85 ms, the longest pause of the page 21 ms.

Checks: `ranges_and_towns_check.js` 58 of 58; the checks of the range slider, the grey, known towns, several places and the start map pass. `trial_guide_check.js` fails at "week", "back" and "ticket", with and without this patch.

Not tested: Firefox, Safari, real phones, `pack_trial.py`.

Known limits:

- 477 towns have no number of people; their cell is empty.
- Zoomed out, a time is that of the large tile around the town and says "about". A few of these are some minutes behind when finer tiles arrive later (8 of 24,538 seen).
- Names are those of the map, which are English where it has them (Munich, Cologne).

# Size of city

A filter beside "Residents nearby" (`size-of-city.jpg`): only tiles of towns with so many people, "the town itself, without its suburbs". The list of towns follows it and "Residents nearby".

Two ways to take it, both on `claude/research-walks-tiles` at 0372de12 (`0001` is contained in both):

- `city-size.bundle`, better: the branch `city-size`, a real merge of that branch and `0001` on `claude/equal-countries-ui` at 30e45236, with the conflicts solved. `git fetch trials/towns-limits/city-size.bundle city-size`.
- `0002-…patch`: the same as one change for `git am`. A later merge with the interface branch then meets the same conflicts again.

The packed page has to be packed anew; `pack_trial.py` copies the new file `townareas.json`.

- **Rule:** a town is a circle around its middle, grown until as many people live in it as the town has. A tile belongs to the town in whose circle it lies deepest, up to 1.3 radii. A tile in no circle belongs to no town and is grey once a size is chosen.
- **Data:** `townareas.json`, 52,460 towns from 500 people and 3,966 districts, 189 KB to load, once, with the first use. Source GeoNames, already in the list of sources.
- **Do small places eat into bigger ones?** Of 2,875 towns from 20,000 people, half lose nobody inside their circle to a place less than a third their size; the mean is 3 % of the people, one in ten loses 10 % or more. The largest losses are mostly towns of their own (Sollentuna in Stockholm's circle, Schiedam in Rotterdam's).
- **Districts:** of 21,088 districts GeoNames places in a town, 98 % count for that town (81 % without the districts' own circles). Examples: Höchst is Frankfurt, Spandau is Berlin; Offenbach and Saint-Denis are towns of their own.

Checks on the merged page, Chromium: `town_size_check.js` 42 of 42 (new), `ranges_and_towns_check.js` 58 of 58, `residents_filter_check.js` 36, `when_check.js` 105, `several_places_check.js` 16. Painted colours differ from the rule at no more than 0.5 % of the points. A step of the handle: about 15 to 55 ms alone; up to 165 ms while other checks ran beside it.

Known limits: about 15 % of the people live in no circle (hamlets, scattered houses, towns without a number). Borders are circles, not real ones: Frankfurt-Sossenheim, for example, counted as Eschborn in a test. Zoomed out, a large tile counts by its middle. Not tested: Firefox, Safari, real phones, `pack_trial.py`.
