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

**Not to be merged before the owner has said yes to the pictures `town-size.jpg` and `time-to-city.jpg`.** `0003` (the size) and, on top of it, `0004` (the minutes) fit `claude/redesign-trial` at 4af623a8 (`git am`); the packed page has to be packed anew. Off by default: `#trials=1&newdesign=on&townsize=on`. While it is off nothing is loaded and nothing changes.

- **Words:** "Size of town or city · any size", then "100,000 or more", "20,000–100,000", "under 5,000", "open country only"; in the sentence and the legend "towns or cities of 100,000 people or more". Always one line, so the slider stays where it is.
- **Why not "Near a city of":** three simulated fresh readers (not visitors) were asked which of five spots stay coloured at 100,000 or more. "Near a city of": 2 readers, both 3 of 5 wrong, near taken as 10 to 20 km. "In or next to a city of": 2 readers, 2 of 5 wrong. "In a city of": 1 reader, all right. All three came up with the size by themselves. The present words follow from that; they have not been tested with readers themselves.
- **One two-handled slider** under "Which areas?", below "People within 1 km", the same look: from open country over 500, 1,000 ... to 1 million people. Lower handle at 100,000: in or at a city. Upper handle at 50,000: small towns and open country, no city and no suburb.
- **Suburbs count as the city** when inhabited land leads there without a gap of more than about 1 km, and it is not too far out (0.7 of the radius the city would have at 1,000 people per km², and 1.5 km). 8,616 of 52,461 towns count as a larger city.
- **The card says why**, also on grey tiles, while the filter is on: "Bad Vilbel has grown together with Frankfurt: counts as a city of 500,000–1 million people."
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

Checks: see the end.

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

A goal is the inner part of a city, 0.4 of the radius of its circle, so the minutes lead into the city and not only to its edge. A town that counts as a larger city is no goal of its own.

# How old the numbers of people are

They come from GeoNames, without a date; Frankfurt stands at 650,000. Compared with Wikidata (CC0, numbers dated 2018 or later, only those between 0.7 and 1.45 of ours, since others often mean the centre alone or the whole municipality) and with the residents of the page's own tiles, 24 December 2026:

- 6,395 of 12,848 cities from 3,000 people have such a dated number; 1,902 of those within the range differ by more than 10 %, 421 would change to another of the five sizes. Across all of them the middle is at no difference.
- **From 100,000 people:** 181 of 335 could be compared. 12 cities cross the border of 100,000: down Dos Hermanas, Ourense, Piatra Neamț, Satu Mare, Bath, Lincoln, Leeuwarden, Umeå; up Maribor, Olomouc, Halifax, Šiauliai. None in Germany, but not every German city had a dated number. The Hague crosses 500,000 upwards.
- **Taking the newer numbers everywhere is not clearly better:** of the 90 cities from 50,000 people that differ by more than 10 %, the residents of the tiles are nearer to the newer number in 35 and to ours in 55. That count leans towards ours, because the circle of a town is made with our number.
- **Counting the suburbs in** (tiles of the whole grown-together area) gives Frankfurt 987,000, Paris 8.3 million, Manchester 1.8 million, and would move 2,459 of 8,271 cities to another size: another filter, and numbers nobody knows.

So the sizes stay as they are, and the card names the step of the slider, which is all the filter goes by, instead of a number that looks exact.

# "Time to such a city", second step: trial `citynear`

`time-to-city.jpg`: within 30 minutes, over 45 minutes, phone. `#trials=1&newdesign=on&citynear=on` (shows the size too).

- **A second two-handled slider under the size**, set in with a line at its side: 5 to 120 minutes in steps of 5. Upper handle at 30: everything within 30 minutes of a city of the size above. Lower handle at 45: far from any.
- **While it is set the size says which cities are meant**, no longer where a tile has to lie, and its handles stop at the borders of the five sizes worked out. At rest ("off") the size counts for itself.
- **One sentence says what is shown:** "Shown: every city of 100,000 people or more and all within 30 min of one. Public transport by day; looks farther where bus times are missing." The words never move what stands below, or the slider under the finger.
- **The card**, also on grey tiles: "Nearest city of 100,000 people or more: 35–40 min by public transport".
- **Data:** the lists of `claude/research-regions` at c231507c, `trials/nearest-city/` (made for docs/ of 2830c51a; the checks below ran with those of 9714d05c, 1 to 48 tiles per size differ), cut by `prototype/near_city_files.mjs` into 125 files, 10.7 MB together. A visitor loads only the sizes chosen and the regions in view: 2 files for Frankfurt at 100,000 or more. `pack_all.sh` cuts them if that folder is there. They fit only the present tiles; other tiles or timetables need new lists.
- The additional trains of Paris and Lyon are not in the minutes; the page says only the general sentence on missing buses.

**Test of the words**, five simulated fresh readers (not visitors), five spots each, coloured or grey:

| | Readers | Right |
|---|---|---|
| "Near such a city · not used", size alone and within 30 min | 3 | 30 of 30 |
| "Time to such a city · off", with "Shown: …", also over 45 min | 2 | 30 of 30 |

They also found the handles for "far from any city". What stays odd to all five: both handles at the ends mean "off" here but "all" on the sliders above, so moving a handle in shows more, not less; and the size changes its job. The sentence "Shown: …" carried them. In the second test "too long where our timetables lack buses" was not understood; the present sentence came after it and was not tested.

# Checks

Chromium, phone and laptop size. On 4af623a8 with both patches, new design: `near_city_check.js` (new; the painted colours against the uncut lists) 34 of 34, `town_size_check.js` (new) 50 of 50, `ranges_and_towns_check.js` 64, `newdesign_check.js` at 1280 px 53, `trial_guide_check.js` on the phone 38. On 694acaad with both: `newdesign_check.js` at 390 px 61, `trial_guide_check.js` on the laptop 39. On 75171b1b with the size alone: `residents_filter_check.js` 36. With both trials off nothing of them is loaded. A step of the handle takes 20 to 60 ms, the first one up to 130.

Not tested: Firefox, Safari, real phones, `pack_all.sh` and `pack_trial.py` themselves, `0003` alone with its new card text.
