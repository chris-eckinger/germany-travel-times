# "Arrive by" with more than three places: three at a time

`arrive-in-turns.patch` goes on `claude/research-walks-tiles`, commit 9f5465e1. It changes `web/regionmap.js` and adds `placesInTurn: 3` to `web/settings.js`. No data, and no value changes.

After a switch between leaving and "Arrive by", every part of the map was worked out for all places before the next part began. Now three places are worked out over the whole view, then the next three. Meanwhile the map shows the average of the places that are through, as it does when leaving is worked out. With up to three places, so on phones within the limit, nothing changes.

## Measured

Switching to "Arrive by", Chromium on a computer. One run each before; after the change also one run, except for 12 places "to": the range of 16 runs.

| Size, places, day, direction | Highest memory, MB | 90% coloured, s | Complete, s |
|---|---|---|---|
| Laptop, 6, Mon–Thu, to | 2235 → 2242 | 10.5 → 5.7 | 11.5 → 13.3 |
| Laptop, 6, Mon–Thu, from | 2005 → 1749 | 8.1 → 4.5 | 8.8 → 10.7 |
| Laptop, 6, Saturday, to | 2257 → 2284 | 5.7 → 5.7 | 34.1 → 32.6 |
| Laptop, 12, Mon–Thu, to | 3000 → 2462–2758 | 26.0 → 6.4–11.6 | 26.5 → 28.5–33.5 |
| Phone, 6, Mon–Thu, to | 1764 → 1895 | 15.9 → 8.0 | 16.0 → 17.9 |
| Phone, 3, Mon–Thu, to | 1230 → 1150 | 4.9 → 4.7 | 5.1 → 4.8 |

- **Early colours are the main gain.** Memory falls by about a tenth with 12 places, and hardly or not at all with 6.
- The first trial version reached 2.4 GB with 12 places, but the map stayed empty for 20 seconds.
- Smaller portions instead of turns: 2.6 GB as well, but no earlier colours.
- While it works, the page says "Working out the tiles in view…". It does not say how many places are in the average so far.

## Checked

- The values of all tiles in view, before and after: 727,851 with 12 places Mon–Thu "to", 306,424 with 6 places on Saturday "from", each for "Arrive by" and for leaving again. None different.
- An early version sometimes stopped at 9 of 12 places, because parts of the map that already had their finished values held up the queue. Mended; after that 16 runs with 12 places, each there and back, all complete.
- `when_check.js`: 108 passed, the same as without the patch. Its last step, with the start map, could not run in either: the test copy has no start map.
- Not tested: a real phone, Firefox, Safari, Friday and Sunday.

## Together with `trials/places-first`

Both use `goesBySteps` and `nextStep`. Joined, keep the lines of this state and only add:

- `let isInPortions = false;` and `const goesBySteps = () => isInPortions || isTurning || timeIs === "arriving";`
- in `look`: `if (isNarrowed) isInPortions = true;` after `isNarrowed = Boolean(first);`
- in `checkDone`: `isInPortions = false;` beside `isTurning = false;`
- the new `placesFirst` with its two sets.

Tried joined, one run each: slow line, laptop, 6 places 1.4 GB and 12 places 2.1 GB; "Arrive by" with 12 places 2.8 GB.
