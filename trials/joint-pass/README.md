# Several places: what is in view in one pass

`joint-pass.patch` goes on 423c4659 (claude/equal-countries-ui): `git apply trials/joint-pass/joint-pass.patch`, then pack the trial page. The engine is unchanged.

## What it does

- **Today** the page finishes one place, also far out of view, before it begins the next.
- **New, on phones from 3 places and on laptops from 5, up to where the long-list way begins:**
  1. The first place alone, for the view only, so that colours come about as early as today.
  2. All places in one pass for the view.
  3. Each place by itself, quietly. When this is done, a new weight, "Longest trip" and the card with every place's time need no pass any more.
- **New, on laptops with 3 or 4 places:** the first place as above, then one search for all places at once that keeps each one's times.
- **2 places** keep today's way. On phones the gain was 12 to 17 %, and the first colours of a visit came 2 s later. On laptops it was 11 % when opening and 1 % after a change of direction.
- **The region under the mouse** comes first in the quiet part, so that the box can name every place soon.
- **"One place alone"** and taking a place out: the search goes on with only the places that count.
- **On mobile data** the quiet part stays within the view.
- **Laptops that report 4 GB of memory or less** count as phones on this page already and get the phone version.
- **With a range slider set** there is no joint pass; the map stays grey until the times of that place are there, so it never shows colours the slider should have taken out.

The limits are `placesInOneSearch`, `placesInOnePass`, `placesInOnePassOnPhones` and `placesPerJobOnPhones` in `web/settings.js`.

## Times

Seconds until everything in view is finished, today → new, and the highest memory of the page. Chromium at phone and laptop size on the same machine, middle of the runs. Measured on the page as of 3f4ca01b, not again after the later merges.

| | Opening | Change of direction | Change of day | Memory, MB | Runs |
|---|---|---|---|---|---|
| Phone size, 3 places | 45.4 → 31.5 | 24.0 → 17.8 | 30.0 → 19.4 | 1,497 → 1,326 | 2 |
| Phone size, 4 places | 57.0 → 38.8 | 36.5 → 20.9 | 43.1 → 23.5 | 1,821 → 1,256 | 3 |
| Laptop, 3 places | 29.2 → 21.9 | 17.4 → 12.8 | 22.8 → 14.6 | 1,520 → 1,681 | 3 |
| Laptop, 5 places | 43.6 → 32.6 | 31.6 → 20.0 | 38.9 → 22.6 | 1,861 → 2,226 | 3 |
| Laptop, 8 places | 71.3 → 39.0 | 49.9 → 23.9 | 64.5 → 27.9 | 2,191 → 2,574 | 2 |

With 2 runs the higher one is given. The slowest run took up to 25 % longer than the fastest with today's page and up to 10 % longer with the new way.

First colours: between 0.5 s earlier and 0.1 s later than today when opening, between 1.7 s earlier and 0.2 s later after a change of direction or day.

## What gets worse

- **Out of view on phones:** everything, also what is out of view, is finished 2 to 6 s later than today with 3 or 4 places. A move of the map brings the new view first.
- **Memory on laptops:** 160 to 380 MB more at the highest point. Laptops end the search after 3 idle minutes.
- **What needs each place's own times comes after the view, no longer with it:**
  - Box beside the mouse, 5 places on a laptop (1 run): all places named after 24.7 s instead of 28.1 s when opening, 30.1 s instead of 29.8 s after a change of direction. While opening, today's box fills place by place from 7.5 s on; the new one shows the average from 17 s on and then all names at once.
  - The line "the longest trip changes here", 5 places on a laptop (1 run): 37 s instead of 30 s when opening, 43 s instead of 34 s after a change of direction.
  - The trial line "All there by 22:00": 4 s later on a phone with 3 places, 6 to 9 s earlier on a laptop with 5 (1 run each).
  - The trial "How many travel together?", asked right after opening (1 run each): 27 s instead of 6 s on a phone with 5 places, 19 s instead of 10 s on a laptop with 5, 46 s instead of 23 s with 12. Same answers.
  - A range slider: usable about 3 s after the view is finished on a laptop with 5 places, about 10 s on a phone with 4.
  - "Longest trip", pressed before the quiet part is done, laptop with 5 places (1 run): about 13 s instead of 2 s on a finished map.
  - "One place alone", pressed before the quiet part is done: about 8 s instead of 2 s on a finished map.

## Checks

On 423c4659:

- **Same minutes in the tiles as today, 0 different:** laptop with 5 places after a change of direction and with "Longest trip" (12,689 tiles), laptop with 8 places after a change of day (12,689), phone size with 3 places after a change of direction (8,489).
- **Passed:** the checks of the trials "suits", "second" and "together", the trial guide, several places, range slider, week of a list, kept region map, names in the picture and on paper, shared words, tight changes.
- **`same_tile_names_check.js`:** on the laptop it read the card before the single times were there; the patch lets it wait for them, and it passes. On phones it fails now and then because of its timing, also on the unchanged page (1 of 1 run there, 2 of 4 with the patch).

Only on earlier states of the page (31c45478): early moves, failed files, moving, failure of sets, laptop card, kept lists, "share", "company", "end". They passed. `stopped_search_check.js` (1 of 12) and `compare_check.js` failed there in the same way on the unchanged page.

## Newer commits of the page

The patch does **not** go on ecb0de86. The trial "ahead" there (the other direction worked out in advance) changes the same place in `web/regionmap.js`: the order of the searches. Both use the quiet time after the view, so it has to be decided who goes first; the single places of the direction shown should. This is not built.

## For whoever builds on it

After a pass the average of a tile is there before the times of the single places.

- What needs every place's time for the whole view: make `needsEachPlace` in the object `shown` (`web/main.js`) true. "Longest trip", "Whom does it suit best?" and the second meeting place do so.
- What needs the times of some places only: put their keys into `limitedKeys`. The range sliders do so.
- `regionMap.knowsTime(key, tile, orShown)` tells whether one place's time is known at a tile.
- `regionMap.timesComing()` tells whether single times in view are still on their way; `onChange("times")` comes when they are there. The line "the longest trip changes here" and the example of a trial wait for that.

## Not tested

Firefox, Safari, real phones. The peak in WebKit with 3, 4 and 6 places is still to be measured. The box beside the mouse was not timed with 3 places.
