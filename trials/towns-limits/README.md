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
