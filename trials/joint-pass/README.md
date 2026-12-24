# Several places: what is in view in one pass

**Not released yet:** the final checks are still running. `joint-pass.patch` goes on 1b816bc2 (claude/equal-countries-ui): `git apply trials/joint-pass/joint-pass.patch`, then pack the trial page. The engine is unchanged.

## What it does

- **Today** the page finishes one place, also far out of view, before it begins the next.
- **New, on phones from 2 places and on laptops from 5, up to where the long-list way begins:**
  1. The first place alone, for the view only, so that colours come about as early as today.
  2. All places in one pass for the view.
  3. Each place by itself, quietly. When this is done, a new weight, "Longest trip" and the card with every place's time need no pass any more.
- **New, on laptops with 3 or 4 places:** the first place as above, then one search for all places at once that keeps each one's times.
- **Laptops with 2 places** keep today's way: the gain was 11 % when opening and 1 % after a change of direction.
- **The region under the mouse** comes first in the quiet part, so that the box can name every place soon.
- **"One place alone"** and taking a place out: the search goes on with only the places that count.
- **On mobile data** the quiet part stays within the view.
- **Laptops that report 4 GB of memory or less** count as phones on this page already and get the phone version.

The limits are `placesInOneSearch`, `placesInOnePass`, `placesInOnePassOnPhones` and `placesPerJobOnPhones` in `web/settings.js`.

## For whoever builds on it

After a pass the average of a tile is there before the times of the single places.

- What needs every place's time for the whole view: make `needsEachPlace` in the object `shown` (`web/main.js`) true.
- `regionMap.knowsTime(key, tile, orShown)` tells whether one place's time is known at a tile.
- `regionMap.timesComing()` tells whether single times in view are still on their way; `onChange("times")` comes when they are there. The line "the longest trip changes here" waits for that.

## Not tested

Firefox, Safari, real phones.
