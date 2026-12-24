# Third list of trials, by theme

Each link opens the trial page with one theme switched on. "Reset trials" at the end of the panel switches all off. Add the part after `#` to the address of the trial page.

| Theme | Part of the address | What to do | Question |
|---|---|---|---|
| How fairly do we meet? | `#trials=1&fairness=on&front=on&card=map` | Add two or three places. Look at the line on the map. Under "Show", change between "On average", "Longest trip", "Short and fair" and "Fairness %". On a laptop: tap several tiles | Do you see who travels longer on each side of the line? Does "Short and fair" show places you would all accept? Is the card in the way? |
| Choosing together | `#trials=1&marks=on&alone=on` | Add two or three places. Press one of the names above the colours, then "All". Tap two spots you like and mark them, then change the day | Is it clear whose times the map shows? Do the stars help you compare? |
| Two of you, side by side | `#trials=1&between=on&scale=on` | Add exactly two places and open the panel: "Towns between your two places", then "Your places at the same scale" | Do you find a town that suits both? Do you see which place reaches further? |
| Around a spot | `#trials=1&around=on&opening=closer&window=area&longwalk=on` | Add one place. Tap a spot, "The area around it". Then add a second place, choose "Best areas in detail", zoom in and press "Colours for this area". For a long walk: from Frankfurt (Main) tap Pittersberg east of Nuremberg | Does the map open close enough? Does the area say more than the single spot? Do the colours show more differences? Is it clear that the trip ends with a long walk? |
| The first visit | `#trials=1&example=on` | Take all places away, then "Show an example: Berlin" | Does the example tell you quicker what the page is for? |

In the page, but in no link, as there is an open question about it: `sights=on`, sights as stars with their times.

## For whoever publishes it

- The joined page is in `web/` and packed in `docs/trial/` on this branch. It holds the live state (79a5f44a), the interface step (099ef3f8) and the third list with `longwalk` (from the session on perception).
- Three files are new beside `main.js`: `two_axes.js`, `to_scale.js`, `heritage.json`.
- All trials are off by default.
- `third-list.patch` is the third list alone, for the two states joined.
- `third-list-check.js` tries every link by itself, all at once, none, and "Reset trials", at phone and laptop size. All as it should be (Chromium), also the checks of `fairness`, `window=area`, `card=map` and of each trial by itself. `longwalk` came last: with it link 4, all at once and its own check were run again, the others not.
- Not tried: other browsers, real phones, the second list's trials at the same time as the third's.
- What can be shared: links carry places and spots, never minutes; marks stay in the browser and are not in a saved picture. With `picture=on` (second list) beside "Best areas in detail", the saved picture showed exact minutes at up to 25 towns; from those a place outside the picture could be worked out. They are left out of the picture now (`picture.js`, tried with `picture-minutes.js`). The colours themselves still show roughly where a single place is.
- Known and not repaired: a picture saved in "Best areas in detail" has the normal colour scale under it, not the one of that view.
