# 7 to 12 places on a laptop: one pass that keeps each place's hours, then a quiet round

The code is in `web/` since commit 2f7a16a0, which stands on 02320d8b of the redesign. The engine is unchanged. The next section is the newest state; what follows it was measured with the first patch on d39322ee.

## On the newest state, with the list of towns

New design, laptop size, 12 places, Chromium. The first two columns: e9b2e200, two runs each, taken in turns. The last one: one run on 02320d8b. Seconds.

| | Live page | With the change | On 02320d8b |
|---|---|---|---|
| First colours | 3.4 to 3.6 | 3.5 to 3.7 | 3.7 |
| Opening | 38.3 to 38.9 | 20.9 to 21.9 | 22.8 |
| Another day | 23.5 to 24.3 | 12.8 to 14.2 | 12.7 |
| Other direction | 31.4 to 31.6 | 13.2 to 13.7 | 13.1 |
| Day back | 36.7 to 41.6 | 17.4 to 17.8 | 17.7 |
| First move, right after opening | 6.3 to 6.4 | 9.1 to 9.2 | 10.2 |
| Next two moves | 2.4 to 2.5, 1.4 to 1.8 | 3.1 to 5.1, 3.2 to 6.7 | 3.0, 7.4 |
| Moves 14 s after a change of day | 4.1, 1.9 to 2.5, 0.8 | 4.7 to 5.1, 4.5 to 6.8, 5.0 to 5.6 | 5.0, 5.8, 5.1 |
| Most memory with changes of day and direction, MB | 3,754 to 3,854 | 2,676 to 2,814 | 2,648 |
| Most memory in the whole run, MB | 3,754 to 3,854 | 3,614 to 3,616 | 3,624 |

- **The list of towns and the quiet round do not search at the same time.** The list goes first, the quiet round begins after it. Stations already searched are used for the towns.
- **Memory with the list open:** all towns at once took 4.3 to 4.4 GB on the live page after a rest, and 4.5 GB with the change. Now the towns come after the view, four regions at a time for each worker (`townsAtOnce`): 2.8 to 3.0 GB, all towns after 20 to 22 s instead of 19 s (one run each). One region at a time: 2.5 GB, 26 s. This holds from 7 places on; with fewer the list works as before.
- The value of every town is the same as on the live page (59,286 entries, two kinds of day).
- **8 places:** trips at two spots right; the list of towns right.
- **Firefox 162** (software drawing, on Linux): same values as the live page in the same Firefox at 1,862 tiles, with all hours of 12 places at 1,352 of them. Opening 24.5 to 26.7 s, live page 43.1 to 46.0 s. "More" comes to its end.
- Driven from outside by a test program, Firefox stood still for 95 s in about one opening of five, the live page as often. The search worker then hangs while it starts a helper. In an ordinary Firefox this did not happen in 48 openings (live page 40, with the change 8), so it comes from the driving.
- Checks passed on 02320d8b: many places, trips at a spot (12 and 8 places, now with a real tap), several places, story card (79 points, with 49 places), towns as a list (3 and 8 places), town rows (6 places), ranges and towns. With 3 places the trips, and the times together, passed on e9b2e200.
- **Moves before the quiet round:** they do go first, the round stands back. What makes them slower is the pass each of them needs; no cheap way was found.

Not tested: real computers and phones, Safari, mobile data, a slow line, 9 to 11 places.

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

## First version, without the quiet round

Measured earlier against be7a3dd3 on the quicker machine: opening 33.0 to 35.2 → 17.5 to 19.0 s, another day 24 → 12 s, other direction 32 → 12.5 s, memory 3,845 → 2,928 to 3,000 MB; but later moves 0.8 to 2.5 → 2.6 to 4.6 s and the way back 0.8 → 3 s. The quiet round is the answer to that.
