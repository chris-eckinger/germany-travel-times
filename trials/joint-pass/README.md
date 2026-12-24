# Several places: what is in view in one pass

**Not released yet:** the final measurements and checks are still running. `joint-pass.patch` goes on 0db21335 (claude/equal-countries-ui): `git apply trials/joint-pass/joint-pass.patch`, then pack the trial page. The engine is unchanged.

## What it does

- **Today** the page finishes one place, also far out of view, before it begins the next.
- **New, on phones from 2 places and on laptops from 5:**
  1. The first place alone, for the view only, so that colours come as early as today.
  2. All places in one pass for the view.
  3. Each place by itself, quietly. When this is done, a new weight, "Longest trip" and the card with every place's time need no pass any more.
- **New, on laptops with 2 to 4 places:** the first place as above, then one search for all places at once that keeps each one's times.
- **Whatever the visitor does** stops the quiet part at once. On phones it also rests while the page is hidden.
- **On mobile data** the quiet part stays within the view and needs hardly any further download (0.3 MB in one run).
- **Laptops whose browser reports 4 GB of memory or less** keep today's way. Safari and Firefox report nothing. This rule is built in but not tested.
- **"Longest trip", "Short and fair", "Fairness %" and the summits** need each place's own times and do not use the pass.

The limits are `placesInOnePass`, `placesInOnePassOnPhones` and `placesPerJobOnPhones` in `web/settings.js`. They can still change with the final measurements.

## Faults found and repaired on the way

- **A change of direction in the middle of the pass, phone size, 5 places:** the page never finished. A pass for another direction, day or list now ends at once.
- **All places were packed at the same moment:** after a change of direction the first colours came 0.7 s late on laptop size with 5 places. They are now packed one after the other.
- **On mobile data** the status line stayed on "Calculating" although everything was there.

## Not tested

Firefox, Safari, real phones.
