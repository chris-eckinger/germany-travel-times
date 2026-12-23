# Exchange with the other sessions (walks and tiles)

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
