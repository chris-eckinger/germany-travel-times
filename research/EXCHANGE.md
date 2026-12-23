# Exchange with the other research sessions

What was passed between the storage format and the others, and what came of it. Newest first within each part.

| Idea or question | From | Answer or test | Outcome |
|---|---|---|---|
| Unpack the prototype's tile files faster | storage format, for the tiles session | `trials/tile-regions`: 2.7 times as fast, walks all equal, 8 tile middles off by 1 cm | handed over |
| Smaller tile files | storage format, on a question of the lead | on the prototype only 2% more; for today's page `engine/TILE-FILE.md`: 175.7 to 76.5 MB for all countries, same tiles bit for bit, Germany's ready in 6 instead of 12 s at 50 Mbit/s on a slowed processor | built, then set aside: the joined page comes first |
| Regions as files of their own, trips cut at the border, values handed over at crossing points | timetables session | built and compared (`trials/regions`): 22% smaller, same values, but search 27 to 33% slower inside regions | its files stay |
| Store each footpath once | storage format, for the timetables session | 0.9 MB of 12.06 MB less | built by the timetables session: 9.5 to 8.6 MB for a weekday, 17 countries |
| `stations-map.bin` as steps instead of numbers | storage format, for the tiles session | 31 KB instead of 2.19 MB, same numbers, older files still read | handed over |
| Keep finished searches between visits | tiles session and lead | `web/keptsearches.js`, connected in `web/regionmap.js`: half the time or less on a second visit, same minutes in every tile | handed over |
| Several places in one pass over the prepared rides | faster search | the window order suits it, because a trip's own rides stay in order. Its own figures: at first 1.9 to 2.2 times as fast with 8 places inside one region; later on the real region files (29 regions, 16 places) 25.7 to 15.1 s for searches to the places and 19.8 to 12.2 s from them | regions keep the sorted ride table, so its pass over that table is the one to use |
| Marking rides that never bring a useful change | faster search | only 17% of rides ever had one with 32 places, but which ones depends on the place | not used |
| Many exact searches inside one region, for the shared table | regions and shared table | the prototype's own region reader is faster and serves | settled |

## Walks and tiles

| Idea or fact | From | Answer | What came of it |
|---|---|---|---|
| Work out a block of tiles on the union of its stations | browser technology, and found here independently | same idea; form agreed: blocks of up to 128 tiles, 1-byte station numbers, each block calculable alone | built: `engine/walks.c` |
| Leave out walks that can never win | browser technology | counted: 15 of 10.83 million in Germany | dropped |
| Helpers that share the tiles between them (three helpers: 0.9 instead of 2.6 s with the old step) | browser technology | fits: a share is a range of blocks | tested together by the browser session: at best about 0.14 s less for 152 MB; dropped |
| Number lists start at multiples of 4 bytes, closing entry behind the last block | browser technology | only needed for helpers | withdrawn with them |
| Would 128 be too many for a block, as with road searches (best 32 to 64)? | reader | measured 32, 64, 128 in Germany and thinly served northern Sweden | 128 stays |
| Fewer stops per cell loses about 4% of journeys in a published planner | reader | agrees with the tolerance measured here (0.6 to 1.1% of values differ) | lists stay complete |
| Test 500 m against 1,000 and 2,000 m between stops | reader | belongs to the search and the data, not to this step | passed on in the report |
| All edge cases and all countries before going live | lead | done | found that D-Ticket lists hold walks above 18.2 hours; fixed |
| `evaluate_tiles` with eight tiles at a time | faster search | compared in one program: blocks of 128 are 1.5 to 3.3 times as fast; its author calls the common axis the better idea | blocks go in; one form only |
| Hand over the stations' connections already sorted | asked by this session, offered by faster search for lists of places | preparing them takes 19 to 34% of the step | tried by faster search: the gain is mostly eaten up by writing the lists; dropped |
| Must work without a timetable in the engine, and on thin tile lists | tiles in the page | both tested, see the note | fits the region design |
| Recount second by second against the new step; two checks read the station lists in an old layout | faster search | corrected checks taken over, recount added | 589,488 values, 0 different |
| A browser without SIMD must get a plain sentence | lead | built in, with a check | done |
| More walks at once in the innermost loop; smaller lists; earlier publications | reader | its measurements and reading taken over into the note | no gain, not worth it, none found |
| The tile lists hold points nobody can board at, and sometimes a minor station instead of the main one | reader | a matter of the data, not of this step; the step takes up to 255 stations per tile, so 18% more entries fit | with the lead, undecided |
| With every country only one engine runs, whatever the device; let the limit follow the reported memory, the first place must not get slower | lead | built in: up to 6 engines, two load at once, the others after the first colours in view | on 4 cores three places 20.0 -> 15.7 s, seven 33.2 -> 22.9 s, first place unchanged |
| One engine per place from three places on, where cores and memory allow | lead | built in as a trial with two variants (the third engine after the first colours, or all at once), both in the speed test | on 4 cores that pretended to be 12, one run: 20.1 -> 19.1 s with either; for the owner's laptop to decide |

## 23 December, afternoon: second builder of the new page

| Idea | From | What came of it |
|---|---|---|
| Tiles that arrive before they were asked for were thrown away | perception (8aa8ab1) | in: eea6fa9 |
| A place's station times put together about nine times over | perception (c54d6d1) | in: 0194d30, joined with the workers' rest and the giving back of memory from the tiles session |
| Small files of the first place fetched once the map stands | perception (3e50389) | in: bf7f998 |
| Load the landing place when a jump begins | games and film (5fc8117) | in: b799bea, with the exact end view, also for zooming around a point |
| Keep the times of fewer regions | own | in: 2541aee; 40 instead of 150 |
| Wait only for the stations that are walked to | perception (692af39) | in: f509c52. A place added after a rest, first colours: Frankfurt 1.34 -> 1.07 s, Hessen 1.67 -> 1.46 s (3 runs each); wide view with 5 places no clear gain |
| Fewer stations per kept region, so 40 may be too few | perception | right: 5 places 10.7 s with 40, 10.0 with 80, 9.6 with 150 (3 runs each, scatter about 1 s); 80 chosen, about 50 MB less than 150 with 5 places |
| Long lists | tiles session (ed997de) | built there already, so not built a second time here |

Measured in Chromium without a window, 4 cores, 14 countries of the trial, 7a74967 against ed997de; middle (least to most):

| | before | after |
|---|---|---|
| 5 places, all in view | 12.2 s (10.8-13.3) | 10.8 s (10.2-11.0), 3 runs |
| 12 places, all in view | 28.2 and 30.3 s | 21.9 and 23.5 s, 2 runs |
| 12 places, first colours | 3.35 and 3.45 s | 3.54 and 3.91 s, 2 runs |
| 12 places, memory of the page | 1.50 GB | 1.41 GB |
| Jumps, complete after landing (one place) | about 370 ms | 0 ms (12 movements; zooming out to the least zoom 405-417 instead of 818-825) |

Same values: 1 place (from and to), 3 at phone size, 5 and 12; after the workers' rest, moved while resting, after a place was removed.
The landing and the phone times were measured before the merge with ed997de. Not tested: lists above 12 places (their
search came later), Firefox and Safari, real devices.
On this branch web/ is the new page as in 7a74967. Merge that commit, not the branch: the branch lacks later changes of the published web/.
