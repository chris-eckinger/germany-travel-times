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
| 23 Dec 2026 | Tiles, memory and drawing | A region without any value in long lists: cause and a one-line repair. Two savings of memory | The repair is in; the savings had been built there already in another way |
| 23 Dec 2026 | Walks and tiles | Whether their joined state a945bf6 has the repair; values and memory of that state | It has. Same values with 16 places; highest memory 1.58 GB with one place, 1.75 with three |
| 23 Dec 2026 | Lead | Is an iPhone worse off with the new page than with the one before? | No: 0.3 GB less at the peak in WebKit for Linux, see `trials/browser/memory/` |
| 23 Dec 2026 | Lead, walks and tiles, storage, timetables | Why the new page fails in WebKit | Not WebKit: our search helper mixed up two regions. Queue built, live the same evening; see `trials/browser/helper-order.md`. The storage session confirmed it on its own way |
| 23 Dec 2026 | Lead | Does the D-Ticket package run in WebKit? Does the net for a crashed page work? | Yes, 48 of 48 runs with Chromium's values; yes. One later run in 19 did not finish, unexplained |
| 23 Dec 2026 | Storage, tiles | Kept searches come back slowly in WebKit | Read once, unpack without Blob: 13-20 instead of 44-49 s, for up to 0.5 GB more at the peak |
| 24 Dec 2026 | Lead, walks and tiles | Checks in WebKit before three versions go live (9ecfc044, 00b2973c, 79a5f44a) | Nothing found that stops them. The version live before the first got stuck in 2 of 2 runs when changing the direction or the day, the cured one in none of 8 |
| 24 Dec 2026 | Interface | The five trial links in WebKit | 26 of 26 at phone size, 25 of 25 at laptop size |
| 24 Dec 2026 | Tiles | Its memory commits, joined with the newest page | 0.15 GB less at the peak, same values; about 1.4 GB with one place |
| 24 Dec 2026 | Lead, tiles | Our phone window was 1024 points wide, so our absolute memory figures were too high | Corrected in `trials/browser/memory/` |
| 24 Dec 2026 | Lead, tiles | What fills the memory before a search ends | At phone width the street map takes as much as our own page (0.3 GB each); about 0.25 GB of the figures come from the test bench. Leaner street map: about 35 MB at the peak, not worth it |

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
