# Third list of trials, by theme

Each link opens the trial page with one theme switched on. "Reset trials" at the end of the panel switches all off. Add the part after `#` to the address of the trial page.

| Theme | Part of the address | What to do | Question |
|---|---|---|---|
| Fair for everybody | `#trials=1&fairness=on` | Add two or three places. Under "Show", change between "On average", "Longest trip", "Short and fair" and "Fairness %" | Does "Short and fair" show places you would all accept? |
| Choosing together | `#trials=1&marks=on&alone=on` | Add two or three places. Press one of the names above the colours, then "All". Tap two spots you like and mark them, then change the day | Is it clear whose times the map shows? Do the stars help you compare? |
| Two of you, side by side | `#trials=1&between=on&scale=on` | Add exactly two places and open the panel: "Towns between your two places", then "Your places at the same scale" | Do you find a town that suits both? Do you see which place reaches further? |
| Around a spot | `#trials=1&around=on&opening=closer` | Add one place. Tap a spot, "The area around it" | Does the map open close enough? Does the area say more than the single spot? |
| The first visit | `#trials=1&example=on` | Take all places away, then "Show an example: Berlin" | Does the example tell you quicker what the page is for? |

In the patch, but in no link, as there is an open question about it: `sights=on`, sights as stars with their times.

`fairness` is not in this patch: it comes with the page itself (interface session).

## For whoever joins it

- `third-list.patch` holds all eight trials for the interface state 4ab0d4b7, sources in `web/`. Preliminary: it will be made anew for the final commit of the running step. A trial run on 56b66084 went through as well, with the same result of the check.
- It adds three files that belong beside `main.js` in the published page: `two_axes.js`, `to_scale.js`, `heritage.json`. `towns.json` is there already and is the same.
- All eight are off by default. The order in the panel is that of the list.
- `third-list-check.js`: every link by itself, all eight at once, none, and "Reset trials", at phone and laptop size (Chromium): all as it should be, no script errors.
- Joining brought out one fault in the example, now repaired: whoever starts at the very spot of the example could not make it their own place.
- With all eight on, the card has four buttons below each other on a phone. In the five links there are two at most beside the blue one.
