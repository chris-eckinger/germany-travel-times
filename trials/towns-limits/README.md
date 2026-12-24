# A slider for each place, and the list of towns

`0001-…patch` fits `claude/equal-countries-ui` at 1b816bc2 (`git am`). It changes `web/`, `prototype/` and `checks/site/`; the packed page has to be packed anew. `pack_trial.py` copies the new file `alltowns.json`.

- **A slider for each place** (`slider-per-place.jpg`): with 2 to 12 places (6 on phones) one button, closed at first, opens a slim line under each name. Closed it says how many are set ("One slider for each place · 2 set"), and they keep working. A tile keeps its colour only if it passes "Show tiles" and every place's own range. Longer lists say why there are none. Old "at most" values become the upper handle.
- **List of towns** (`list-of-towns.jpg`): every town from 500 people whose tile is coloured on the map in view, no other rule. Quickest first, copy for a spreadsheet. `alltowns.json` has 52,938 places and is 607 KB to load, once, when somebody opens the list.

- **Town centre:** the note over the list says that the time is that to the town centre. The points were checked: of 22,189 towns from 2,000 people half have at least 89 % as many people within 1 km as their most lived-in spot. That spot itself is no better rule: it lies 5 km from the centre of London and Berlin. Only 205 points where hardly anybody lives (Salzgitter, Villingen-Schwenningen) were moved there. Celle's point is fine; its station is simply not in the centre.
- **Nothing fits:** the hint on the map, "Nothing here passes all your sliders. Show all", also covers these sliders.

Measured in Chromium on a server, not on a real phone:

- One step of a place's handle: about 16 ms at phone size, 32 to 59 ms at laptop size; "Show tiles" in the same runs 15 and 35 to 46 ms. The first step after a pause: about 60 to 150 ms.
- Painted colours against the hours of each place: at most 9 of 3,449 points differ (at most 0.3 %), not looked at one by one.
- 24,538 towns worked out in 68 to 85 ms, the longest pause of the page 21 ms.

Checks: `ranges_and_towns_check.js` 64 of 64; known towns 24, several places 16, start map 22, slider and note 27 passed on 93c1e8db, one commit earlier. The speeds above were measured before the move to 1b816bc2.

Not tested: Firefox, Safari, real phones, `pack_trial.py`.

Known limits:

- 477 towns have no number of people; their cell is empty.
- Zoomed out, a time is that of the large tile around the town and says "about". A few of these are some minutes behind when finer tiles arrive later (8 of 24,538 seen).
- Names are those of the map, which are English where it has them (Munich, Cologne).

# City nearby, first step: the size of the town

`city-nearby.jpg`; `city-nearby.bundle` holds the branch `city-nearby`: a merge of `claude/research-walks-tiles` at 0372de12 and `0001` on `claude/equal-countries-ui` at 1b816bc2, conflicts solved. `git fetch trials/towns-limits/city-nearby.bundle city-nearby`. The packed page has to be packed anew. Waiting for a word on the picture.

- **One two-handled slider** beside "Residents nearby", the same code and look: from open country over 500, 1,000 ... to 1 million people. Lower handle at 100,000: in or at a city. Upper handle at 50,000: small towns and open country, no city and no suburb.
- **Suburbs count as the city** when inhabited land leads there without a gap of more than about 1 km, and it is not too far out (0.7 of the radius the city would have at 1,000 people per km², and 1.5 km). 8,616 of 52,461 towns count as a larger city.
- **The card says why**, also on grey tiles, while the filter is on: "Bad Vilbel has grown together with Frankfurt: counts as a city of 650,000 people."
- **Data:** 227 KB with the first use. The names come from `alltowns.json` (607 KB) with the first tap while the filter is on.

| Spot | Counts as |
|---|---|
| Höchst, Bad Vilbel, Offenbach, Eschborn | Frankfurt |
| Saint-Denis, Versailles | Paris |
| Fürth | Nuremberg |
| Ludwigshafen (across the Rhine) | Mannheim |
| Hallstadt | Bamberg |
| Potsdam, Hanau, Bad Homburg, Ludwigsburg, Bamberg, Romrod | themselves |

**The Ruhr** does not become one: Essen, Duisburg, Dortmund, Bochum, Hagen and Recklinghausen stay cities of their own; Gelsenkirchen, Bottrop and Mülheim count as Essen, Oberhausen as Duisburg, Herne as Bochum, Witten as Dortmund. All of these are above 100,000 either way, except Witten.

Checks on the merged page, Chromium: `city_nearby_check.js` 50 of 50 (new), `ranges_and_towns_check.js` 64, `names_shared_check.js` 60, `residents_filter_check.js` 36, `when_check.js` 105. A step of the handle: 16 to 29 ms at phone size, 35 to 63 ms at laptop size.

Open: Neu-Isenburg counts with Dreieich, not Frankfurt (forest between). In the list of towns the column stays the town itself, so with the lower handle at 100,000 Bad Vilbel is listed with its own 36,000. Woods inside a town's circle count as the town. The words are not yet tested with fresh readers. Not tested: Firefox, Safari, real phones, `pack_trial.py`.
