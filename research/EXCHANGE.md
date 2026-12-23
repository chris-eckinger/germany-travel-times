# Exchange with the other research sessions

What was passed between the storage format and the others, and what came of it. Newest first within each part.

| Idea or question | From | Answer or test | Outcome |
|---|---|---|---|
| Unpack the prototype's tile files faster | storage format, for the tiles session | `trials/tile-regions`: 2.7 times as fast, walks all equal, 8 tile middles off by 1 cm | handed over |
| Smaller tile files | storage format, on a question of the lead | on the prototype only 2% more; for today's page `engine/TILE-FILE.md`: 175.7 to 76.5 MB for all countries, same tiles bit for bit, Germany's ready in 6 instead of 12 s at 50 Mbit/s on a slowed processor | built, then set aside: the joined page comes first |
| Regions as files of their own, trips cut at the border, values handed over at crossing points | timetables session | built and compared (`trials/regions`): 22% smaller, same values, but search 27 to 33% slower inside regions | its files stay |
| Store each footpath once | storage format, for the timetables session | 0.9 MB of 12.06 MB less | built by the timetables session: 9.5 to 8.6 MB for a weekday, 17 countries |
| Has a compact timetable been searched directly; is reading rides out of order in short windows known? | storage format, for the reader | no exact match for the first; the second is a known principle | notes corrected: no longer called new |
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
