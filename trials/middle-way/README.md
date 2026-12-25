# 7 to 12 places on a laptop: one pass that keeps each place's hours

A trial. `middle-way.patch` goes on the state of this folder's commit: `git apply trials/middle-way/middle-way.patch`, then pack the trial page. The engine is unchanged.

## What was there already

- The page searches several places in one search from 3 places on (laptops), and adds up the view in one pass from 5 on (phones from 3), up to 12. So 12 places had it already.
- That pass worked out the hours of every place at every tile, added them up and threw them away. Afterwards each place was searched again quietly, for the whole area, only to get those hours back. That second round took about half the time and most of the memory.

## What the patch does

- The pass hands the hours of each place to the page along with the sum.
- On laptops from 7 places on (`placesByPassAlone` in `web/settings.js`) the quiet second round falls away.
- What a card asks of a place's own search at one tile (trips, waiting) is searched when asked, for the stations of that tile alone and all places at once: about 2 s.
- Phones, 1 to 6 places, "arrive by" and the summits trial keep today's way.

## Times

New design, laptop size, 12 places, Chromium, seconds until everything is finished. Two runs of today's page, three of the new one, within the same hour.

| | Today | New |
|---|---|---|
| First colours | 3.2 to 3.5 | 2.9 to 3.1 |
| Opening | 33.0 to 35.2 | 17.5 to 19.0 |
| Another day | 24.2 to 24.8 | 12.0 to 12.2 |
| Other direction | 31.9 to 32.0 | 12.4 to 12.9 |
| Day back | 38.4 to 40.6 | 16.9 to 17.4 |
| Another weight | 0.6 | 0.5 |
| Moving to Fulda, the first move | 6.4 to 6.6 | 6.9 to 7.8 |
| Moving on to Husum | 2.4 to 2.5 | 4.1 to 4.6 |
| Moving on to Munich | 0.8 | 2.6 to 2.9 |
| Back to Fulda | 0.7 to 0.8 | 2.8 to 3.1 |
| Page at most, MB | 3,841 to 3,846 | 2,928 to 3,000 |

- Memory without tapping a spot: at most 2,525 MB (one run, with moves, "Longest trip", a slider and a change of direction).
- 7 places (one run each): opening 24.8 → 15.1 s, day 19.8 → 11.4, direction 24.7 → 12.7, day back 29.1 → 15.2; memory 3,014 → 2,288 MB.
- With 12 places the view itself, without the times of the single places, is finished about as soon as before; what comes sooner is everything that needs those times.
- "More": all parts there 9 to 13 s after the tap (10 to 19 s before, measured on another occasion).

## What gets worse

- **Moving the map to a new part** takes about 2 s longer, because nothing out of view has been searched in advance. The first colours there come after 0.7 to 0.9 s.
- **Coming back to a part seen before:** the colours are there after 0.7 s, the times of the single places only after 9 s in one run (1 s today).
- Memory stays above 2.5 GB when spots are tapped along the way.

## Checks

- Same values as today, none different: 2,537 tiles in each of two runs; and at five other moments (after moves, "Longest trip", another weight, the other direction) 1,828 to 1,860 tiles, with the 24 hours of all 12 places at 1,157 to 1,430 of them.
- The card with all 12 places and bars, the comparing line, the sliders, "Longest trip" and the box beside the mouse are there as today. With a slider set the picture is the same, pixel for pixel, at two views.
- Passed: `spot_trips_check.js` (12 places, up to four spots, 1,170 trips compared), `tight_change_check.js`; and with fewer places, which keep today's way, `several_places_check.js`, `ranges_and_towns_check.js`, `together_check.js`, `story_card_check.js`.
- No result: `week_list_check.js` and `lost_worker_check.js` ran out of the time given to them; `week_list_check.js` did so on today's page too. `range_slider_check.js` does not start as it was called, on today's page either.

## Not tested

Real computers and phones, Firefox, Safari, mobile data, a slow line, a lost worker with this way, 8 to 11 places.

## Next, if it is wanted

- Search the surroundings of the view quietly in advance, with a limit on memory: that would bring the moves back to today's times.
- Pack the hours of a part out of view instead of letting go of them, for the way back.
