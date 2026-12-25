# 7 to 12 places on a laptop: one pass that keeps each place's hours, then a quiet round

A trial. `middle-way.patch` goes on d39322ee: `git apply trials/middle-way/middle-way.patch`, then pack the trial page. The engine is unchanged.

## What was there already

- The page searches several places in one search from 3 places on (laptops), and adds up the view in one pass from 5 on (phones from 3), up to 12. So 12 places had it already.
- That pass worked out the hours of every place at every tile, added them up and threw them away. Afterwards each place was searched again for the whole area, and what needs single places waited for that.

## What the patch does

- The pass hands the hours of each place to the page along with the sum. On laptops from 7 places on (`placesByPassAlone` in `web/settings.js`) nothing in view waits for a second search.
- The second search follows as a **quiet round** (`quietRound`): it begins 1.5 s after everything is finished and has less under way at once. It stands back for moves, the tapped spot and "More", and goes on afterwards. Once it is through, moves and the way back are as quick as before.
- Times at the stations from a quiet round that a change of day or direction broke off are let go of. They had piled up to 675 MB.
- Phones, 1 to 6 places, "arrive by" and the summits trial keep today's way. On mobile data there is no quiet round.

## Times

New design, laptop size, 12 places, Chromium. Seconds until everything in view and every place's time is there. Two runs each, on one machine within about an hour; it was up to 1.5 times slower than in the first series below, for both pages.

| | Live page (d39322ee) | With the patch |
|---|---|---|
| First colours | 3.9 to 4.5 | 4.0 to 4.4 |
| Opening | 43.0 to 46.2 | 24.8 to 27.7 |
| Another day | 26.1 to 27.5 | 14.4 to 16.7 |
| Other direction | 34.9 to 36.3 | 13.9 to 15.8 |
| Day back | 47.0 to 48.1 | 19.5 to 20.0 |
| First move, right after opening | 7.4 to 7.7 | 10.8 to 11.1 |
| Next moves | 2.8, then 1.6 to 1.8 | 3.7 to 4.1, then 1.9 to 2.1 |
| Back to a part seen before | 0.8 to 1.1 | 0.9 to 1.2 |
| Moves 14 s after a change of day | 5.9 to 6.6, 2.5 to 2.7, 0.9 to 1.1 | 6.1 to 6.5, 7.7 to 8.4, 6.2 to 6.5 |
| Most memory with changes of day and direction, MB | 3,737 to 3,865 | 2,540 to 2,571 |
| Most memory in the whole run, MB | 3,737 to 3,865 | 3,171 to 3,318 |

Moves after 45 s of rest, so with the quiet round through (one run each, on the quicker machine, before the last memory change): 2.0 / 3.1 / 5.1 s after opening and 1.0 / 1.6 / 0.6 s after a change of day; live page 2.0 / 3.1 / 5.1 and 1.1 / 1.5 / 0.6 s.

- The quiet round takes 9 to 14 s on the quicker machine and about 17 to 22 s on the slower one.
- "More" right after a move, three spots, one run: the last visible answer after 10.7 to 13.1 s, live page 12.5 to 17.0 s.

## What gets worse

- Whoever moves the map while the quiet round is running waits for a pass each time: up to 6 s longer per move. The live page is at that moment often still busy with the change itself, which takes 10 to 28 s longer there.
- Such moves are also when memory is highest: 3.2 to 3.3 GB, above the 3.0 GB aimed at.
- The first colours of a new part came after 1.2 to 1.6 s in the slower hour (live page 1.3 to 1.9 s), and after 0.7 to 0.9 s in the quicker one, with the first version of the patch.

## Checks

- Same values as the live page, none different: 2,537 tiles in two runs of the final state, and 1,828 to 1,860 tiles at five other moments, with the 24 hours of all 12 places at 1,157 to 1,430 of them. With a slider set the picture is the same, pixel for pixel, at two views.
- `many_places_check.js` (new, 12 places): the first helper, the search or a tile worker can't be loaded or never arrives, the page finishes with the same values; the card's Friday, Saturday and Sunday are those of the map, hour by hour for each place.
- `story_card_check.js` passes on a laptop (79 points, with 49 places too).
- These don't tell anything about this patch: `lost_worker_check.js` expects the page in the folder itself and stops on the live page too; `week_list_check.js` found no rows with 8 places, and its run on the live page was not finished; `several_places_check.js` fails at the same four points on the live page.
- `spot_trips_check.js` asks without tapping a spot, and the page's card takes that question back when it redraws, so it fails with the quiet round. The way through the card works (times above). With 49 places it ran out of time.

## Not tested

Real computers and phones, Firefox, Safari, mobile data, a slow line, 8 to 11 places; 7 places only with the first version.

## First version, without the quiet round

Measured earlier against be7a3dd3 on the quicker machine: opening 33.0 to 35.2 → 17.5 to 19.0 s, another day 24 → 12 s, other direction 32 → 12.5 s, memory 3,845 → 2,928 to 3,000 MB; but later moves 0.8 to 2.5 → 2.6 to 4.6 s and the way back 0.8 → 3 s. The quiet round is the answer to that.
