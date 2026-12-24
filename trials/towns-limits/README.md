# A slider for each place, and the list of towns

**In `claude/equal-countries-ui` since 62c673a5, repairs `0001` and `0002` included.**

- `0001`: the legend named a place with its house number while two sliders were set; it is printed too.
- `0002`: after a jump of the map with a place's slider set, the page could stay at "Working out the tiles in view" for good. Seen in about half of the runs of `city_nearby_check.js`, with the residents filter in use before; none in 6 runs with the repair. It could not be brought about on the interface branch alone, but the cause is in the code there.

- **A slider for each place** (`slider-per-place.jpg`): with 2 to 12 places (6 on phones) one button, closed at first, opens a slim line under each name. Closed it says how many are set ("One slider for each place · 2 set"), and they keep working. A tile keeps its colour only if it passes "Show tiles" and every place's own range. Longer lists say why there are none. Old "at most" values become the upper handle.
- **List of towns** (`list-of-towns.jpg`): every town from 500 people whose tile is coloured on the map in view, no other rule. Quickest first, copy for a spreadsheet. `alltowns.json` has 52,938 places and is 607 KB to load, once, when somebody opens the list.

- **Town centre:** the note over the list says that the time is that to the town centre. The points were checked: of 22,189 towns from 2,000 people half have at least 89 % as many people within 1 km as their most lived-in spot. That spot itself is no better rule: it lies 5 km from the centre of London and Berlin. Only 205 points where hardly anybody lives (Salzgitter, Villingen-Schwenningen) were moved there. Celle's point is fine; its station is simply not in the centre.
- **Nothing fits:** the hint on the map, "Nothing here passes all your sliders. Show all", also covers these sliders.

Measured in Chromium on a server, not on a real phone:

- One step of a place's handle: about 16 ms at phone size, 32 to 59 ms at laptop size; "Show tiles" in the same runs 15 and 35 to 46 ms. The first step after a pause: about 60 to 150 ms.
- Painted colours against the hours of each place: at most 9 of 3,449 points differ (at most 0.3 %), not looked at one by one.
- 24,538 towns worked out in 68 to 85 ms, the longest pause of the page 21 ms.

Checks: `ranges_and_towns_check.js` 64 of 64; known towns 24, several places 16, start map 22, slider and note 27 passed on an earlier state, 93c1e8db. The speeds above were measured before that.

Not tested: Firefox, Safari, real phones, `pack_trial.py`.

Known limits:

- 477 towns have no number of people; their cell is empty.
- Zoomed out, a time is that of the large tile around the town and says "about". A few of these are some minutes behind when finer tiles arrive later (8 of 24,538 seen).
- Names are those of the map, which are English where it has them (Munich, Cologne).

# "Size of town or city", first step: trial `townsize`

**Not to be merged before the owner has said yes to the picture `town-size.jpg`.** `0003` fits `claude/redesign-trial` at 694acaad (`git am`); the packed page has to be packed anew. Off by default: `#trials=1&newdesign=on&townsize=on`. While it is off nothing is loaded and nothing changes.

- **Words:** "Size of town or city · any size", then "100,000 or more", "20,000–100,000", "under 5,000", "open country only"; in the sentence and the legend "towns or cities of 100,000 people or more". Always one line, so the slider stays where it is.
- **Why not "Near a city of":** three simulated fresh readers (not visitors) were asked which of five spots stay coloured at 100,000 or more. "Near a city of": 2 readers, both 3 of 5 wrong, near taken as 10 to 20 km. "In or next to a city of": 2 readers, 2 of 5 wrong. "In a city of": 1 reader, all right. All three came up with the size by themselves. The present words follow from that; they have not been tested with readers themselves.
- **One two-handled slider** under "Which areas?", below "People within 1 km", the same look: from open country over 500, 1,000 ... to 1 million people. Lower handle at 100,000: in or at a city. Upper handle at 50,000: small towns and open country, no city and no suburb.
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

Checks, Chromium: `town_size_check.js` (new) 50 of 50 in the old and in the new design, phone and laptop; in the new design once more on 694acaad. On 75171b1b with the patch also `newdesign_check.js` 53 and 61, `ranges_and_towns_check.js` 64, `residents_filter_check.js` 36, `trial_guide_check.js` 38 and 37. A step of the handle at laptop size: 23 to 60 ms.

Open: Neu-Isenburg counts with Dreieich, not Frankfurt (forest between). In the list of towns the column stays the town itself, so with the lower handle at 100,000 Bad Vilbel is listed with its own 36,000. Woods inside a town's circle count as the town. Not tested: Firefox, Safari, real phones, `pack_trial.py`.

# Second step: minutes to the nearest city, prepared

`prototype/city_goals.mjs` (in `0003`) writes the goals per band of city sizes, one H3 id per line, in about 5 seconds. `city-goals.tar.gz` holds the five lists, made from the new data (docs/ of 5c4d0a52, regions built with 5c9a2152; the same as with the tiles before):

| Band | Cities | Goal tiles |
|---|---|---|
| 5,000 to 20,000 | 6,111 | 84,103 |
| 20,000 to 50,000 | 1,404 | 58,154 |
| 50,000 to 100,000 | 421 | 33,910 |
| 100,000 to 500,000 | 289 | 48,871 |
| 500,000 or more | 46 | 24,450 |

A goal is the inner part of a city, 0.4 of the radius of its circle, so the minutes lead into the city and not only to its edge. A town that counts as a larger city is no goal of its own. The minutes are there: `claude/research-regions` at 9714d05c, `trials/nearest-city/`, one plain list per band. Not built yet: cutting them by region, the second slider, its words. The page would have to say that places can look farther from a city than they are where buses, or the additional trains of Paris and Lyon, are missing.
