# Exchange with the other sessions

Kept by the session "what browsers can do". Newest last.

| Date | With | What was exchanged | What came of it |
|---|---|---|---|
| 23 Dec 2026 | Tiles, memory, drawing | iPhones close pages at about 1.5 to 2 GB; layout of the WebGL 2 drawing, first figures, questions about their tile layout | answer open |
| 23 Dec 2026 | Timetables; storage format | the iPhone limit | answer open |
| 23 Dec 2026 | Walks and tiles | Sent: "timelines" format, helper and SIMD figures, two ideas: neighbouring tiles calculated on the union of their stations, and leaving out walks that can never win | The first idea is built there: natively about four times as fast, identical values (their figure). They sent a draft of a block format, about 23 instead of 60 bytes per tile |
| 23 Dec 2026 | Walks and tiles | To test together: their blocks on my helpers; their rows (minimum over row + walk, no branches) on the graphics processor | open |
| 23 Dec 2026 | Faster search | They sent: their tile step works on eight tiles at once, 1.7 to 3.8 times as fast on one thread (their figure); shares for helpers must be multiples of 8 | Helpers will be measured against that version |
| 23 Dec 2026 | Reader for all research sessions | They sent: phone figures for a timetable engine in WebAssembly (one author, single runs). Asked for: memory limits on iPhones, point drawing on weak Android phones, unpacking speed on phones | open |
| 23 Dec 2026 | Lead | First real phone | WebGL 2 drawing and helpers are to be built; WebGPU is left out |
| 23 Dec 2026 | Reader for all research sessions | They sent: no published measurement of millions of hexagons on a real phone; advice of deck.gl on numbers of items; an idea for tiles without stored places | Our own phone test stays the evidence |
| 23 Dec 2026 | Lead | A failed step of the full site check, back to "All connections" at phone size | Not caused by the last picture: already in the recorded run of 22 December, and the published page does the same. A phone holds one result in memory since the small tiles came |
| 23 Dec 2026 | Tiles, memory and drawing | They leave the drawing and the kept last picture to this session, and take the loading of the tiles; a piece of the region design is one cell with a few hundred to 85,000 tiles | Still to measure for them: putting in a piece of 20,000 tiles while the map moves |
| 23 Dec 2026 | Walks and tiles | Their block step shared out to 0 to 4 helpers | Every value agrees. Two helpers save 0.14-0.2 s and cost 152 MB: advice not to build them |
| 23 Dec 2026 | Lead | iPhone figures; what the loading of the tiles consists of | On the computer about one second without the download. The phone test now reports the parts |
| 23 Dec 2026 | Reader for all research sessions | iPhones: a reply in WebKit's bug tracker names a soft limit of about 1.5 GB per page (https://bugs.webkit.org/show_bug.cgi?id=277848); no phone figures for unpacking or for millions of points | Fits our one iPhone, which allowed somewhat more |

# Exchange with the other sessions (walks and tiles)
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
