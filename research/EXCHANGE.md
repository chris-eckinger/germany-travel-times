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
| 24 Dec 2026 | Lead, walks and tiles | The third list and 53ce9620 in WebKit | Same values, links right after a repair of the packing; nothing that stops it |
| 24 Dec 2026 | Lead, storage, walks and tiles | Files that fail once left the page without a street map or without a map at all | Asked for again; joined with the storage and memory steps and the repair for a silent storage in 4139cd7c, see `trials/browser/slow-start/` |
| 24 Dec 2026 | Interface | Translating browsers, the map in words and by arrow keys, phones held sideways, contrast, larger legend | Three patches with checks in `trials/browser/for-everyone/` |
| 23 Dec 2026 | Tiles | Far tiles in a small form (719cb41) and their own start of the quiet layer; mine for the same purpose | Theirs taken, mine dropped. 1880fc5 (less memory on phones) left out of the launch: going back to a view got slow |
| 23 Dec 2026 | Browser; interface; perception | The freed block in long lists, the search that hung after another kind of day, a place chosen in the first moments | Browser's repair in; one shared start of the search cures the other two (astronomy: 0 of 6 blank in its forced test) |
| 23 Dec 2026 | Additional sets | Their patch for Paris and Lyon, made anew for the common state | In the launch state 527a2ae1 |
| 23 Dec 2026 | Timetables | They withdrew the first region files (coaches on their third day) and made them again. I reported differences that did not exist: my copy of today's page had loaded only France | Withdrawn and repeated with all countries: six cases, 0 different. Today's page must have every country switched on before one compares |
| 23 Dec 2026 | Publishing builder | launch.py takes the folder of pack_trial.py; my own way of packing for the root address | Mine dropped; launch check 21 of 21, laptop and phone size |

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

## 23 December, evening: "D-Ticket only", the helpers' queue, quicker first colours

| from | what came of it |
|---|---|
| timetables, additional sets | The first region files of Paris and Lyon ignored the ticket. Found by comparing with the full search (186,567 of 196,786 tiles wrong to Paris on a Friday), repaired by them, no difference since. |
| browser session | The page stopped in Safari because two jobs of a helper could overlap. The engine and the loader were unchanged between the last good and the first bad state, which ruled them out. Their queue is in. It costs about 1 s of 36 s at 4 Mbit/s: a waiting job starts its download only in its turn. |
| tester | Kept calculations were deleted at every visit, because the page lies at / and its program in page/. The address now comes from the program's own place. |
| perception | First colours after 36.5 s instead of 75.4 s at 4 Mbit/s (2 runs each) and 9.4 s instead of 27.8 s at 10 Mbit/s (1 run each); phone size, a place tapped 8 s after opening. Nothing gained on a fast line. Their own figures are better (15 s instead of 43 s); in their measurement the street map came past the slow line, in this one only what the page's own server sends is slowed as well, so the difference is not explained. |
| tiles | The map could stay unfinished after quick switching; their check fails 9 of 10 times without the cure and passes with it. |
| astronomy, games and film, reading maps, interface | Twelve trials side by side, all off. One fault found by the reading session: the class of the summits had no size in the memory count, so every fine tile out of view was thrown away. |
| storage, search sessions | Repair 6dc92e8b (no provisional sums when a list grows during a search) and the joined patch for long lists. Rebuilt case for the repair: 0 instead of up to 150 of 157 groups wrong. The patch cures the hang of a long list after To and From are pressed quickly: 36 to 44 s instead of never. |
| tester | That hang needs one press of To and From only, on the public page too. Their check `list_moves_check.js` finished 3 of 3 times on the new state. |
| regions | Three patches (2a41800c) joined for the step with the new timetables; on their machine the whole view came after 5.5 s instead of 7.6 s at computer size, no gain on phones. |
| regions, perception, tiles | "Stopped" after a quick move: found by three sessions on their own, 11 of 12 quick moves on 19bdc606. Cured in 9ecfc044 together with the regions that WebKit left out; the tiles session's WebKit runs then left out none (0 of 6). |
| regions | Start map and "street map first" together: neither had to be changed, because the start map asks for its file only after the first tiles. On a slow phone the street map comes in half the time. |
| walks, tiles | The filter for residents nearby (adc4ce72) in WebKit, phone and laptop size: both handles, together with "Show tiles", reload, link. All 9 checks passed at both sizes. |
| interface | Three patches for translating browsers, screen readers and contrast, carried over to 30e45236. Its check of the page still expects grey tiles before the first place, and compares "now" with the average of the weekday. |
| lead | Paris later than before: the 32 small files of the links were asked for one after another. All at once: first colours 0.9 to 1.6 s sooner at 25 Mbit/s. |
| medical imaging | Map stayed at street level after a place was typed and added at once: their line cures it. Taken with one line more, because a place tapped afterwards then moved the map. |

Learned: checks that read files by a fixed name or write under a fixed storage name break silently when the packing renames them. Four of them waited for something that could no longer come; none of it was a fault of the page.
