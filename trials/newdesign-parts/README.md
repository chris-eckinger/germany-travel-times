# Four parts for the new design

25 December 2026, built on `claude/redesign-trial` 41453ac9. All regular parts of the new design, no switches. The old design stays as it was.

## To take it over

    git fetch origin claude/ideas-astro-physics claude/research-regions
    git merge b1f418e5                                      # only the five commits below, none of the ideas and trials of this branch
    git checkout 45cab763 -- trials/nearest-city      # the minutes to the nearest city, 9 MB; pack_all.sh needs them
    bash prototype/pack_all.sh …                      # packs the page; without trials/nearest-city it leaves the minutes out

| Commit | Part |
|---|---|
| f9d45f9c | "Near a city of" |
| 0f9e9ae5 | Night colours |
| c6411b65 | "Poster or 3D print" behind "⋯", with the paper ring |
| e79a1732 | "Open in Google Maps" in the card |
| b1f418e5 | Circles of the towns from the list of 59,286 towns |

`docs/trial` is untouched: it wants packing. b1f418e5 also brings `alltowns.json` and `homes.mjs` exactly as on `claude/equal-countries-ui` (987eee4a), and one `all_towns.py` that writes list and circles together. **Where the two branches meet in `all_towns.py`, keep this one.** List and circles only fit as a pair.

## What to know

- **Near a city of.** The time slider rests with both handles on the left, "In the city itself"; moving the right one widens. It can be moved once a size is chosen, and only for sizes from 5,000. Whoever lives in the city itself counts as 0 minutes, so a longer time never shows less. Below 100,000 the words say "town". The minutes were worked out with the circles of the older list (52,461 towns); a town new in the list has none of its own yet.
- **Night.** Follows the device, also while the page is open. Tiles keep their colours. `nightstyle.js` is loaded only at night. The button "Print", Ctrl+P and "Save as picture" switch to the map by day for a moment. **Printing from the browser's own menu cannot wait for that:** the sheet is light, but the map on it can be dark.
- **Poster or 3D print.** Loaded only when pressed, made in the browser. All filters count. It says so when it does not apply: no place yet, a comparison, a second meeting place, "whom does it suit best". The button stands beside "Print"; the row behind "⋯" can take it from there (`page.takeAway` in `newdesign.js`).
- **Google Maps.** A plain link, new tab, no referrer. With one place just the link; with several a list beside it says from or to whom. One line below: "Single trips, not this map's average. Google then sees both spots." The planner stands in one place: `tripPlanner` in `settings.js`. `privacy.html` names it; the legal basis is left to fill in, as for the other services there.

## What it adds to the site

| | MB |
|---|---|
| Minutes to a city, 125 files (a visitor loads only those of the size and the area in view) | 10.7 |
| `townareas.json` (0.24 packed), loaded with the filter | 0.8 |
| `alltowns.json`, larger than before | 0.2 |
| Program files | under 0.1 |
| **Together** | **about 11.8** |

## Checked

In Chromium at phone and laptop size: `near_city_check` 36 of 36, `town_size_check` 50 of 50, `night_check` 42 of 42, `takeaway_check` all 20, `planner_check` 40 of 40, `newdesign_check` 61 at 390 px and 53 at 1280 px, `ranges_and_towns_check` 66, `residents_filter_check` 36, `printing_check` all. `newdesign_check`, `printing_check` and `takeaway_check` ran before the new circles came in.

`trial_guide_check` (phone) stops at "a link with show=1 plays the example by itself". The page before these changes fails there in the same way.

Not tried: Firefox, Safari, real phones, a real printer or 3D printer, the pack script as a whole, Google's own page (the check cuts it off).

![Phone at night: when, card, first visit, more, poster](phone-night-and-poster.jpg)
![Laptop at night: near a city](laptop-night-near-a-city.jpg)
![Poster with a filter, and the link to Google Maps](poster-and-google-maps.jpg)
