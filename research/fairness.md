# Fairness for several places (trial, 23 December 2026)

Try it with `#trials=1&fairness=on` and two or more places. Pictures: [phone](fairness/phone.jpg), [laptop](fairness/laptop.jpg) (own screenshots; map data © OpenStreetMap contributors).

## What it shows

- **Fairness in per cent** = 100 × (1 − Gini coefficient) of the places' average times, by weight. In the card of a tile, and as a map of its own. It says only how equal the trips are, not how long: equally far for all is 100%.
- **"Short and fair"**, in minutes = average × (1 + Gini coefficient). Put differently: pick two places at random (the same one may come up twice) and take the longer of their two trips; this is what that comes to on average. The map uses the normal colours for it.

Example: 4 h 48, 3 h 17 and 59 min have an average of 3 h 01, a fairness of 72% and count as 3 h 52.

Hamburg, Berlin, Köln and München with equal weights, Monday to Thursday, 6 to 20 h:

| Best tile by | Where | Average | Fairness | Counts as |
|---|---|---|---|---|
| average | Berlin | 3 h 12 | 60% | 4 h 29 |
| short and fair | Fulda | 3 h 26 | 95% | 3 h 36 |
| longest trip | Fulda | 3 h 26 | 95% | 3 h 36 |
| fairness alone | an island in the North Sea | 21 h 42 | 100% | 21 h 42 |

## Good to know when reading the per cent

- The lowest possible value depends on the number of places: 50% for two with equal weights, 25% for four. So the numbers of two groups of different size cannot be compared.
- The numbers sound high. For the four cities, half of the residents of Germany live where it is 77 to 85%. The six readers below saw 78% beside trips of 1 h 40 and 4 h 55, and most of them were surprised. The steps of the scale are finer at the top for that reason (60, 70, 80, 85, 90, 95%).
- A tile from which one place cannot be reached within 24 hours has no fairness; the card says so.

## Colours

White to dark teal, darkest where it is fairest. At the strength of the map, the smallest difference between two steps is 9.3 in normal vision and at least 8.5 in simulated red-blind, green-blind and blue-blind vision. In normal vision every step is at least 17 away from every travel-time colour. For colour-blind readers single steps do come close to travel-time colours (4 at the least); there the title, the scale in per cent and the order from light to dark have to tell the maps apart. Tiles beyond 24 hours keep the brown of the normal map.

## Words, tried on readers

Six readers, each a fresh language-model helper and **not a person**, saw only phone pictures and were told nothing about the purpose.

| Shown | What happened | Now |
|---|---|---|
| Button "Fair to all" | two of the first three took it for much the same as "Fairness %" | "Short and fair", proposed by two of them; the next two told the buttons apart before pressing |
| "3 h 40 fair to all" | taken for a real trip | average first, then "counts as 3 h 40, as trips are unequal" |
| "with 40 min extra for unequal trips" | sounds like 40 minutes more on the way | "a penalty where some travel much longer than others"; the last reader saw that nobody travels it |
| "100%: … It can still be far." | understood; without it dark would have meant "go here" | kept |

Still open: nobody could say what the 78% is a share of, and that lower is better in "Short and fair" had to be guessed.

## Limits

- **Up to 12 places on laptops and 6 on phones** with Germany alone: the page holds each place's own times only up to there. Memory sets a second limit, 165 and 85 MB. **With the 18 countries of that day on (5 million tiles; now there are 20) a laptop comes down to 4 places.** Above the limit neither the switch nor the fairness appears; "Longest trip" has the same limit. The phone in the test showed Germany alone.
- **Ready-made lists** arrive as sums. A list within the limit offers the switch once a tile has been tapped and its places have been calculated (20 s for eight places here).
- **49 places** would need 635 MB the way the times are kept now (2 bytes for each tile, place and each of four parts of the day), 159 MB with one number per place for "Overall" only, about 80 MB if that is rounded to one byte. Ready-made lists would also need every place's times as files. The calculation would take 3 to 4 seconds per change here instead of 0.7 s for 12 places; it could run beside the page. Not tried.

## Checks

- All 1,619,098 German tiles against a separate calculation by pairs, four cities, one with weight 2, "Overall" and "Evening": largest difference 0.004 min and 0.001 percentage points; the same 132 tiles without a value.
- `node checks/site/fairness_check.js` (1 to 2 minutes): both sizes, words, colours, values, another weight, another part of the day, switching off.
- Speed: the calculation takes 0.17 s for four places and 0.7 s for twelve. After a change of a weight the new map stood no later than the average does today (several seconds, because the page works out its sums anew); after a change of the part of the day in about 0.4 s.
- Not tried: a real phone.

The calculation is in `web/fairness.js`, which uses nothing else of the page: `fairnessOf(times, weights)` and `fairToAllOf(times, weights)`.
