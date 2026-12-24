# Ideas from computer games, real-time graphics and film

Working note, 23 December 2026. `SPEC.md` ranks above it. Nothing here is on the page. Programs: `trials/games-film/`.

**In short**

| | Idea | Kind | Outcome |
|---|---|---|---|
| 1 | **Kept detail:** move the coarse picture, keep the fine structure of the old one | method | 93 to 100% right colours from 3 to 6% of the tiles, for another place, day or direction; for a list of six 98 to 99.9%, for 49 places 98.5 to 99.4% |
| 2 | **Load the place where the jump will land, when the jump begins** | method | complete 0.27 s after landing instead of 0.8 s, never an empty landing; about 15 lines |
| 3 | **Sharpen first where a colour could still change** | method | after half the work 1 to 35% of the wrong colours are left, instead of 39 to 67% |
| 8 | **Kept winners:** look only at the walks that were best for an earlier place | method | found once and stored: 58% of the walks, 99.98% right in the mean of the day, **but single hours up to 4 hours too long, unnoticed**; not used for the published lists, at most for a first quick picture |
| 9 | **Several old pictures, and in every area the one that fits** | method | one new place with 0.7% of the tiles: 97% right instead of 95% |
| 10 | **Find the places where the old picture is no longer true,** and work out only those exactly | method | of the times more than an hour off, 79 to 95% are gone after 20% of the areas (chosen at random: about 20%); a rest stays |
| 11 | Zoomed out: let populated tiles win their middle pixel | method | **dropped by the owner:** nobody can make out their own tile at that zoom, and near land looks too large. Measured: Germany: 95% instead of 88% of residents see their own tile's colour, Sweden 83% instead of 66 to 70%; no new data, 20 to 45 ms per painting; on the page that loads by region less (Germany 82 to 84%, Sweden 70 to 81%); well reached land looks somewhat larger than it is |
| 4 | **Who holds the memory** | measurement | not our tiles: the street map's library fills up to a level and stays there |
| 5 | A coarse picture of everything, always held | method | works, but adds nothing once idea 2 is there |
| 6 | Swap the picture while it moves | inspiration | not tested with people |
| 12 | A line around each colour range | method | the colours already draw the outline; dropped |
| 13 | **Load the medium tiles unnoticed:** in a worker, four at a time, pausing while the visitor needs the line | method | on a slow line six jumps wait 10.8 s in all instead of 19.0 s (9.9 s without any loading); no frame disturbed while the map stands still |
| 14 | **Farther, but quicker:** a guessing question from the map's own numbers | method (guessing game) | every one of 49 cities has at least 2 such surprises, the middle one 19; 95% also hold on Sundays; not tested with people |
| 15 | **Signs at the edge** for chosen places out of view | method (games) | with a few places calm and clear, about 1 ms each time; with 49 places clutter, so only for short lists; not tested with people |
| 16 | **Where does the eye go first?** Film light, measured on our colours | measurement | seen as all of Germany the quick areas catch the eye, as they should; closer in, rather the slow ones, because pale violet shines beside dark red; a deeper violet helps only a little |
| 17 | **"Of it, about 20 min until the next departure"** on the card ("splits" of speedruns) | method | 10 to 18% of the average is waiting for the departure; the search already knows it; checked a second way; a suggestion for the owner |
| 18 | **Time lapse:** press play and watch the reach grow from the place | method (film), suggestion | runs with the page's own slider; shows islands that are reached before the land in front of them; a step costs the page about 28 ms; not tried with people or on a real phone |
| 19 | **The first tap comes closer:** far out a tap zooms in, near it chooses | method (strategy games), suggestion | choosing one's town by tapping only: 84 km beside it today, 1.5 km with the trial (middle of 24 simulated tries); 3 taps instead of 1; not tried with people |
| 20 | **Out, across and in:** the way to a searched place as an establishing shot | method (film), suggestion | on far ways start and destination are both out of sight for 60 to 80% of the time today, 0 to 9% with the trial; takes 0.5 to 1.8 s instead of 0.6 s; not tried with people |
| 21 | **"Look here":** a link that shows one spot of the map to others | method (games), suggestion | works on the page: the link holds only the spot, and whoever opens it sees their own time to it; not tried with people |
| 22 | **Undo** after a place is removed | method (games), suggestion | today a place taken away by its ✕ is gone, without a question; with the trial it comes back with name, weight and number; not tried with people |
| 23 | **Answer first, then compute:** the tapped button changes before the map is worked out | method (games), suggestion | on a processor slowed four times the switches answer after 30 to 108 ms instead of 231 to 408 ms (five places); the map comes about as fast as before and is the same |
| 24 | **To all places and back:** one button under + and − | method (games), suggestion | one tap instead of five or six to see all one's places, and a second tap leads back to exactly the view from before; not tried with people |
| 25 | **Onion skin:** the border from before stays as a line when the day changes | method (animated film), suggestion, trial built | shows at a glance what gets lost on Sunday: 39 to 44% of the area within 1 hour, 26 to 27% within 2 hours (Kassel, Münster); not tried with people |
| 26 | **First level:** the panel first offers only what already works | method (games), suggestion, trial built | before the first place 6 controls instead of 20 (phone) or 21 (laptop); all others come with the first place; not tried with people |
| 27 | **Colour script:** the day as four small maps | method (animated film), not worth it around cities | around most cities morning, day and evening look nearly alike; around small towns off the main lines up to half or more of the map changes colour, above all in the evening |
| 28 | **Subtitles:** does every short message stand long enough to be read? | method (film), check | yes, nothing to change; a rule for new messages |
| 29 | **The trailer:** the picture a chat shows with the link is the map itself | method (film), picture ready | today it shows only the page icon and words that stand beneath it anyway, cut off where a chat uses a square |
| 30 | **Forgiving a near miss:** a tap just beside the land counts for the nearest tile | method (games), taken as a repair | far out about one tap in three at a town by the water chooses nothing (simulated); with the trial 71 of 72 taps chose a tile instead of 49 |
| 31 | **Example before the first place:** one button shows the map at work | method (arcade machines), suggestion, trial built | today the page opens as a plain map of Europe without a single travel time; with the trial one tap shows what it is for, and the first own place takes the seat of the example |
| 32 | **Continuity:** what jumps although it should stand still? | method (film cutting), found a fault, repair ready | on a phone the slider of the legend vanishes at every first change of day or direction, here for 12 to 15 s with three places; five lines keep it in place |
| 33 | **One voice in front:** the time on the card large, the rest quiet | method (film sound), suggestion, trial built | today six things on the card are bold and the main time is as small as the residents; with the trial two are, and the time carries its colour from the map |
| 34 | **Save slots:** the page knows which list one is working on | method (saved games), small fault found, repair ready | after one place is added to a kept list its name is gone and has to be typed again, letter by letter, to update the list; now "“Friends”, changed" stands there and "Save as…" suggests the name |
| 35 | **Taught by the level, not by text:** which sentences could go? | method, no new trial needed | phone: 51 words on the first screen, nothing to cut; laptop: 201, a third of them in two notes on hours that say nothing yet. The trial of 26 already removes both |
| 36 | **Own marks on the map:** find a spot again and see its time change | method (map pins in open-world games), suggestion, trial built | in a small test with simulated readers all ten looked for a way to remember a spot, and several would have made it a place by mistake, which changes every average |
| 37 | **One place alone:** see the map through one of the group, and back | method (switching between the characters of a group), suggestion, trial built | today only by setting the weights of all others to 0; with the trial one tap, the new map stands after 0.5 to 1.0 s |
| 38 | **"Why did I lose?"** One line that explains a surprisingly long time | method (the replay after a defeat), measured, dropped | 3 to 7% of inhabited spots take much longer than usual for their distance; the two reasons the page could name explain only 33 to 46% of these |
| 39 | **"What do you want to play?"** Doors at the start: a place to meet, a place to live, a day trip | method (choice of scenario in strategy games), looked up, dropped | the page already starts with the settings for meeting; the other doors would change one switch each, and the map only a little |
| 40 | **Who travels longer? A line on the map** where two of the places travel equally long, with the name on each side | inspiration (frontlines in team games), trial ready | 97 to 98% of the points lie on the right side of the line, the others are usually off by 3 to 9 minutes; worked out in under 0.2 s |
| 41 | **The trail:** spots tapped before stay as small dots, a tap on one leads back to exactly that tile | method (games), trial ready | on a phone in the country view a finger never hits the same tile twice: in 6 of 10 cases the "same" spot then says a time more than 15 minutes different |
| 42 | **Small pictures of the choices** at the switches | tried, dropped | from cities, other days and the way back look the same |
| 43 | **Everybody on the way:** a short film on the map, who has to leave first so that all arrive together | method (film), trial ready | nice to show around; the card has the same times already |
| 44 | **What is this map about?** Opened by a list's link, no word on the screen says "public transport" | repair of five texts, patch ready | no switch, no more space |
| 45 | **"Tap anywhere else":** after the first place nothing says that a second tap gives the exact time there | a sentence on the card, or in the line at the bottom when no card is open; patch ready | no switch; gone after the first tap |
| 47 | **"Zurich can't be chosen":** a search for a town without timetables brings namesakes, a tap there "outside this map" | two sentences, patch ready | no switch; only words |
| 48 | **Tour or story:** guess first; three friends; a true sentence about your place | three mock-ups with real times | the best three of six sessions' ideas; nothing built |
| 7 | Request queue, smoothing, small fixed-size packing | methods | no gain, or too small |

Measured on the trial page (14 countries) in Chromium at phone size on a shared 4-core computer with a local server. **No real phone.** "Right colour": the same of the page's colour fields as the exact value. "Coarse": one real tile for each cell of about 5 km².

## 1. Kept detail (real-time graphics; a literal method)

**Principle.** Games calculate light only roughly and keep the fine pattern of a surface separately, because the pattern hardly changes when the light does. So the rough part can be new in every picture and still look sharp.

**Here.** The fine pattern of our map is mostly the walk to the stop, and that is the same from every starting place. So:

new tile = new coarse tile + (old tile - old coarse tile)

| Change | Coarse alone, right colour | With kept detail | Middle error | 9 of 10 below |
|---|---|---|---|---|
| Another place (7 changes, about 150 to 600 km apart) | 81 to 100% | **95 to 100%** | 0.2 to 1.6 min | 1 to 10 min |
| Towards instead of from | 82 to 99% | **96 to 99.8%** | 0.8 to 1.6 min | 4 to 11 min |
| Sunday instead of weekday | 80 to 99% | **93 to 99.5%** | 1.4 to 2.2 min | 9 to 15 min |
| List of 6 places, detail of one place that is not in it | 92 to 97% | **98 to 99.5%** | 0.4 to 0.6 min | 3 to 4 min |
| The same, detail of 3 of the 6 | 92 to 97% | **99.4 to 99.9%** | 0.1 to 0.2 min | 1 to 2 min |

Range over six regions: around Berlin, Magdeburg, Hamburg, Munich, Prague and Utrecht. The coarse tiles themselves are not counted; they are exact. For the changes between Berlin, Hamburg and Munich: at most 0.02% of the tiles are more than one colour off; weighted by residents 93 to 100% are right, lowest around the new place itself.

**What it could save.** Only the step from the stops to the tiles, not the search. In the trial page that step was a bit over half of the helpers' work (2.1 of 3.8 s in total); the rest, unpacking and joining the stops' values, stays. So one place gains about half of the helpers' work at best, and a long list gains most: every place coarse, one to three places in full.

**A list of 49 places, all of Germany** (1.6 million tiles, weekday, compiled for the computer, not in the browser). Every place coarse, a few in full. From / to the places:

| In full | Right colour | 9 of 10 below | 99 of 100 below |
|---|---|---|---|
| none, coarse alone | 91.2 / 90.1% | 20 min (from) | 53 min (from) |
| 1 | 98.4 / 98.2% | 4.4 min (from) | 16 min (from) |
| 3 (several choices) | 98.5 to 99.2 / 98.4 to 99.2% | 3.0 min (from) | 11 min (from) |
| 8 | 99.4 / 99.4% | 1.6 min (from) | 6 min (from) |

Practically no tile was more than one colour off (0.000% after rounding).

**Fewer coarse tiles**, 3 of the 49 places in full:

| Coarse tiles | Share of the tiles | Time per place, against all tiles | Stations needed | Right colour, from / to |
|---|---|---|---|---|
| one per 5 km² | 4.8% | 22% | 72% | 98.9 to 99.2 / 98.4 to 99.2% |
| one per 36 km² | 0.7% | 7% | 22% | 97.4 to 98.3 / 97.5 to 98.0% |
| one per 250 km² | 0.1% | 1.3% | 4% | 94.8 to 96.6 / 95.1 to 96.3% |

So scattered tiles do cost more than their share, as feared: 4.8% of the tiles take 22% of the time. The tile step for 49 places would fall from about 19 s to about 5.3, 2.4 or 1.4 s (worked out from the time per place, not run as a whole). **The search is untouched** and takes longer (1.2 to 1.9 s per place on one core), so the whole list gains far less. The column "stations needed" may matter more: for most places only these stations' values would have to be kept and passed on.

**Where it breaks down.** It is an estimate and has to be replaced by exact values. The worst single tiles are 12 to 114 minutes off, so a number that is shown on tapping should come from the exact calculation. Tested on the mean of the day, not on single hours (idea 8 shows that single hours can be far worse), and with few choices of the places in full. A picture must be there already, or one place must be worked out in full first.

**Relatives in the other notes.** Correcting station sums with every 16th tile (earthquakes and weather) and moving a finished picture to a neighbouring place (medical imaging, 90 to 93% at 10 km) are the same family. This one needs no station sums and does not depend on the distance.

**Source.** [Spatiotemporal Variance-Guided Filtering, 2017](https://cg.ivd.kit.edu/publications/2017/svgf/svgf_preprint.pdf) takes the surface's pattern out before smoothing and puts it back afterwards (search summary only, paper not read). The use here is my own transfer.

## 2. Load the landing place when the jump begins (games; a literal method)

**Principle.** Before a game moves a player to a far place, it starts loading there and only then moves the player. The time of the journey is used.

**Here.** The page asks for tiles only when a movement has ended. But for every flight it starts itself, it knows the end on the first frame. `end-view.patch` asks for the end view at once.

| | As it is | With the end view |
|---|---|---|
| Complete after landing, middle of 10 jumps, two runs | 824 / 786 ms | **277 / 267 ms** |
| Slow connection (each file 150 ms late, 1.5 MB/s), two runs | 1137 / 1077 ms | **436 / 447 ms** |
| Landings with less than half of the view coloured | 9 of 20; slow 15 of 20 | **0 of 20; slow 0 of 20** |
| First view after opening | 4.3 / 4.7 s | 4.6 / 4.7 s |

Flights lasted 0.6 s.

**Where it breaks down.** With the finger nobody knows the end: for swipes there was no gain (349 / 344 against 364 / 356 ms). Pinching is not covered. In the module for the new version (`regionmap.js`) tiles were also asked for only at the end of a movement, when I looked.

**Source.** [Unreal Engine, World Partition](https://dev.epicgames.com/documentation/unreal-engine/world-partition-in-unreal-engine), section on teleporting, read through a summarising tool. Guessing the next view of a map from earlier movements: [ForeCache](https://homes.cs.washington.edu/~leibatt/static/papers/forecache_cr_sigmod2016.pdf), search summary only, not tried.

## 3. Sharpen where a colour could still change (games; a literal method)

**Principle.** A game engine loads first the piece whose roughness is most visible on the screen. A rough piece that looks right anyway can wait.

**Here.** A coarse tile is doubtful if its value lies close to a colour border, compared with how much its six neighbours differ: doubt = exp(-distance to the border / mean difference to the neighbours). Areas with much doubt come first.

| Wrong colours left after half of the work | Berlin | Magdeburg | Hamburg | Munich | Prague | Copenhagen |
|---|---|---|---|---|---|---|
| Middle of the view first | 49% | 51% | 51% | 49% | 39% | 67% |
| **By doubt** | **29%** | **35%** | **25%** | **1%** | **2%** | **1%** |
| Best possible | 22% | 23% | 15% | 0% | 0% | 0% |

Simulated on finished values, not built into the page.

**On lists too.** The session on genetics and web search tested it with 49 places, station sums as the rough picture and blocks of 128 tiles. Wrong colours left after half of the blocks, from / to: around Berlin 79 / 77% with the middle first, 28 / 23% by doubt with a fixed error of 2 minutes, 18 / 16% with the error measured on 4 exact tiles per block (their time not counted), 5 / 7% at best; around Hamburg 70 / 73%, 34 / 15%, 12 / 11% and 4 / 5%. Its figures, in `ideas/genetics-search.md`, idea 6.

**On top of kept detail** (49 places, 3 in full, one coarse tile per 5 km²): wrong colours left after a quarter of the blocks is exact: 27 to 34% if the error is taken from how much the 3 details differ, 36 to 39% with a fixed error of 2 minutes, 12 to 19% at best. The first measure costs nothing extra.

**Where it breaks down.** Visitors look at the middle, a rule for games with a moving camera does not know that. A mix would be sensible. And if the whole view takes 0.3 s, order hardly matters; it matters for long lists.

**Source.** [Nanite, SIGGRAPH 2021](https://advances.realtimerendering.com/s2021/Karis_Nanite_SIGGRAPH_Advances_2021_final.pdf), part on streaming read.

## 4. Who holds the memory (measurement)

Games give every kind of data a fixed budget. Before setting one I looked at who uses what.

- Whole page: 603 to 920 MB in 17 jumps.
- **Our part without the street map:** 482 before and 491 MB after 32 jumps and a clean-up. No lasting climb.
- **The map library alone, without anything of ours:** 398 to 631 MB in 32 jumps; in a run of 88 jumps 395 to about 675, then 634 to 670. So it fills up to a level; it is not a leak without end.
- No help: its tile store set to 0 (954 against 965 MB), its newer version 6.23.1, a change to how it cancels requests.
- Removing the map frees about 130 to 150 MB.

Not found: what exactly the library holds. A computer's browser is no phone; the level may be different there.

## 5. A coarse picture of everything, always held (games; a literal method)

**Principle.** Engines keep a rough version of the whole world in memory for good. So there is always something true to show, and the fine pieces may come late.

**Here.** 495,257 coarse tiles for all 14 countries: about 46 MB and 35 to 41 s of computing per place. Its colours are right for 83 to 98% of the tiles and never more than one step off in the six regions checked; the middle error is 6 minutes.

**Outcome.** By itself it removes the empty landings (1 of 16 left). Together with idea 2 it adds nothing measurable, also on the slow connection (413 / 369 against 436 / 447 ms, both without an empty landing). So not worth its price for jumps. The coarse tiles of the **view** are worth it, as the base of ideas 1 and 3.

**Sources.** Nanite, as above; [Virtual Texturing in Software and Hardware, SIGGRAPH 2012](https://www.quaddicted.com/webarchive/mrelusive.com_20170131/publications/presentations/2012_siggraph/Virtual_Texturing_in_Software_and_Hardware_final.pdf), searched, not read whole; a Chinese article on large game worlds that shows the rough piece until all four finer ones are there ([gcores](https://www.gcores.com/articles/221515)).

## 6. Swap the picture while it moves (film; inspiration)

**Principle.** Film editors cut in the middle of a movement, because the eye is busy then. In one experiment viewers who were told to look for cuts missed 32% of those within a movement, but only 9% of those between two scenes.

**Here.** Coarse may be replaced by fine of the same values during a flight or a swipe; at rest a soft fade is calmer than a hard swap (from the session on perception). **A changed value must stay noticeable**: the page must not hide that an estimate was wrong.

**Where it breaks down.** Cuts in a film are no colour fields on a map. Not tested with people.

**Source.** [Smith and Henderson 2008, "Edit Blindness"](https://bop.unibe.ch/JEMR/article/download/2264/3460/8488).

## 7. Tried, not worth it

- **A queue that holds requests back** so that stale ones can be dropped: the first view came 4 s later. Without the queue, hurried jumping was not measurably worse than with it (319 / 313 against 226 / 339 ms).
- **Smoothing between coarse tiles:** 0 to 3 points more right colours. Kept detail gives far more.
- **24 hours of a tile in a small fixed size**, as graphics cards pack pictures: 27 instead of 48 bytes, each hour within 1 minute (2 around Magdeburg). Correct for the colours in practice, but no longer exact, and memory is mostly elsewhere (idea 4). In 15 bytes 98 to 99.9% keep their colour.
- **Hiding the wait behind something to look at**, like lifts in games: the wait after a jump is too short for it now.

## 8. Kept winners (real-time graphics; a literal method)

**Principle.** To light a point in a scene with millions of lamps, a game does not test all lamps again in every picture. It starts with those that mattered in the last picture and for the neighbours.

**Here.** Every tile has on average 6.7 walks to stops, and each is tried for every hour. For a new place, try only those that were the best in some hour (5 to 22) for one of a few earlier places.

| Earlier places | Walks kept, from / to | Right colour, from / to | 99 of 100 below | Time for the tiles |
|---|---|---|---|---|
| 1 | 2.6 of 6.7 | 99.4% (only from) | 12 min | about 40% less |
| 3 | 2.9 / 3.3 | 99.8 / 99.9% | 2.9 / 2.7 min | about 40 / 20% less |
| 3, on Sunday | 2.5 / 2.5 | 99.8 / 99.9% | 3.2 / 3.8 min | about 30 / 11% less |
| 8 | 3.2 / 3.7 | 99.9 / 99.95% | 1.2 / 1.2 min | about 30 / 20% less |
| 16 | 3.3 | 99.97% (only from) | 0.3 min | about 30% less |

Six new places each, all of Germany; no tile was more than one colour off. The earlier places are from the same list of 49 and spread over the country. Times come from single runs on a shared computer.

**Found once and stored.** Games also work out beforehand what can be seen from a whole area and store it. So: winners of 8 places, weekday, used for 5 other places.

| Winners stored | Walks kept | Used for | Right colour | More than one colour off | 99 of 100 below |
|---|---|---|---|---|---|
| **from and to** | 3.9 of 6.7 | weekday, from / to | **99.98 / 99.98%** | none | 0.3 / 0.5 min |
| **from and to** | 3.9 | Sunday, from / to | 99.86 / 99.87% | 0.003 / 0.007% | 2.4 / 2.9 min |
| **from and to** | 3.9 | Saturday, from | 99.78% | 0.005% | 5.6 min |
| only the same direction | 3.2 / 3.7 | Sunday, from / to | 99.5 / 99.8% | 0.015 / 0.020% | 16 / 6.6 min |
| only from | 3.2 | weekday, to | 99.7% | none | 5.2 min |

Finding them took 0.45 s per place besides the search, once, before the data is published. With the winners of both directions the tiles took 16 to 28% less time. Single times vary much: in one run the shorter list was 7% slower. The surer gain is that 42% of the walks need not be loaded or held.

**Outcome of the check by the session on reading the timetables** (`trials/walks/README.md`, branch `claude/research-reader`), on the longer lists and every single hour: with the winners of weekday, Saturday and Sunday 61% of the walks stay (23.3 instead of 33.7 MB with the proof-based list), and at most 0.03% of residents x hours change colour. But rare connections are lost, nearly always in the evening and at night: up to 2 h 27 too long on a weekday and 4 h on a Saturday, and nothing in the result shows it. Weekday winners alone are more than 8 hours off on a Sunday. **So the proof-based list is used for publishing.** My own test looked only at the mean of the hours 6 to 22, which hid this.

**Where it breaks down.** An error is always in one direction: a time can only be too long, never too short. Winners should also be collected on Saturday and Sunday, otherwise a few tiles that depend on a weekend line are off. It stays an estimate; exact values need the full list. Winners also hold only for the trains they were found with, for example not for regional trains only. Not tested: other countries, the browser.

**Source.** [Spatiotemporal reservoir resampling, 2020](https://doi.org/10.1145/3386569.3392481) (abstract only). A relative from path finding in games: store for every step which goals it was ever best for, and skip it for all others ([Regarding Goal Bounding and Jump Point Search, 2021](https://doi.org/10.1613/jair.1.12255), abstract only).

## 9. Several old pictures, and in every area the one that fits (film; a literal method)

**Principle.** Video compression describes a new picture by pieces of earlier ones. If it may choose from many earlier pictures instead of only the last, it finds a better piece for every area.

**Here.** Kept detail (idea 1) can use several earlier places. For every coarse tile, take the place whose coarse picture runs in step with the new one over the 7 nearest coarse tiles, meaning the difference varies least there. The coarse tiles are known anyway, so choosing needs nothing new.

| One new place, right colour, from / to | Mean of the old pictures | Best one in each area |
|---|---|---|
| One tile per 36 km², 3 old pictures | 94.2 / 94.1% | 95.3 / 94.9% |
| the same, 8 | 94.8 / 94.8% | **96.9 / 96.7%** |
| the same, 16 | 94.7% (from) | **97.2 / 96.8%** |
| One tile per 250 km², 16 | 90.2 / 90.5% | **95.1 / 95.5%** |

Mean of 8 new places. With 8 old pictures and one tile per 36 km², 9 of 10 tiles are within 6.6 instead of 12 minutes. For the list of 49 the gain is smaller, 0.3 to 0.8 points (8 in full, one per 36 km²: 98.3 to 98.8 becomes 98.8 to 99.1%).

**Where it breaks down.** The old pictures must be held: 8 of them for all of Germany are 13 million values. Whether choosing is fast enough was not measured.

**Source.** [Long-term memory motion-compensated prediction, 1999](https://doi.org/10.1109/76.744276): up to 34% fewer bits in one test film (abstract only).

## 10. Find the places where the old picture is no longer true (real-time graphics; a literal method)

**The principle.** A game that reuses its last picture checks for every spot whether the old value still holds, and draws only the doubtful spots anew. The doubt comes from comparing a few freshly computed points with what the old picture predicted.

**Source.** [Overview of adaptive sampling 2015](https://doi.org/10.1111/cgf.12592) and [variance-guided filtering 2017](https://doi.org/10.1145/3105762.3105770) (abstracts only).

**What it means here.** Kept detail (ideas 1 and 9) was only tested on the mean of the day. In single hours it is weaker, above all in the late afternoon and evening, when some places are only reached the next morning. New place, median of 8 old ones, 4.8% of the tiles exact, three places, tiles under 10 hours (`trials/games-film/hours.c`, `repair-suspicious.py`):

| | wrong colour | more than 1 hour off | after the 20% most doubtful areas are exact | after 20% at random |
|---|---|---|---|---|
| from, 8 h | 4.2% | 0.09% | 2.2%, 0.006% | 3.3%, 0.07% |
| from, 12 h | 4.5% | 0.25% | 2.4%, 0.01% | 3.7%, 0.20% |
| from, 17 h | 6.7% | 2.1% | 3.1%, 0.14% | 5.4%, 1.7% |
| from, 20 h | 6.9% | 3.2% | 2.6%, 0.42% | 5.6%, 2.6% |
| to, 8 h | 4.9% | 0.04% | 3.0%, 0.004% | 3.9%, 0.03% |
| to, 12 h | 4.8% | 0.03% | 2.9%, 0.002% | 3.9%, 0.02% |
| to, 17 h | 8.6% | 1.2% | 6.0%, 0.20% | 6.9%, 1.0% |
| to, 20 h | 10.4% | 2.8% | 5.8%, 0.59% | 8.3%, 2.2% |

The doubt of an area is the larger of two numbers: how much the 8 old pictures disagree there, and how far off one second exact tile in the area is. Neither needs the right answer. That second tile costs about another 5% of the tiles. A list of 10 places with 3 worked out in full is much steadier: 96.4 to 99.1% right in every hour tried, practically never two colours off (`single-hours.py`).

**Where it breaks down.** It makes errors rarer, it does not rule them out: at 20 h a few in a thousand stay more than an hour off, and single tiles far more. So it is the order in which to make a first picture exact, not a replacement for the exact one. Ten places in Germany on one weekday, three of them as the new place; time not measured, not tried in the browser.

**Which order is best?** (`repair-order.py`, same places.) What is left after 20% of the tiles is exact, day (8 and 12 h) / evening (17 and 20 h):

| Order | Wrong colours, from | Wrong colours, to | Over an hour off, from | Over an hour off, to |
|---|---|---|---|---|
| near a colour border, fixed distance of 10 min | 43 / 47% | 48 / 52% | 86 / 78% | 86 / 79% |
| doubt alone (table above) | 53 / 41% | 60 / 62% | 7 / 10% | 8 / 19% |
| near a border, measured by the tile's own doubt (as in idea 3) | 29 / 26% | 37 / 44% | 40 / 31% | 53 / 57% |
| the same, with the doubt of the area added | **26 / 21%** | **35 / 41%** | 28 / 20% | 36 / 48% |
| best possible for colours | 7 / 3% | 11 / 11% | 23 / 13% | 21 / 26% |

So the rule of idea 3 stays the right one for colours. The second exact tile per area improves it by only 2 to 5 points, which hardly pays for its cost. For large errors, doubt alone is far better. Right colours soon and large errors gone soon are two different aims; for a coloured map the first counts.

**In seconds** (`order-seconds.c`; the real engine on the computer, one core, all 1.6 million tiles, mean of the day, three places, both directions, 8 old pictures):

| | 95% right | 99% right | all exact |
|---|---|---|---|
| every tile in turn, as now | 0.31 to 0.40 s | 0.32 to 0.42 s | **0.33 to 0.43 s** |
| first picture, then in turn | **0.10 to 0.12 s** | 0.32 to 0.38 s | 0.44 to 0.54 s |
| first picture, then most doubtful first | 0.12 to 0.14 s | **0.20 to 0.29 s** | 0.50 to 0.66 s |

The first picture is 97.7 to 98.2% right after 0.10 to 0.14 s. But the search before it takes 1.1 to 1.9 s, so for one place a good picture comes about 0.2 to 0.3 s sooner out of 1.4 to 2.4 s, and the exact one 0.1 to 0.2 s later. For a single hour (17 h) the doubtful-first order gains nothing. **Not worth building for one place.** For long lists the figures of idea 1 hold (several places coarse, no exact step for each).

**Fewer hours instead** (`few-hours.py`): work out only 4 of the 16 hours and take the rest from old pictures. Only 79 to 90% right, with 8 hours 91 to 95%. Dropped; the session on physics has a better version with fitted weights (92% from 4 hours).

## 11. Zoomed out: paint the tiles with more residents last (games; a literal method): dropped

**Dropped by the owner on 23 December 2026,** both the middle pixel and the tile with most residents standing for its cell. The measure used below, residents who see the colour of their own tile, says little when nobody can make out their own tile at that zoom; and well reached land would look larger than it is. The figures stay as a record.

**The question to ask first from now on:** would a visitor notice it, and would they miss it?

**The principle.** When many small things fall into one pixel, a game engine decides on purpose which of them is seen. Without a decision it is chance, and fine lines break up.

**Here.** The page draws every tile at every zoom, one after the other in file order. Zoomed out, several tiles share a pixel, and the last one painted is seen, no matter whether anybody lives there. Painting in order of residents costs nothing in data. Share of residents who see the colour of their own tile (`paint-order.py`, with the stamps of `paintStamps`; mean of the day, one place, from / to):

| View | as now | four passes by residents | fully sorted | best possible with one colour per pixel |
|---|---|---|---|---|
| all of Germany on a computer, 1.1 km per pixel | 88.8 / 87.7% | **94.2 / 93.9%** | 94.5 / 94.3% | 96.6 / 96.5% |
| all of Germany on a phone with a fine screen, 0.6 km | 91.6 / 90.8% | **94.5 / 94.2%** | 94.8 / 94.5% | 98.1 / 97.9% |
| Germany in a view of Europe, 3 km | 79.8 / 78.2% | **86.6 / 86.4%** | 87.1 / 87.0% | 92.2 / 92.0% |

![Left as now, right with more residents painted later](../trials/games-film/paint-order-detail.png)

Around the starting place, enlarged four times: the lines that lead out of the city join up better.

**Time** (`paint-order-time.cjs`, loop of the page in Node, 1.6 million tiles): file order 79 and 101 ms, fully sorted 191 and 214 ms because it jumps about in memory, **four passes (fewer than 20, 100, 300 residents, and the rest), each in file order, 77 and 92 ms**. The list for it is made once and takes 6.5 MB; without a list one can go over the tiles four times.

**How to build it.** In `paintStamps` the found tiles in four passes; in the layer drawn by the graphics processor the same order inside each group of tiles when the buffer is filled, then drawing itself costs nothing extra (thought through, not tried).

**The price, and a better variant** (`paint-order-area.py`; from and to one place each in Germany, Amsterdam and Stockholm; other countries with their large tiles as at the start of the page). Tiles are painted a little wider than they are, so whatever is painted last grows. Populated tiles last therefore makes the well reached land look **larger than it is**. The better variant: paint everything as now, then for tiles with 20 residents or more only the **one pixel in their middle**, in three passes (under 100, under 300, more).

Share of residents who see their own colour, measured at 19 points spread over each tile, from / to. The phone is 390 x 700 points with the canvas's 2 pixels per point:

| | as now | populated tiles last | **middle pixel** |
|---|---|---|---|
| Germany, computer | 88.3 / 87.2% | 93.7 / 93.4% | **95.0 / 94.7%** |
| Germany, phone | 90.6 / 89.7% | 94.6 / 94.3% | **95.8 / 95.4%** |
| Netherlands, computer | 84.7 / 84.2% | 86.7 / 86.2% | **87.8 / 87.3%** |
| Netherlands, phone | 85.7 / 85.2% | 87.7 / 87.2% | **88.2 / 87.8%** |
| Sweden, computer | 69.7 / 65.9% | 76.9 / 75.3% | **83.8 / 82.8%** |
| Sweden, phone | 76.6 / 74.9% | 81.1 / 80.4% | **87.4 / 87.1%** |

How large the land within 1 hour / 2 hours / 6 hours looks, against its true size (1.00 = true; the larger of from and to):

| | as now | populated tiles last | **middle pixel** |
|---|---|---|---|
| Germany, computer | 1.00 / 0.95 / 0.98 | 1.38 / 1.12 / 1.03 | **1.24 / 1.05 / 1.01** |
| Germany, phone | 1.00 / 0.96 / 0.99 | 1.30 / 1.09 / 1.02 | **1.17 / 1.04 / 1.01** |
| Netherlands, phone | 0.96 / 0.97 / 0.99 | 1.06 / 1.04 / 1.00 | **0.96 / 0.97 / 0.99** |
| Sweden, computer | 0.95 / 1.01 / 1.03 | 1.42 / 1.61 / 1.18 | **1.16 / 1.18 / 1.07** |
| Sweden, phone | 1.03 / 1.05 / 1.03 | 1.27 / 1.34 / 1.11 | **1.11 / 1.11 / 1.05** |

In share of the land these are small numbers: within 1 hour of the German place truly 0.09% of the country, shown as 0.11 to 0.12%.

![Germany: as now, populated tiles last, middle pixel](../trials/games-film/paint-order-germany.png)
![Sweden: the same three](../trials/games-film/paint-order-sweden.png)

The middle pixel also has a price: more single stray pixels (0.3 to 0.8% of the land instead of 0.1 to 0.5%; in the Netherlands 0.4 to 0.7 instead of below 0.1%), and 20 to 45 ms more per painting (69 to 90 ms and 72 to 116 ms). With 3 pixels per point in the Netherlands, where a tile is several pixels wide, it gains almost nothing (89.9 to 90.3%); from about there on it can be left out.

**The piece of code, tried inside the page's own `paintStamps`** (`middle-pixel-check.cjs` cuts the function out of `web/mapview.js`, paints with and without the piece and compares the two pictures pixel by pixel). It stands in the program as `PIECE`: directly before `putImageData`, with the residents per tile as a new last parameter. In `web/regionmap.js` the list is filled like the others: `residents.set(geometry.population, at)`, with room for it in `roomFor`.

What it changes, all tiles of Germany loaded, view centred on Berlin:

| A small tile is … pixels wide | pixels that change |
|---|---|
| 0.2 (computer, zoom 5) | 7.7% |
| 0.45 (computer zoom 6, phone zoom 5) | 1.7 to 2.0% |
| 0.9 | 0.3 to 0.4% |
| 1.8 | 0.05% |
| 3.6 | 0.005% (about 60 pixels) |
| 7.3 | **none** |
| from 9 on | `paintStamps` is no longer used |

So zoomed in nothing changes; from about 4 pixels on the piece can be skipped. Extra time in Node up to about 75 ms in the widest view, mostly 5 to 35 ms (busy computer, rough values). Not tried in a browser.

**On the page that loads by region the gain is smaller** (`middle-on-regions.py`). Zoomed out, that page holds only one tile for each cell of about 5 km² and paints the whole cell in its colour, so most of the choice is already made before painting. Residents who see their own colour, measured at the middle of each tile, one place each:

| | as now | middle pixel | the tile with most residents stands for the cell | both |
|---|---|---|---|---|
| Germany, computer, from | 81.7% | 84.0% | 85.6% | 87.7% |
| Germany, phone, from | 84.1% | 85.5% | 87.9% | 89.1% |
| Sweden, computer, from | 69.6% | 80.5% | 72.8% | 84.6% |
| Sweden, phone, from | 74.2% | 79.9% | 77.9% | 82.7% |
| Netherlands, computer, from | 79.3% | 79.3% | 81.3% | 81.4% |

The 95% and 83% of the tables above hold only where every tile is loaded. Today the first tile in the numbering stands for its cell. Taking the one with most residents instead needs no more data, but the regions would have to be built again and the page's numbering rule changed. Its price: in Germany the land within 2 hours then looks 1.14 to 1.15 times its true size (now 0.95), and within 1 hour the cells alone make it about 1.6 times (`stand-in.py`). A suggestion only.

**Where it breaks down.** With populated tiles last, empty land loses a little in very wide views: tiles with fewer than 20 residents show their own colour in 80% instead of 84% of the cases in the view of Europe, the same as before (91%) in the view of Germany (fully sorted). The map becomes a map of where people live. One place per country; not tried in the running page. The first table above looks only at the middle of each tile and at populated tiles painted last.

**A mistake on the way.** This idea first looked at the coarser hexagons that `web/README.md` describes. They were dropped on 20 December; the figures only support that decision: with the coarsest ones 79% of residents would see their own colour (`zoomed-colour.py`).

## 12. A line around each colour range (strategy games; a literal method): not worth it

**The principle.** Strategy games fill a territory with a pale colour and draw a line around it, so its shape is seen at a glance while the detail inside stays visible.

**Why look at it.** In a study with 103 people ([takeaways from thematic maps 2024](https://arxiv.org/abs/2403.08260), read in part) maps of hexagons or regions gave readers more detail, maps of smooth areas more of the overall pattern. A line around the five ranges (30 minutes, 1, 2, 6 and 24 hours) could give our hexagons both.

![As now, a line around every range, a line only around patches of 150 pixels or more](../trials/games-film/borders-region.png)

**Result** (`borders.py`, one place, seen by region and as all of Germany; judged by eye only). The line adds almost nothing. Each range ends in its darkest tone and the next begins with its palest, so the colours already draw the outline. In the view of all Germany lines around every small patch cover 6% of the picture and add clutter; leaving out small patches brings that to 4%, still without a visible gain. Dropped.

## 13. Loading the medium tiles unnoticed (open-world games; a literal method)

**The principle.** Games with a large world load it while one plays, and give the loading a small fixed share of every frame. What the player needs now always goes first.

**Sources.** The Unity engine limits what loading may do on the main thread to 2, 4, 10 or 50 ms per frame, by priority ([documentation](https://docs.unity3d.com/ScriptReference/Application-backgroundLoadingPriority.html), search summary). On phone radios, abstracts only: after each transfer over mobile data the radio stays awake for a while, so many small portions cost more than one large one ([2009](https://doi.org/10.1145/1644893.1644927), [2013](https://doi.org/10.1145/2500423.2500427), [2015](https://doi.org/10.1109/tnet.2015.2415873)). No talk on how open-world games do it on phones was found.

**Here.** All 463 files of medium tiles (44 MB) go into the browser's store, not unpacked, while the map is in use.

**Trial** (`background-load.js`; the trial page by region; phone size; simulated line).

*Slow line (8 Mbit/s), processor slowed twofold.* One place in Berlin; loading starts, then six jumps to cities not seen yet, then twelve drags. Middle values of three runs, two for the last row.

| Way | Six jumps until complete, together | Slowest jump | All loaded after |
|---|---|---|---|
| no loading | 9.9 s | 4.5 s | |
| **worker, 4 at a time, pausing** | **10.8 s** | **4.7 s** | 110 s |
| worker, portions of 3 MB, pausing | 15.8 s | 7.6 s | 77 s |
| worker, 4 at a time, no pause | 19.0 s | 7.7 s | 55 s |
| the page itself, 4 at a time, no pause | 14.7 s | 6.5 s | 77 s |

Pausing means: no new file while the map moves, while the view is unfinished and for 0.6 s after. Files already on the way are finished; that is why large portions spoil it. Frames while dragging were the same in all ways, but they are slow in this test anyway (graphics worked out by the processor), so a small disturbance could hide there.

*Map standing still, 30 Mbit/s, processor slowed fourfold, one run each.* No way disturbed the picture: at most 3 of about 900 frames came one frame late. Four at a time had everything in 13 to 15 s in one stretch; one file every 0.4 s kept the line busy for 101 s in 455 bursts.

**So:** in a worker; only into the store; files as they are, about 100 kB each; four at a time; pause as above; otherwise as fast as the line allows, not thinly spread.

**Wi-Fi.** iPhones do not tell a page what line they are on: Safari has no `navigator.connection` (browser compatibility data). Chrome and Samsung Internet on Android do. A device that does not say should not be taken for one on Wi-Fi.

**Where it breaks down.** No real phone, no battery, no heat measured; no browser on phones reports heat. The simulated line shares its speed fairly, a real one may not. The order of the files was not tried. Safari is reported to empty a site's store after seven days of browser use without a visit (search summary), so there the 44 MB may have to be loaded again.

## 14. Farther, but quicker: guess first (guessing games; a literal method)

**The principle.** Guessing games on maps, such as GeoGuessr, ask first and show the answer afterwards. What makes them work is the gap between one's own guess and the truth.

**Sources.** Read in part: [guessing before a news graphic 2024](https://arxiv.org/abs/2401.05511) (288 and 307 people): those who drew their guess first were more surprised by the content, but did not remember it better than those who did not guess. Abstract only: [Explaining the gap 2017](https://doi.org/10.1145/3025453.3025592): people who predicted first and explained the data to themselves remembered and understood more. The two disagree on remembering. On GeoGuessr itself: classroom studies only (abstracts), without a comparison group in the two on geography.

**Here.** One question for the chosen place: "From Kiel, which is quicker to reach: Greifswald (212 km) or Düsseldorf (411 km)?" The answer is Düsseldorf, 5 h 30 against 7 h 12. The question shows in one line what the map is for: distance and travel time are two things.

**Trial** (`duels.py`): the 49 cities of the stored list, main station to main station, average of the hours 6 to 22, starting on a weekday.

- "The nearer one is quicker" is right for 88% of all pairs. So a random question is dull; the good ones must be picked.
- Picked: at least 30% farther **and** at least 15 minutes quicker. That leaves 947 questions. The middle city has 19, the poorest (Potsdam) 2, the richest 62.
- They hold: 95% of them are also true on a Sunday, 79% by 15 minutes or more.

| From | Quicker, though farther | than |
|---|---|---|
| Nuremberg | Berlin, 378 km, 3 h 29 | Konstanz, 243 km, 6 h 17 |
| Munich | Halle, 372 km, 3 h 38 | Konstanz, 185 km, 4 h 51 |
| Aachen | Stuttgart, 313 km, 4 h 08 | Saarbrücken, 182 km, 5 h 32 |
| Koblenz | Düsseldorf, 112 km, 2 h 01 | Siegen, 66 km, 3 h 25 |

**Where it breaks down.** A few hard-to-reach cities (Konstanz, Greifswald, Siegen) win most of the best questions, so an unvaried choice would repeat itself. Many people know the fast lines and would not guess by distance. Whether visitors enjoy it is not tested. Somebody who wants to look something up would not miss it; it is for a first visit or for sharing. Never in the way of the map.

**The smaller form** needs no game: one line under a chosen place, "Farther, but quicker: Berlin before Konstanz". Both forms need the times of about 50 cities, which the search has anyway once their tiles are worked out.

## 15. Signs at the edge for places out of view (games; a literal method)

**The principle.** In many games a target outside the picture gets a small sign at the edge that points towards it. The player always knows where it lies without zooming out.

**Sources.** Read for the most part: [a walk with a game-like map 2021](https://doi.org/10.1080/13875868.2021.1985122), 30 people. With signs at the edge they pointed 24° wrong on average, with the same map without them 32°, with a usual street map 38°. Only the difference to the usual map was significant. Abstracts: [Halo 2003](https://doi.org/10.1145/642611.642695), rings that reach in from outside: tasks on maps 16 to 33% faster than with arrows, errors alike in three of four tasks; [distant landmarks at the edge 2014](https://doi.org/10.1080/17489725.2014.978825): helped people with a poor sense of direction, and they zoomed much less.

**Here.** Whoever has chosen places and looks closely at a possible meeting town sees none of them any more. A sign has the number and the look of the page's own marker, plus a point towards the place.

![As now; with signs for three places; with 49 places](../trials/games-film/edge-signs.jpg)

**Trial** (`edge-signs.js`, phone size, put on the trial page by a script). With three places (Berlin, Frankfurt, Hamburg) all three are out of view around Göttingen, around Erfurt and even in a view of central Germany. Three small signs show them and hide almost nothing. Working them out and placing them takes 0.5 to 0.7 ms, so they could follow a moving map (not tried). With 49 places there are 22 or 23 signs, more than half of them standing for several places: clutter. So only for short lists; where to stop was not tried, my guess is about eight.

**Would a visitor notice it, and miss it?** Notice: yes, at once. Miss: perhaps, when looking for a meeting place on a phone. Most people know where Berlin lies from Göttingen; the use is larger for small towns and in foreign countries.

**Where it breaks down.** In a game one walks towards the target; here the direction alone says nothing about the travel time, and a sign could be read as "leave in this direction". A tap on a sign could bring the place into view; not built.

**Film, looked at on the way.** Films show the wider surroundings before a new scene; in [a study of 2019](https://doi.org/10.3389/fnhum.2019.00003) (abstract) such a picture lowered one sign of mental effort (pupil size). For maps: gliding to a new view helped people rebuild the layout from memory, at no cost in time ([1999](https://doi.org/10.1109/infvis.1999.801854), abstract), and was preferred to abrupt steps ([2007](https://doi.org/10.1179/000870407x241845), abstract). The page already glides, so there is nothing to add.

## 16. Where does the eye go first? (film and games; a measurement)

**The principle.** Film makers light a scene so that the eye lands on what matters: it goes first to what is brighter or more colourful than its surroundings. On this map that should be the short times.

**Sources, abstracts only.** [Weather maps 2009](https://doi.org/10.1080/00045600903362378): making the important things stand out changed where beginners looked and how fast they answered, but not how often they were right. The reading-maps note has the evidence on colour scales; its five simulated readers (language models, not people) first took pale violet (6 to 8 h) for nearer than dark red (4 to 6 h).

**Trial** (`eye-catch.js`, `eye-catch.py`): one starting place each (Berlin, Munich, Frankfurt, Leipzig), three views, phone-like width. Two simple estimates of what catches the eye: contrast with the surroundings at several sizes, and distance from the picture's mean colour. Of the tenth of the picture that catches the eye most, this share lies in the quickest and in the slowest quarter (25% would be no preference):

| View | Quickest, now | Slowest, now | Quickest, deeper violet | Slowest, deeper violet |
|---|---|---|---|---|
| all of Germany | 49 and 71% | 15 and 4% | 58 and 89% | 17 and 3% |
| central Germany | 11 and 26% | 43 and 51% | 13 and 44% | 41 and 32% |
| around Göttingen | 29 and 43% | 38 and 47% | 32 and 42% | 36 and 47% |

(First figure: contrast; second: distance from the mean colour.)

![Central Germany from Berlin: colours of today, and violet that begins deeper](../trials/games-film/eye-catch.jpg)

- **Seen as a whole, the map does what it should.** Under 2 hours catches the eye most, although nothing was designed for it.
- **Closer in and far from the place it turns round.** There the palest violet shines beside the darkest red.
- **A deeper violet** (from #a78bd0 instead of #dcc6f7; lighter still means shorter) makes the picture calmer to my eye, but by the contrast estimate it changes almost nothing. The jump from dark to pale at 6 hours is the cause, and it belongs to the chosen scale.

**So:** no change proposed. The slider "Show tiles" already takes the slow areas away for whoever wants that. If the colours are ever looked at again, the start of the violet is the first thing to try.

**Limits.** Computed estimates, no eyes tracked. In the view of all Germany only about one point in eight could be read, because only the first tile of each cell is loaded there. Not checked: whether the deeper violet stays apart from blue for colour-blind people.

## 17. Splits: how much of the time is waiting for the departure (speedruns; a literal method)

**The principle.** Whoever plays a game against the clock does not only look at the total. The time is split into sections, and one sees at once where it was lost.

**Here.** The page's time is an average over all moments of setting out, so it holds the wait until the next departure. The page says so in one general line, but nowhere how much it is. Whoever plans by the timetable can spend that part at home. It is also why our time is longer than the one a journey planner shows.

**Sources.** Abstracts only. [28 stops in Zurich 2007](https://doi.org/10.3929/ethz-a-005704674): even where something runs every 5 minutes, some people look at the timetable first; with longer gaps they come close to the departure. [Buses in Austin 2009](https://doi.org/10.3141/2111-19): from 11 minutes between buses people come less and less at random, from 38 minutes all of them plan. So for most trips on this map the wait is real, but it is hardly spent at the stop.

**Trial** (`splits.c`, `splits-engine.patch`, `splits.py`): 16 cities, every 40th tile, Monday to Thursday, 6 to 22 h. The search already knows for every moment which departure is taken; a few added lines add up the wait for it.

| Average to the place | Waiting for the departure, middle tile | 1 in 10 tiles more than | Share |
|---|---|---|---|
| 30 to 60 min | 8 min | 14 min | 18% |
| 1 to 2 h | 15 min | 26 min | 17% |
| 2 to 3 h | 21 min | 30 min | 14% |
| 3 to 4 h | 27 min | 40 min | 13% |
| 4 to 6 h | 33 min | 52 min | 12% |

- "From the place" gives nearly the same.
- Examples to Frankfurt: Freiburg 2 h 48, of it 23 min; Darmstadt 35 min, of it 11; Deggendorf 5 h 33, of it 52.
- **Two tiles with the same average can differ:** half of all pairs by more than 8 minutes of waiting (7 "from"), one in ten by more than 28 (20). Near Frankfurt two tiles with about an hour have 6 and 16 minutes.
- **The colours could stay.** Counting only the travelling, 2.6% of the pairs that lie 10 minutes or more apart would change places (1.5% "from").
- Checked a second way for two cities, 300 tiles each, 6 to 16 h, minute by minute (`splits-check.c`): 0.2 min apart on average, 2.2 at most.

**What it could look like.** On the card only: "2 h 41 on average by day, about 2 h 17 if you check the timetable". The map stays as it is.

**Would a visitor notice it, and miss it?** Notice: only on the card. Miss: probably whoever compares with a journey planner and wonders why ours takes longer.

**Where it breaks down.** Only the wait before setting out is counted; waits at changes stay in the travelling. The split into walking, riding and changing would need the search to remember more; not tried. Not tested with people.

**Trial on the card** (`wait-on-card.patch` for the state 29edef6, off by default; switch: `#trials=1&wait=on`; tested with `wait-on-card.js`).

![The card today; with the line for one place; for four places](../trials/games-film/wait-on-card.jpg)

- One added line below all times of the card. With several places it is the average with their weights, with "Longest trip" that of the longest trip. While comparing, with a long list or while times are missing the line is left out.
- **It means the same in both directions:** the wait is always at the start of the journey. "From the places": at the place, before a person sets out. "To the places": in the chosen tile.
- "To the places" with several places still says "you": one home, one person, several destinations.
- Tried at phone size: one and four places "from the places", four places "to the places" and "Longest trip"; no errors.
- The page works it out only for the chosen tile, from times it already holds; nothing is downloaded for it. The code for one tile was compared with the measurement above for 1,997 tiles, both directions, all 24 hours: no difference. About 0.01 ms a tile natively; not measured on a phone.
- When it goes live, `tiles.wasm` needs a new address: with an older copy of it kept in the browser the line would end in an error.
- **It also explains own limits** (fair-division note, section 27): whoever says "at most 45 minutes" usually means without this wait.
- **Wording and spot changed after two reading tests** (`research/card-words.md` of the reading notes; four, then two fresh language-model helpers, not people). Now below the parts of the day and the bars: "on average about 2 h 17 if you check the timetable", for several places "from the places" "about 3 h 08 if everyone checks the timetable" (short, so that it stays one line on a phone). It gives the time to plan with. The first wording, "of it about 23 min until the next departure", came last: it was read as a live display. Directly below the average the line was understood, but readers then took "Morning 2 h 44 ..." at first for times with a timetable. In its present spot and wording it has not been read by anybody yet.
- **Still open:** nowhere does the card say that the first time includes the wait; both last readers missed the reason.

## 18. Time lapse: watch the reach grow (film; a literal method)

**The question.** What makes people look further without being told to? Games hide the land in fog, or put something on the horizon that one wants to see up close.

**Looked at and left out.** Fog: hiding land until it has been visited makes the map worse for its main use, and the owner wants far places neither faded nor marked. Things on the horizon: other notes have them (minutes at the summits, late for its distance). A next question on the card: the page has one, "Where is it quicker than here?".

**The principle.** A time lapse shows something slow in a few seconds. The movement shows an order that a finished picture hides: what comes first, what later, and where it jumps ahead.

**Here.** One button beside "Show tiles". The slider then runs by itself from the shortest time to "all", and the coloured area grows out of the place. Only on request, it can be stopped, and at the end everything is shown as before.

![From Frankfurt within 1, 2, 4 and 6 hours](../trials/games-film/time-lapse.jpg)

**What it shows.** After 2 hours the reach has arms along the railways. Within 4 hours the area around Hannover lights up as an island, while most of the land before it is still empty. In the finished map one has to look for that.

**Trial** (`time-lapse.js`: moves the page's slider stop by stop, phone size, one place). The page's own work per step is 28 ms, with a processor slowed four times 106 to 125 ms (middle step). Until the picture stood it took about half a second, but there the processor also had to draw the graphics; what a real phone needs is open. The slider has over 100 stops, so a film of 6 to 8 seconds would use about every fourth.

**Sources, abstracts only.** [Animated maps against rows of still ones 2006](https://doi.org/10.1111/j.1467-8306.2006.00514.x): people found moving groups faster and more often with the animated ones. [A library shown in five pictures 2012](https://doi.org/10.1145/2207676.2208607): several ways in and a playful approach invited open-ended looking around. [Interviews with players 2019](https://doi.org/10.1145/3311350.3347148): not knowing what comes keeps them going, mainly out of curiosity and the wish to master something. None of them tested travel times.

**Would a visitor notice it, and miss it?** Notice: yes, the button and even more the film. Miss: no, whoever drags the slider sees the same. It is for looking around and for showing the map to others.

**Where it breaks down.** It is a film of a limit that grows, not of a journey: the times are averages, nobody is at all these places at once. With several places the area does not grow out of one point. For people who have asked their device for less movement it must not run by itself. Not built, no button drawn, not tested with people.

## 19. The first tap comes closer (strategy games; a literal method)

**The question.** Games explain a thing in the second it is needed. Where does a first visitor of the map need that?

**No guided tour.** [Eight tutorials in three games, more than 45,000 players, 2012](https://doi.org/10.1145/2207676.2207687) (abstract): in the most complex game they raised the playing time by up to 29%, in the two simpler ones they did not help noticeably; what can be found out by trying needs no tutorial. [Introductions to charts, 596 people, 2022](https://doi.org/10.1016/j.visinf.2022.07.001) (abstract): no significant gain in right answers overall, but a gain for the least familiar chart. So it is better to make trying safe than to explain more.

**What we found by trying the page as a first visitor.** It says "Search or tap the map to choose a place" and shows all countries. On a phone one point of the screen is then 11 km wide (laptop: 5 km), and no town is named. A tap in the middle, in the sea, answers "That point is outside this map."

**The principle.** On the world map of a strategy game a tap does not choose a house; it takes you to the region. Only near by it chooses. The same gesture does what makes sense at that distance.

**Here.** As long as there is no place yet and the map is far out (below zoom 7), a tap comes three steps closer and says what is next: "Closer. Tap your area again.", then "Now tap the exact spot." With a place, or nearer, a tap works as today.

![From the opening view to Munich with three taps](../trials/games-film/first-tap.jpg)

**Trial** (`first-tap.patch` for 29edef6 and the state after it, off by default, `#trials=1&firsttap=closer`; `first-tap.js`). Twelve towns in six countries, twice each, phone size, real taps in the page. The finger lands by chance beside the wish (8 pixels standard deviation each way, an assumption).

| | today | trial |
|---|---|---|
| chosen tile beside the wished town, middle | 84 km | 1.5 km |
| farthest | 272 km | 5.6 km |
| no tile chosen | 4 of 24 | 1 of 24 (the town had left the view) |
| taps | 1 | 3, once 4 |

Also tried: laptop size; with a place already chosen (a tap works as before); without the trial (as before). No errors.

**Would a visitor notice it, and miss it?** Notice: yes, whoever taps first. Miss: whoever ends up far from their town, or in the sea, today. Whoever searches or zooms in by hand first meets nothing new.

**Where it breaks down.** The simulated visitor knows where the town lies on a map without names; real ones may be farther off, and then have to move the map. How many tap before they zoom or search is not known. Whoever wants any tile far out needs two more taps. The page was run at 29edef6; for the newest state only the patch was checked to apply. Not tried on a real phone nor with people.

## 20. Out, across and in (film; a literal method)

**The principle.** Before a film goes into a house it shows the street: the establishing shot. Viewers then know where they are.

**Here.** Whoever searches a place is taken there in a straight line, always in 0.6 s, however far it is. From Frankfurt to Berlin unknown villages rush past; at the end one is in Berlin without having seen where it lies. "Out, across and in" pulls back until both are nearly in sight, moves over, and goes in. The map library has this movement ready (`flyTo`).

![Above the straight way, below out, across and in; Frankfurt to Berlin after 0, 10, 20, 40 and 100% of the time](../trials/games-film/flight.jpg)

The pictures were painted in peace afterwards; in the movement itself the colours can lag behind.

**Trial** (`flight.patch`, off by default, `#trials=1&flight=outandin`; `flight.js`; phone size). "Blind" is the share of the time with neither start nor destination in sight.

| from | to | straight: blind | out and in: blind | out and in: time |
|---|---|---|---|---|
| all of Europe | Darmstadt / Berlin | 72 / 61% | 0 / 0% | 1.3 / 1.3 s |
| Frankfurt, zoom 9 | Darmstadt / Berlin | 0 / 80% | 0 / 9% | 0.5 / 1.3 s |
| Frankfurt, zoom 12.5 | Darmstadt / Berlin | 37 / 83% | 0 / 6% | 0.8 / 1.8 s |

- The library's own speed takes 4 to 6 s for the far ways, too long; the trial goes more than three times as fast.
- For devices that ask for less movement the library jumps at once, as today.

**Sources, abstracts only.** [Bederson and Boltman 1999](https://doi.org/10.1109/infvis.1999.801854): with a moving instead of a jumping view people could better rebuild from memory where things lay, and were not slower. It does not compare two ways of moving. [Smith 2012](https://doi.org/10.3167/proj.2012.060102): cuts are followed when they meet what the viewer expects next.

**Would a visitor notice it, and miss it?** Notice: a little, as a calmer way. Miss: hardly; whoever searches Berlin mostly knows where it lies, and after "Add" the page pulls back anyway and shows all places. It helps with places one does not know.

**Where it breaks down.** Up to 1.2 s later at the goal, every time. Large movements make some people dizzy. Weaker phones may not show the movement smoothly. Not tried on a phone nor with people. The page was run at 29edef6; the patch was made for the state after it. A list or a link opens without movement and stays as it is.

## 21. "Look here": showing one spot to others (games; a literal method)

**The principle.** In team games one tap on the map puts a mark there that all others see, a "ping". It says "here", and words are not needed.

**Here.** A group that looks for a meeting place talks about spots: "what about Göttingen?" Today the page can pass on only ready-made lists. Somebody who has found a good tile must describe it, and the others must find it again.

**Trial** (`show-spot.patch`, off by default, `#trials=1&look=on`; `show-spot.js`). The card of a tile gets the button "Show this spot to others". On phones it is meant to open the phone's own share window (not tried), elsewhere it copies a link like `#spot=51.5368,9.9237`. Whoever opens it sees "Look here" at the spot, and:

- **with places of their own** (they are still in their browser): at once their own time to it, with place and spot in view;
- **on a first visit:** "Somebody shows you this spot. Search where you start, and you see how long it takes you." After the search the card of the spot comes back with their time;
- **with a ready-made list loaded by the sender:** the list travels along, as in "Copy link".

![From the left: the sender with the button; first visit; the same after searching Köln; somebody whose place is Munich; with a ready-made list](../trials/games-film/show-spot.jpg)

**What the link holds.** The middle of the tile, a ready-made list and its view if one is loaded, and the trial switches. Not the sender's own places: this keeps "own places never travel in a link". The button is missing on tiles that are own places. The part after `#` is not sent to the site's server; the background map learns which part of the map is looked at, as always.

**Tried** in the browser, phone size, with four visitors, without errors; the address search was answered by the test itself. "Look here" is free to see at 390 x 844 and on a laptop. At 360 x 640 the card covers it. The first version hid the spot under the card at every phone size; that is why the badge and the space for the card came in.

**Sources, abstracts only.** [Leavitt and others 2016](https://doi.org/10.1145/2858036.2858132): 84,489 players, 10,293 matches; more pings go with better play, but less and less so. [Wuertz and others 2017](https://doi.org/10.1145/3025453.3025967): survey of 167 players; pings count as essential for winning, drawing on the map does not. So: a point, no drawing tools. Both are about quick games, not about planning a meeting.

**Would a visitor notice it, and miss it?** Somebody who plans alone: no. A group: probably yes, because everybody sees their own time without telling anybody where they live. That is my judgement, nobody was asked.

**Where it breaks down.**

- Each person sees their own time; nobody sees all times together. For that the places would have to travel, which is decided against.
- A tile near somebody's home can be passed on; that is the sender's choice.
- After loading, the spot is gone from the address (as with other parts the page does not keep), so a reload loses it.
- A third button makes the card longer.
- If a list travels along and the receiver has places in no list, the page asks before it replaces them; the page has done so before, but it was not tried here.
- The patch was run on 29edef6; on the newest state it was only checked to apply. Its line in `TRIALS` must be joined by hand with those of the other patches.

## 22. Undo: trying out without fear (games; a literal method)

**The principle.** Some games let the player turn time back after a mistake. Mistakes then cost little, and people try more.

**Today on our page.** The ✕ beside a place takes it away at once, with its name and weight, without a question and without a way back; it stands close to "show on the map". The bigger steps (clear all, load a list over places that are in no list, write over or delete an own list) stop with a question box, and after "OK" there is no way back either.

**Trial** (`undo.patch`, off by default, `#trials=1&undo=on`; `undo.js`). After the ✕ the page says "Removed Grandma. [Undo]" for 15 seconds. That is the small version, and the one that is kept. A wide version did the same for the other four steps and took their question boxes away; it was tried too and then dropped (below).

![On a phone: Grandma was removed, the note offers Undo](../trials/games-film/undo.jpg)

**Tried** at phone and laptop size, without errors. The first line is the version that is kept (tried again after the cut: 1.2 s), the others the wide one:

| step | question today | with the trial | map complete again (phone size) |
|---|---|---|---|
| one place, by its ✕ | none | everything back | 1.1 s |
| clear all | one | everything back | 1.4 s |
| ready-made list over the places | one | everything back | 5.2 s |
| own list written over | one | everything back | 1.2 s |
| own list deleted | one | everything back | 0.6 s |

"Everything" is places, names, weights, order and own lists; the view of the map is set back too. The column "question today" is read from the code, only the first line was tried. On the laptop it took 2 to 6 s, and 19 to 23 s after "own list deleted"; there the list had been loaded just before, so its calculation was probably still running (not looked into).

**A trap found on the way.** Whoever removes one place, changes something else and then presses Undo would lose the later change. So the offer ends with the next change of the places or lists.

**Sources.** [Never use a warning when you mean undo](https://alistapart.com/article/neveruseawarning) (an essay; search summary read): people press "OK" out of habit, so a question protects less than it seems. [A study of rewinding in a story game](https://researchdiscovery.drexel.edu/esploro/outputs/journalArticle/From-immersion-to-metagaming-Understanding-rewind/991019168052804721) (60 people; search summary read): turning back did not harm engagement. I found no measurement of undo against question boxes.

**Would a visitor notice it, and miss it?** Notice: only after a wrong tap. Miss: then yes, above all the ✕, where nothing helps today. How often it happens is not known.

**Where it breaks down.** One step back only, for 15 seconds; whoever notices later is too late, and a reload ends the offer. Another note of the page can take its place. Cleared or replaced places, wrong weights and changed parts of the day do not come back. The wide version was dropped because without a question somebody who misses the note loses more than today. Run on 29edef6; on the newest state only checked to apply; the line in `TRIALS` must be joined by hand.

## 23. Answer first, then compute (games; a literal method)

**The principle.** A game answers a pressed button at once, with a movement or a sound, even if the real result takes longer. Players call this "game feel": the button feels alive.

**Measured on our page** (`tap-answer.js`; phone size, processor slowed four times as a stand-in for a slow phone; milliseconds from the finger lifting to the first visible change; two runs of five taps):

| tapped | first answer today | with the trial | new picture of the map, today | with the trial |
|---|---|---|---|---|
| part of the day | 195 to 290 | 44 to 82 | 328 to 569 | 365 to 557 |
| direction | 137 to 222 | 36 to 76 | 208 to 330 | 225 to 291 |
| kind of day | 123 to 170 | 30 to 92 | 196 to 246 | 213 to 316 |
| remove a place (two taps) | 308, 357 | 175, 206 | 454, 634 | 265, 423 |

**Why.** The button changes at once in the program, but the same piece of work also recolours the map. The browser can show the button only when all of it is done.

**The change** (`answer-first.patch`). The page lets one frame be painted, then works out the map. Several taps before that frame are worked out once. The table above is from a first version with a trial switch, on 29edef6; the patch kept here has no switch and is made for b27e2551, where the page lies in `docs/trial/`.

**Measured again on b27e2551** (five places instead of two, so more work; three taps each; first answer in milliseconds, before and after):

| tapped | before | after | new picture of the map, before | after |
|---|---|---|---|---|
| part of the day | 376 to 408 | 41 to 108 | 835 to 903 | 764 to 933 |
| direction | 231 to 250 | 30 to 46 | 396 to 419 | 376 to 472 |
| kind of day | 246 to 273 | 34 to 73 | 412 to 435 | 384 to 409 |
| remove a place | 432 to 520 | 179 to 209 | 621 to 740 | 649 to 878 |

**Is the map the same in the end?** (`answer-same.js`) Yes. Three quick sequences of taps with the map complete, and quick taps 50, 300 and 900 ms after a new place (at 50 and 900 ms the first calculation was still running). A first comparison said "different" and was followed up: it had asked for the finest tile held at each point, and which fine tiles are loaded ahead varies from run to run, with the old page against itself too. No tile ever had two times of its own, every point in view had a time, and the painted map was the same to the pixel in three runs of each version.

**The slider "Show tiles": tried, no gain.** Its label follows the finger about 0.3 s late here. Doing the map after the frame made that 0.5 to 0.6 s, so the slider stays as it is. Most of the delay seems to be this computer drawing without a graphics chip; it needs a real phone.

**How fast is fast enough?** [Kaaresoja and others 2014](https://doi.org/10.1145/2611387) (abstract) tried delays from 0 to 300 ms on touch buttons. For what one sees they recommend 30 to 85 ms; the buttons were rated clearly worse from 100 to 150 ms on. Today's switches lie above that line on a slow device, with the trial mostly below. They count from the touch, we from the lifting of the finger, so ours is the kinder count.

**More effects?** Sparks, shaking and sound are the other half of game feel. [Juul and Begy 2016](http://www.jesperjuul.net/text/juiciness.pdf) (abstract): players rated the version with many effects higher and played worse. Not for us: our map is to be read.

**What was already good, or could not be judged.** Closing the card 25 to 41 ms, opening the panel 49 to 110 ms. A tap on a tile took 221 to 292 ms here, but the page's own part is only about 20 to 70 ms; most of the rest is this computer drawing the map without a graphics chip. That needs a real phone.

**Would a visitor notice it, and miss it?** Nobody would name it. On slow phones the switches should feel quicker; on fast devices the difference is probably too small to see.

**Where it breaks down.** For a moment the button already says "Evening" while the map still shows the old part of the day. Removing a place stays at about 190 ms. All numbers come from a slowed computer, not from a phone. Whoever tests the page right after a tap must ask `isComplete`, which now also waits for that frame.

## 24. To all places and back (games; a literal method)

**The principle.** In many games one key opens the whole map, and the same key leads back to the exact spot. Looking up where one is costs nothing, because the way back is sure.

**Today on our page.** Whoever looks closely at a town no longer sees the own places. The page shows all of them only after a place is added, or a list or link is opened. The way out is pinching or the − button: from zoom 11 at Göttingen with Berlin, Frankfurt and Hamburg six taps on a phone, five on a laptop. Then the town has to be found again.

**Trial** (`overview.patch`, for b27e2551, off by default, `#trials=1&overview=on`; `overview.js`). A small button under + and −. It is there only while a place is out of view. One tap shows all places, the next leads back. The way back ends as soon as the map is moved in any other way.

![Left: looking closely at Göttingen, with the new button. Right: after one tap all three places, and the arrow back](../trials/games-film/overview.jpg)

**Tried** at 390 x 844, 360 x 640 and 1366 x 768 without errors: back at the same middle and zoom every time (compared to three and two decimals); without places the button does not appear. The first version put Berlin and Hamburg under the open card; now the places go between the card and the colours.

**Why not a small overview map in the corner?** [Hornbæk and others 2002](https://doi.org/10.1145/586081.586086) (abstract, 32 people, two maps): 80% preferred having one, but with one of the two maps they were faster without, and going back and forth between the two windows took time. [Burigat and others 2008](https://doi.org/10.1145/1409240.1409257) (abstract, mobile devices): it is worth its space only if it shows something useful for the search and the map itself gives too little orientation. Our map has names and borders, and little space on a phone.

**Together with the signs at the edge (15).** The signs say where the places lie, the button brings them into view. The button also works with 49 places, where the signs become clutter.

**Would a visitor notice it, and miss it?** Notice: yes, it appears just when a place leaves the picture. Miss: groups that compare several towns, probably; with one place hardly. My judgement, nobody was asked.

**Where it breaks down.**

- At 360 x 640 the open card leaves too little room: one of three places was to be seen, the others lay under the card or the colours. On the laptop the colours covered one of three.
- The sign on the button has to be guessed; the words come only when a mouse rests on it, or from a screen reader.
- The button is as small as + and − (29 pixels); for a finger that is tight.
- A button that comes and goes can also distract.

## 25. Onion skin: the border from before stays as a line (animated film; a literal method)

**The principle.** Animators draw on thin paper over a light, so that the drawing before shines through the new one ([onion skinning](https://en.wikipedia.org/wiki/Onion_skinning), search summary read). They see what has moved without leafing back.

**Today on our page.** Whoever switches from Mon–Thu to Sunday sees a new map, and has to remember the old one.

**Here.** The slider "Show tiles" stands at "within 1 h". After the switch to Sunday the colours show where one still gets in an hour, and a thin line shows how far it went on Mon–Thu. Grey inside the line: lost on Sunday. The travel times stay readable, unlike in a map of differences.

![Kassel above, Münster below. Left: Mon–Thu, all tiles. Middle: Sunday within 1 hour. Right: Sunday within 2 hours. The line is the border of Mon–Thu](../trials/games-film/onion.jpg)

**Measured** (`onion.js`, on b27e2551, "from the place", without nights, share of the Mon–Thu area in the picture):

| from | within | lost on Sunday | gained |
|---|---|---|---|
| Kassel | 1 h | 39% | 0% |
| Kassel | 2 h | 27% | 1% |
| Münster | 1 h | 44% | 0% |
| Münster | 2 h | 26% | 1% |

At 2 hours the picture cuts off a part of the area around Münster.

**Two attempts.** The first line, over the map with all its colours, was a tangle: up to 70 separate pieces. It became readable only with the slider set, and after leaving out pieces and holes under 60 samples (one sample is 2 by 2 pixels). So small islands are missing in the line: 2 to 15% of the area, counted against the Mon–Thu area.

**The trial in the page** (`before-line.patch`, now for fa0cb389, off by default, `#trials=1&before=on`; `before-line.js`). The border is read from the finished picture of the view before, so no travel time is calculated for it. A sentence below the colours says what the line is: "Line: Mon–Thu, within 1 h".

![Sunday within 1 hour from Münster; the same closer; two places, zoomed out, within 4 hours](../trials/games-film/before-line.jpg)

- **It comes** when the day, the direction or the ticket changes while the slider is set. The next change replaces it.
- **It goes** when the slider moves or a place is added. Also built in, not tested: another part of the day.
- **Tried** on phone and laptop size, one and two places, near and zoomed out, without errors. Also together with two other trials, the faded old colours and the saved picture; the picture carries the sentence about the line.
- **Cost:** 32 to 113 ms once per switch, on the slowed processor (4 times) 83 to 172 ms on the phone size and 144 to 241 ms on the laptop size. Today that comes before the button answers; with "answer first" (23) it should come after it (the two were not tried together).

**What is known.** [Gleicher and others 2011](https://doi.org/10.1177/1473871611416549) (abstract) sort all ways to compare pictures into side by side, one over the other, and showing the difference itself. This is the second way. [L'Yi and others 2020](https://doi.org/10.1109/tvcg.2020.3030419) (abstract) looked at 127 papers: the results on which way works best partly contradict each other. The difference itself is in `ideas/medical-imaging.md` (3), switching without a blank in `ideas/perception.md` (6); the line can go with both.

**The same line would fit** other switches: "to" and "from", D-Ticket only, or before and after a further place. Not tried.

**Would a visitor notice it, and miss it?** Notice: yes. Miss: whoever looks for a home and has only looked at weekdays, I think; nobody was asked.

**Where it breaks down.**

- Without the slider set there is no single border, so no line. Whoever switches first and sets the slider afterwards sees none either.
- The line covers the picture painted before the switch (the screen and a margin). Whoever then moves far away or zooms out finds no line there.
- It follows small squares, not the edges of the tiles; close up that shows.
- It passes over names of towns.
- Where a timetable lacks its Sundays, the line would show a loss that is not there.

**Dropped before it: the rough sketch.** Animated films go from a rough drawing to a clean line; the thought was to show in the same way what is still being calculated. `ideas/perception.md` (10) already has the problem and a repair.

## 26. First level: only what already works (games; a literal method)

**The principle.** A good game does not explain all its buttons at the start. The first level offers only what is needed there; the rest comes when it does something.

**Today on our page.** Before the first place is chosen, the page shows 20 controls on the phone (panel open) and 21 on a laptop, without the + and − of the map. 14 and 15 of them change nothing on the map yet: direction, kind of day, the time slider, the hours, "Clear" and "Save as…". On the phone the panel even begins with direction and day, above the places.

**Trial** (`level.patch`, for fa0cb389, off by default, `#trials=1&level=first`; `level.js`). Until the first place these are kept back; 6 controls remain, and one line says what comes: "Then you can choose direction, day and hours." (Leaving the buttons for direction and day in view would take two rows.) With the first place all appear, and they stay for the rest of the visit, even if all places are removed. Whoever comes back with places, or by a link with places, sees everything at once.

![Phone and laptop, each today and in the trial](../trials/games-film/level.jpg)

The line "On trial" and the section "Trials" would not be there in the real page.

**Sources (abstracts only).**

- [Andersen and others 2012](https://doi.org/10.1145/2207676.2207687), over 45,000 players, three games: explanations made people play up to 29% longer in the most complex game and changed nothing clear in the two simpler ones. So: rather a simple start than a guided tour.
- [Leung and others 2010](https://doi.org/10.1145/1838562.1838563), 16 older and 16 younger people, an address book on a phone: with fewer functions at first, basic tasks were learned better, above all by older people. When the full version came, the tasks already learned went worse for a while.
- [Carroll and Carrithers 1984](https://doi.org/10.1145/358198.358218): with a word processor that locked away the typical wrong turns, beginners learned faster and did better in a test afterwards.
- [Shneiderman 2002](https://doi.org/10.1145/957205.957206) proposes such layers, with an interactive map in 3 layers as one of two examples.

**Would a visitor notice it, and miss it?** Nobody would notice that something is kept back. Whether the way to the first place is found more easily, only a trial with people can tell.

**Where it breaks down.**

- On the phone the panel is closed at the start, so there it matters only to those who open it first. The gain is mostly on laptops.
- Whoever wants to choose "to the places" or Sunday first, cannot.
- On the phone nobody sees the new controls arrive, because the panel is closed then. The change of a familiar page is also the weak point in the study of 2010.
- The controls also say what the page can do. The one line has to make up for that.
- `level.patch` and `before-line.patch` both add a line to the list of trials; the second one has to be joined there by hand.

**Dropped before it: the match cut** (joining two pictures so that the eye keeps its place). For jumps on the map that is idea 20, with the answer that hardly anybody would miss it.

## 27. Colour script: the day as four small maps (animated film; a literal method): not worth it around cities

**The principle.** Before an animated film is drawn, its colours are painted as one strip of small pictures, so that the whole course can be seen at once (from general knowledge, no source read).

**Here.** Morning, day, evening and night of the same view beside each other, instead of one after the other. The astronomy note (21 and 27) has the hours for one tapped tile; this would be the whole view.

![Kassel, Berlin and Münster in the morning, by day, in the evening and at night](../trials/games-film/strip.jpg)

**Measured** (`strip.js`, fa0cb389, from the place, Mon–Thu, about 8,000 points of the view), compared with "Overall", which leaves the nights out:

| from | | Morning | Day | Evening | Night |
|---|---|---|---|---|---|
| Kassel | same colour | 94% | 93% | 93% | 9% |
| | difference, middle | 0 min | -1 min | 0 min | +88 min |
| Berlin | same colour | 89% | 83% | 85% | 13% |
| | difference, middle | 0 min | -4 min | +3 min | +57 min |
| Münster | same colour | 94% | 92% | 93% | 2% |
| | difference, middle | 0 min | -1 min | +1 min | +88 min |

**So:** around these three cities three of the four pictures are the same to the eye. The strip would take space and show one thing: at night it is different.

**Then measured more widely, and it is not true everywhere** (`dayparts.js`; 5 cities and 10 small towns in 6 countries, both directions, Mon–Thu and Sunday; 60 maps in all, each about 75 by 160 km around the place, about 3,200 to 4,900 points). Share of the view in the same colour as "Overall", mean over the places:

| | direction | day | Morning | Day | Evening | Night |
|---|---|---|---|---|---|---|
| cities | from | Mon–Thu | 88% | 84% | 84% | 17% |
| | from | Sunday | 76% | 76% | 78% | 10% |
| | to | Mon–Thu | 84% | 84% | 83% | 6% |
| | to | Sunday | 75% | 74% | 76% | 11% |
| small towns | from | Mon–Thu | 73% | 65% | 67% | 13% |
| | from | Sunday | 72% | 62% | 70% | 15% |
| | to | Mon–Thu | 61% | 60% | 57% | 19% |
| | to | Sunday | 61% | 57% | 60% | 25% |

By place, mean of the four views. "Evening" in the last column: share of the view that takes at least 30 minutes longer than "Overall".

| place | Morning | Day | Evening | Night | Evening, 30 min longer |
|---|---|---|---|---|---|
| Berlin | 90% | 87% | 88% | 16% | 6% |
| Utrecht | 87% | 89% | 89% | 13% | 0% |
| Göteborg | 85% | 83% | 84% | 14% | 8% |
| Manchester | 74% | 73% | 78% | 4% | 4% |
| Lyon | 67% | 65% | 62% | 8% | 32% |
| Winterswijk | 89% | 84% | 87% | 10% | 2% |
| Bebra | 84% | 83% | 82% | 4% | 12% |
| Skjern | 80% | 74% | 75% | 8% | 15% |
| Waren (Müritz) | 71% | 66% | 65% | 7% | 32% |
| Machynlleth | 63% | 57% | 63% | 17% | 40% |
| Keswick | 60% | 46% | 56% | 14% | 39% |
| Mora | 58% | 53% | 57% | 39% | 56% |
| Prüm | 55% | 50% | 49% | 11% | 52% |
| Guéret | 56% | 49% | 53% | 40% | 61% |
| Cahors | 54% | 49% | 49% | 30% | 59% |

![Prüm and Keswick, to the place, Mon–Thu: morning, day, evening, night](../trials/games-film/dayparts.jpg)

**When the part of the day matters**

- **Night: always.**
- **Evening: around small towns off the main lines.** Violet, more than 6 hours, appears where the morning has none: most likely whoever leaves too late waits until the next morning.
- **The size of the town is not what counts.** Winterswijk and Bebra change as little as cities; Lyon changes more than they do.
- **Sundays more than Mon–Thu, "to the places" more than "from"**, as a rule. The strongest single case by day is Keswick, to the place, on Sunday: 19% the same.

**Limits.** Fifteen places, chosen by hand. Times over the sea have no tiles, so near coasts fewer points count. A missing timetable looks like a bad connection.

## 28. Subtitles: does every short message stand long enough? (film; a literal method)

**The principle.** Film has rules for how long a line must stand. One large film service asks for at least 5/6 of a second and at most 7 seconds, and in several languages for no more than 17 characters a second ([general rules](https://backlothelp.netflix.com/hc/en-us/articles/215758617), [Dutch](https://backlothelp.netflix.com/hc/en-us/articles/215350158-Dutch-Timed-Text-Style-Guide); search summary read).

**Studies (abstracts only).** [Kruger and others 2021](https://doi.org/10.1017/s0142716421000503), 12, 20 and 28 characters a second: the faster, the less was understood and the more lines were not read to the end. [Szarkowska and Gerber-Morón 2018](https://doi.org/10.1371/journal.pone.0199331), 74 viewers, 12, 16 and 20: most could keep up. Viewers wait for subtitles; a message on our page comes unexpected, so it should stand longer.

**Checked on fa0cb389**

- **Notes that go by themselves** stand for 6 seconds. The longest I found in the code, "The location is not available. Search or tap the map instead.", has 61 characters: 10 a second. "Link copied" stands 2.5 seconds: 4 a second.
- **Longer notes** and those with a button do not go by themselves, except the note about running trials.
- **The line at the bottom** (`subtitles.js`, list of 49 places, phone size): 2 texts in 72 seconds, none too short; the same on a processor slowed four times.

**So:** nothing to change. For new messages: at least 2 seconds, and one second more for every 12 characters; whatever asks for an answer stays.

**Limits.** The list of notes was read from the code by hand. No people. Whoever looks elsewhere on the map misses a note, however long it stands.

**Looked at before it and dropped, because others have it**

- The ghost of racing games, the last tile beside the present one: `research/difference.md` (branch `claude/research-reading-maps`).
- The overlays of city-building games, here "where am I stranded in the evening?": `ideas/living-navigation.md` (27), with a picture and a patch.

## 29. The trailer: what a chat shows with the link (film; a literal method)

**The principle.** A trailer shows scenes from the film, not its title alone. The page's trailer is the small picture that a chat puts beside a shared link; most new visitors will see it before anything else.

**Today** (`docs/index.html`, `preview-2.png`): three coloured hexagons, the name and one line. Name and line stand beneath the picture anyway. That there is a map is not shown. Where a chat cuts a square out of the middle, icon and name are cut off.

**Trial.** A picture from the real page, 1200 by 630 pixels, 0.15 MB: Berlin main station, Mon–Thu, the star with its arms along the railways, four colours explained (`link-picture.js`).

![Today and the trial, as wide preview and as square](../trials/games-film/link-picture-chat.jpg)

![The picture](../trials/games-film/link-picture.jpg)

- **The words stay in the middle 630 pixels,** so a square keeps them.
- **No town names and no motorway numbers:** at this size nobody reads them.
- **Nobody's own places:** the picture is the same for every link. A picture for each link would need a server, and own places never travel in a link.
- **To use it:** save the picture under a new name (chats keep old pictures for a long time) and change one line, `og:image`. Size and shape are the same as before.
- **The trial page** (`docs/trial/`) has no preview lines at all: a link to it, sent to testers, shows no picture. The same lines would help there.

**Reading.** [Meta's page on link previews](https://developers.facebook.com/documentation/business-messaging/whatsapp/link-previews/) (search summary): under 600 kB and at least 300 pixels wide; other sources say 300 kB. [Johnston and others 2016](https://openalex.org/W2554417035) (abstract), a survey on film trailers: people watch them for information, but for other reasons too. I found no study on link pictures that show the product against ones that show a logo, so the benefit is a judgement, not measured.

**Limits.** The chat in the picture is built by hand; no real chat was tried, and whether and how one cuts a square is not confirmed. "Longer" stands for everything beyond 2 hours. One city stands for a page that covers many countries. The picture grows old with the timetable and the colours; the script makes a new one.

## 30. Forgiving a near miss (games; a literal method)

**The principle.** Good jumping games let the figure jump a moment after it has left the ledge. The player meant to jump in time, and the game takes the intention, not the hair's breadth ([the maker of Celeste on forgiveness](https://maddymakesgames.com/articles/celeste_and_forgiveness/index.html), search summary).

**Here.** Who taps a town by the sea and lands a little beside the tiles gets "That point is outside this map.", although the town is on it. A fingertip hides the spot it taps. [Bi and others 2013](https://doi.org/10.1145/2470654.2466180) (abstract): touch has an error of its own that does not go away by aiming slowly.

**How often** (`forgive.js`, state fa0cb389, phone size; 1,500 simulated taps for each place and zoom, scattered around the town by 9 pixels in each direction, about 1.5 mm; that width is assumed, not measured). Share of taps that choose nothing:

| Zoom | 12 towns by the water | 2 towns at the edge of the tiles | 3 towns inland |
|---|---|---|---|
| 7 | 36% | 37% | 0% |
| 9 | 17% | 12% | 0% |
| 11 | 3% | 0% | 0% |
| 13 | 0% | 0% | 0% |

Of the 12, Konstanz is hit hardest (63% at zoom 7), then the island of Lindau (59%) and Westerland (57%).

**Trial** (key `nearmiss`, off by default; `near-miss.patch` for fa0cb389). A tap by finger that finds no tile takes the nearest one within 16 pixels, about a quarter of a centimetre.

![Near Warnemünde, the ring is the tap: today and with the trial](../trials/games-film/near-miss.jpg)

**Real taps in the page** (`near-miss.js`, zoom 8, six towns, 12 taps each): 49 of 72 chose a tile without the trial, 71 of 72 with it. Taps far out at sea still choose nothing and say so. With a mouse, which is exact, nothing changes. No errors.

- **Nothing is hidden:** the card names the tile and the map outlines it, as always.
- **It works together with "the first tap comes closer"** (19): that one leads to a zoom where misses are rare. This one also helps with every later tap, but only the simpler half of the problem: a tap that hits the wrong tile stays wrong.

**Taken as a repair, without a switch** (`near-miss-repair.patch` for `web/` of 1757ce92 with the patches say-loading, namesakes and honest-legend of the branch `claude/ideas-perception`). It goes by what the finger did, not by the kind of device. Checked with `near-miss-check.js`:

- A tap beside a tile opens the same card as a tap on that tile, 48 of 48: before the first place, coloured, grey through the filter, and "more than 24 h" (Outer Hebrides, Lofoten, Åland).
- Whenever the map moved, nothing was chosen: 18 drags and 12 pinches. An unsteady tap of up to 14 pixels, during which the map stands still, counts as a tap; Chromium decides that itself. Safari and Firefox not tried.
- To run it: the files of `web/` (without `index.html`) over those of `docs/trial`, beside them links `regions`, `tiles.wasm` and `vendor` to the packed names; `node near-miss-check.js SITE trial/`, last line "ALL AS IT SHOULD BE", about 3 minutes.

**Limits.** The nearest tile need not be the one meant; at Warnemünde it was one with 4 residents beside the estuary. At the border of a country without tiles, a tap just beyond it chooses a tile on this side. A search result or "My location" in the water still says "outside this map"; not changed. Taps are simulated, no people. Both trials switched on together were not tried.

## 31. Example before the first place (arcade machines; a literal method)

**The principle.** While nobody plays, an arcade machine plays by itself: whoever passes sees what the game is before paying ("attract mode", [overview](https://tvtropes.org/pmwiki/pmwiki.php/Main/AttractMode), search summary). As soon as somebody plays, the demo is gone.

**Here.** A new visitor sees a plain map of Europe, a search field and a legend for colours that are nowhere on the map. What the page does shows only after choosing a place and pressing a button.

**Trial** (key `example`, off by default; `example.patch` for `web/` of 1757ce92, also fits after the four repairs of 23 December). Without a place, one button stands under the search field: "Show an example: Berlin".

![Today; with the button; one tap later](../trials/games-film/example.jpg)

- **One tap** shows the colours around Berlin main station and the sentence "An example: how long it takes from Berlin. Now search or tap your own place."
- **The first own place takes the example's seat;** nobody has to clean up. The card's button still says "Show travel times from here", as for a first place.
- **The example is never kept:** after a reload it is gone and the button is back. With places of one's own, or with a link to a spot, there is no button.
- **By itself, like in the arcade, it does not start:** the example costs about 40 MB before compression (3 s here, without a slow line). That should be the visitor's choice.

**Checked** (`example.js`, phone and laptop size): reload, first and second own place, clearing, loading a list over the example; no script errors.

**Corrected on 24 December:** at the very spot of the example the card offered no button to make it one's own place. Now it does.

**Reading.** [Stoiber and others 2022](https://doi.org/10.1016/j.visinf.2022.07.001) (abstract), 596 people: a step-by-step introduction did not help with familiar pictures, only with the most unfamiliar one. That speaks for showing instead of explaining, and against a longer introduction. An example as a start was not tested there.

**Would a visitor notice it, and miss it?** Notice: at the first visit, at once. Miss: who comes with a link from a friend hardly; who comes from elsewhere and does not know what to enter, yes.

**Limits.** Not tested with people. While the example is shown the legend still says "From your places". Berlin is one choice; a visitor from France may think the page is about Germany. A tap in Kassel while the example is on first shows the time from Berlin, which is right but may surprise. Other trials switched on at the same time were not tried; the entry stands at the end of TRIALS like those of 25 and 26, to be joined by hand.

**Not taken further today, because others have it:** the card's length on the phone (`research/small-screens.md`, branch `claude/research-reading-maps`) and the warning about missing buses that comes with every tap (`ideas/astro-physics.md`, 29).

## 32. Continuity: what jumps although it should stand still? (film cutting; a literal method)

**The principle.** At a cut, everything that has nothing to do with the change must stay as it was: the glass in the same hand, the lamp in the same corner. Otherwise the eye looks at the mistake and not at the scene. (General knowledge, no source read.)

**Measured** (`jumps.js`, state 1757ce92 with the four repairs of 23 December, phone and laptop size). The place and size of every visible control, in every picture drawn, before and after 16 actions. Switches of the panel stand still in all of them. Two things move:

**1. On a phone the slider vanishes while a new result is awaited.** The legend shrinks from 146 to 99 pixels and grows again. It happens at the first change to another direction or kind of day, the results are kept after that. With three places (`steady-legend.js`):

| Slider gone after pressing | Today | With the repair |
|---|---|---|
| "to the places" | 12.5 s | 0 |
| "Friday" | 15.0 s | 0 |
| "Sunday" | 12.6 s | 0 |
| "from the places" (Sunday) | 11.6 s | 0 |

These seconds come from a slow test computer without a graphics chip; how long it is on a real phone was not measured.

**Repair** (`steady-legend.patch`, five lines in `main.js`; fits 1757ce92 alone and after the four repairs). As long as there are places to calculate, the slider stays where it is, grey, with its knob where the visitor left it. Without places it is hidden as before. Checked: two processor speeds, with and without a filter, clearing; no script errors.

**2. On a laptop the card of a tapped tile pushes the whole panel down** by 172 pixels at 800 pixels of window height, and "Night" and "＋ new" out of sight; closing brings them back. Whoever wants to see one tile at night and by day has to scroll in between. No repair made: where the card stands on a laptop is a question of design. It could stand on the map, as on the phone.

**Also on the interface state e61d6e95:** the patch fits and the slider stays (same test).

**Limits.** Chromium only. Small changes of the legend by one line (14 to 16 pixels, when its heading needs two) stay.

## 33. One voice in front (film sound; a literal method)

**The principle.** In the mix of a film one thing leads at any moment, mostly the voice; music and noises are turned down under it. If all are equally loud, nothing is understood. (General knowledge, no source read.)

**Counted** (`card-time.js`, page state e61d6e95, a tile in Magdeburg). On the card of a tapped tile six things are bold: the name, the average time and the four parts of the day. The time the visitor tapped for has the same size (12.5 pixels) as "14 residents in this tile". The loudest thing is the blue button.

**Trial** (key `cardtime`, off by default, `card-time.patch` for e61d6e95): the average at 21 pixels, with a small field in the colour the tile has on the map; the parts of the day no longer bold. Nothing is left out, no word changed.

![Left today, right the trial; one place above, three below](../trials/games-film/card-time.jpg)

- Bold things: 2 instead of 6. The card gets 8 pixels higher (297 to 305 with one place on the phone).
- The colour field ties the number to the map and the legend: the same colour stands in all three.
- Checked at phone and laptop size, one and three places; no script errors.

**Would a visitor notice it, and miss it?** Notice: at every tap. Miss: whoever taps many tiles one after the other and reads only the time.

**Limits.** Not tried with people. Not tried with "Longest trip", "Compare", "Best areas in detail" and the dark page. The blue button stays the loudest; that readers would rather have pressed "Where is it quicker than here?" is known (`research/card-words.md`, branch `claude/research-reading-maps`) and not touched here.

## 34. Save slots: which list am I working on? (saved games; a literal method)

**The principle.** A game remembers from which saved game one came. Whoever saves again is offered that one first, and is asked before it is written over. (General knowledge, no source read.)

**Tried** (`list-in-use.js`, page state e61d6e95). Two places saved as "Friends", then a third added:

| | Today | With the repair |
|---|---|---|
| The field above the places | "Load a list…", as if no list had ever been there | "“Friends”, changed" |
| "Save as…" suggests | nothing | "Friends", then asks "Replace your list “Friends”?" |
| Updating the list | only by typing exactly the same name; a slip makes a second list | Enter, yes |

![Left today, right with the repair, after a third place was added](../trials/games-film/list-in-use.jpg)

**Repair** (`list-in-use.patch`, about ten lines in `main.js`; also fits the interface state 4ab0d4b7, after `card-time.patch` and `steady-legend.patch`).

- **A ready-made list that was changed** is named too, but its name is not suggested for saving.
- **It ends** when none of the list's places is left, or when the list is deleted. The field then says "Load a list…" again.
- **A way back comes with it:** choosing "Friends" in the field loads the kept state again, after the question that exists already.
- Nothing is written over without the question. Nothing new is kept in the browser, so after a reload a changed list has no name again.

**Would a visitor notice it, and miss it?** Only who keeps own lists and changes them. For them it is an annoyance every time.

**Left out: a small picture and a date beside each list,** as games have them. The browser's own selection field cannot show pictures, and a name with the number of places does for a few lists.

**Limits.** Laptop size only; the field is the same on the phone. Not tried with people, nor with lists in a country that is switched off.

## 35. Taught by the level, not by text (games; no new trial needed)

**The principle.** Good first levels teach by what one does in them; text comes only where trying does not help. [Andersen and others 2012](https://doi.org/10.1145/2207676.2207687) (abstract), over 45,000 players, three games: tutorials lengthened play by up to 29% in the most complex game and did nothing significant in the two simpler ones. Their conclusion: not worth it where the rules can be found by trying.

**Counted** (`words.js`, interface state 4ab0d4b7): the words visible at each step up to the second place.

| Step | Phone | Laptop |
|---|---|---|
| First screen | 51 | 201 |
| A tile tapped | 84 | 169 |
| First place added | 93 | 160 |
| Another tile tapped | 121 | 173 |
| Second place added | 111 | 167 |

- **On the phone** the first screen holds one instruction, "Search or tap the map to choose a place". Nothing to cut.
- **On a laptop** 65 of the 201 words are two notes under "Hours that count": on time zones and on how the parts of the day are weighed. Before the first place they mean nothing. The trial `level` (section 26) hides that part until there is a place, and with it both notes.
- **On the card** the longest text is the warning about missing buses, the same at every tap. The astronomy session has a proposal for it (`ideas/astro-physics.md`, 29).

**Result:** no new trial. The count is one more reason for `level`. Together with the example (section 31) the first screen would show instead of explain.

**Limits.** Words were counted, not reading time or understanding. The study is about games, not about maps.

## 36. Own marks on the map (open-world games; a literal method)

**The principle.** In games with a large map players set signs of their own: here I want to come back. The game does not judge them, it only keeps them. (General knowledge, no source read.)

**The gap.** Ten language-model helpers in the roles of first-time users were shown the card (not people; `research/card-words.md`, branch `claude/research-reading-maps`). All ten looked for a way to remember the spot, and several would have pressed "＋ Add as place" for it. That does something else: the spot becomes a further place and changes every average.

**Trial** (key `marks`, off by default, `marks.patch` for the interface state 4ab0d4b7). A small button on the card, "☆ Mark this spot". On the map then stands a sign with a star and the time, its edge in the colour of the tile.

![The card; three marks by day; the same three at night](../trials/games-film/marks.jpg)

- **The times change with the switches.** From Frankfurt three marks show 43, 35 and 37 minutes by day and 1 h 10, 45 and 57 minutes at night. Without marks one would tap three times and keep the numbers in mind.
- **A tap on a sign** opens its card; there "★ Marked · remove" takes it away.
- **Fits the owner's decisions:** the page picks nothing, sorts nothing and compares nothing; only what the visitor marks is there. Marks are kept in this browser and never travel in a link.

**Corrected on 24 December:** in the first version (commit ebab6c5d) the marks lost their times when a switch was pressed while the map was zoomed out, because the page then works out no fine tiles. The patch now asks for the tiles of the marks in view, as the page does for the visitor's own places.

**Checked** (`marks.js`, phone and laptop size; zoomed in and out): marking, day and night, tapping, removing, reload, switched off; no script errors.

**Would a visitor notice it, and miss it?** Notice: a button on every card. Miss: whoever looks at flats or compares several towns, yes; whoever wants one time, no.

**Limits.** Not tried with people. A sign covers the name of the town below it; two marks close together cover each other when zoomed out. With all buttons the card gets one row higher. Not tried with many marks, a second trial at the same time, or on the dark page. If it is taken over, the privacy page needs a sentence on what is kept.

**Relief light, the first plan for this number, was dropped unbuilt:** the astronomy session had tried travel time as a shaded landscape (`ideas/astro-physics.md`, idea 37): the colours look smudged, and one sees hills where there are none. Walking the map with the arrow keys is there too (idea 38).

**Repaired on 24 December (found by the session on perception):** with the page open in two tabs, one tab wrote its old marks over those of the other. Three marks set in turns: two were kept, now all three (`marks-tabs.js`).

## 37. One place alone (games; a literal method)

**The principle.** In games with a group of characters one press switches from one to the next: the same world, seen by somebody else, in the same spot of the screen. (General knowledge, no source read.)

**Here.** With several places the map shows their average. "And how does it look for me alone?" is the next question in a group. Today one has to set the weight of everybody else to 0, or remove them, and undo it afterwards.

**Trial** (key `alone`, off by default, `alone.patch` for the interface state 4ab0d4b7). With two to six places a row of buttons stands above the colours: "All", then the names without "Hauptbahnhof". One tap shows that place alone, "All" goes back. The heading then says "From Berlin alone".

![Berlin and Frankfurt together, and Berlin alone; Sunday](../trials/games-film/alone.jpg)

- **Quick:** 0.5 to 1.0 s until the map is complete, as the results are in memory already (`alone.js`, laptop processor).
- **The map stays where it is,** so one keeps looking at the same spot.
- **Nothing is changed or kept:** places, weights and lists stay as they are; after a reload "All" is on.
- **Checked:** at five tiles the average of the three single maps is the map of all; another day while one is alone; the shown place removed; phone and laptop size; no script errors.

**Would a visitor notice it, and miss it?** Notice: groups, at once. Miss: groups, probably; with one place nothing is to be seen of it.

**Next to it:** "Your places at the same scale" (`ideas/astro-physics.md`, 42) shows the places side by side in pictures of their own, to compare how far each reaches. This one stays on the map.

**Limits.** Not tried with people. The legend gets 33 pixels higher on the phone. With five or six places the names are cut short. Not tried together with other trials, "Longest trip" or "Compare".

## 38. "Why did I lose?" One line for a surprising time (games): dropped

**The principle.** After a defeat some games show the decisive moment once more, with the reason. One then blames oneself and not the game. (General knowledge, no source read.)

**Here.** Somebody taps a village 40 km away and reads 4 hours. Is the page wrong? One line with the reason would help. Two reasons lie in the page already:

- **"Some hours are much quicker":** the average is spoiled by long waits.
- **"Nearby it is much quicker":** only the last stretch is slow.

**Measured** (`why.js`, page state 56b66084, up to about 90 km around three cities, on squares spread over the area, spots with 30 residents or more). "Surprising" is a time at least 1.5 times and 30 minutes longer than the middle of all spots at the same distance. "Explained" means that a reason accounts for half of the surplus.

| From | Spots | Surprising | Explained by quicker hours | By a quicker spot within 5 km | By one of the two |
|---|---|---|---|---|---|
| Frankfurt | 553 | 30 (5%) | 7% | 27% | 33% |
| Göttingen | 423 | 13 (3%) | 31% | 15% | 46% |
| Rostock | 127 | 9 (7%) | 44% | 0% | 44% |

**Dropped.** The line would stay silent in more than half of the cases in which it is wanted. Most often the whole surroundings are badly connected at every hour, and that the colours show already. For a full answer the page would have to know the journey itself, which it does not keep.

**Limits.** Few surprising spots (52 in all), three cities, one direction and day. The limits "1.5 times" and "half" are my choice.

**Next to it:** which places are surprisingly near or far for their distance is measured in `ideas/medical-imaging.md`, 5l.

## 39. "What do you want to play?" Doors at the start (strategy games): dropped

**The principle.** Many strategy games open with a few scenarios. Whoever picks one gets the right settings and need not know the switches. (General knowledge, no source read.)

**Here.** Three doors before the first place: a place to meet, a place to live, a day trip.

| Door | What it would have to set | Today |
|---|---|---|
| A place to meet | from the places, Monday to Thursday | is the setting at the start |
| A place to live | to the places | one switch |
| A day trip | Saturday or Sunday | one switch |

**What the switches change** was measured by the session on astronomy (`ideas/astro-physics.md`, 14, not repeated here): for lists of 8 cities the map of the wrong direction still has 88% of the tiles in the right colour, that of the wrong day 85 to 89%.

**Dropped.** A question before the first tap costs every visitor a step and spares some of them one switch. The way back exists already: whoever looks "to the places" with two or more places is asked whether they are looking for a place to meet.

## 40. Who travels longer? A line on the map (team games; inspiration)

**The principle.** In team games the map is easier to read when it shows the front: the line between the area of one team and that of the other. [Peché and others 2025](https://arxiv.org/abs/2507.19193) (read in full) work it out from the positions of the tanks. They want a line as simple as possible that single outliers do not bend.

**Here.** The colours say how far a tile is on average. They do not say for whom. With `#trials=1&front=on` a line runs where two of the places travel equally long. On either side stands who travels longer: "longer from Berlin", "longer from Frankfurt". With three places three areas meet in one point.

![A line between Berlin and Frankfurt, the same near Gotha, and three areas for three places](../trials/games-film/front.jpg)

**Why.** The session on reading maps found that almost every one of its (simulated) readers asked: who travels how long? Today only the card answers, for one tile at a time. The chart "Towns between two places" (astronomy) shows the same line, but not on the map.

**How.** Every 9 pixels the time from each place is read and smoothed with its neighbours, and the line is drawn where the longest trip changes from one place to another. Weights play no part. It works for two to six places, in both directions. When the same place has the longest trip everywhere in view, the legend says so.

**Is it true?** (`front-truth.js`, laptop size, all points in view, single times against the smoothed line)

| Places | Zoom | On the wrong side | By more than 15 min | The wrong ones, in the middle |
|---|---|---|---|---|
| Berlin, Frankfurt | 6.8 / 9 | 2.5 / 1.7% | 0.5 / 0.1% | 7 / 4 min |
| Hamburg, Stuttgart | 6.8 / 9 | 2.0 / 1.6% | 0.5 / 0.1% | 9 / 5 min |
| Göttingen, Kassel | 8 / 10 | 1.8 / 2.0% | 0.1 / 0.0% | 4 / 3 min |
| Berlin, Frankfurt, Hamburg | 6.8 / 9 | 3.4 / 3.1% | 0.8 / 0.1% | 7 / 3 min |

Close to the line the two trips differ by 3 to 14 minutes in the middle. So the legend says "about equally long".

**Checked** (`front.js`, phone and laptop size, Chromium): one place no line, two and three places, no line in view, the other direction, no script errors. All as it should be. Working out the line takes 0.03 to 0.15 s, after the colours.

**Where it breaks down.**
- The line is no recommendation. Along it nobody is worse off than the other, but both may travel far. The colours say that.
- It moves a little with the zoom, because it is smoothed on the screen.
- With four to six places it stays readable on a phone, as mostly the outer places have the longest trip. Six at most.
- No person has tried it. Some may take the line for a border or a railway.
- It costs memory, see below.

**What it costs in memory** (`front-memory.js`, phone size, 3 places, memory of the page's process, Chromium, two runs each).

| Way | At rest after six views | A small move of the country view |
|---|---|---|
| without the line | 673 to 677 MB | as ever |
| the page keeps all hours of every place | about 250 MB more (measured before the rest) | no extra time |
| hours fetched for each line and let go | about 100 MB more | about 8 s more |
| **one time a tile and place is kept, 2 bytes instead of 48** | **about 50 MB more** | **no extra time, nothing is fetched again** |

The last way is built in. For a moment after several quick jumps it can be about 200 MB more, as the page packs only when it is quiet. The highest use, in the country view, is not measurably higher; it varies by 200 MB from run to run.

## 41. The trail: back to where I looked before (games; a literal method)

**The principle.** Maps in games show where the player has been. Nobody has to remember it, and what has not been looked at stands out by itself.

**Sources** (abstracts only). [TrailMap 2013](https://doi.org/10.1145/2470654.2481417): people looking around on a map often go back to earlier spots, repeat searches or mark by hand; bookmarks set by themselves worked in a week of daily use. [Visit wear 2005](https://doi.org/10.1145/1054972.1055079): with visible traces, returning took less time and had fewer errors, in a view distorted like a fisheye. [Footprints 2009](https://doi.org/10.1145/1518701.1518957): the same for long texts; a short list of the latest spots is enough.

**Here.** Whoever compares three towns taps the first one again at the end. Zoomed out, that is another tile. Measured (`tap-again.js`, phone size, up to 4,000 pairs of taps a row, one place; the second tap is scattered by 9 pixels in each direction, about 1.5 mm, or by 4; both assumed):

| View | Same tile hit | Difference in the middle | More than 15 min different |
|---|---|---|---|
| country (zoom 5.8), 9 / 4 px | 0 / 1% | 28 / 18 min | 71 / 56% |
| region (zoom 8) | 4 / 17% | 9 / 5 min | 28 / 12% |
| city (zoom 10) | 28 / 57% | 3 / 0 min | 5 / 1% |

Leipzig. Frankfurt gives the same for region and city; in its country view only about 40 pairs had both times ready (62 and 51% over 15 min).

**Trial** (key `trail`, off by default; `trail.patch`, for 53ce9620 with the four patches of `fourth-list/`). The last eight tapped spots stay as small dots. A tap on a dot opens exactly that tile again. Nothing is stored, nothing is ranked, and the dots are in no saved picture.

![Four and eight spots looked at before, on a phone](../trials/games-film/trail.jpg)

**Checked** (`trail.js`, Chromium, phone and laptop size): tapping again 6 pixels beside leads back to the same tile, 4 of 4; 30 pixels beside chooses a new one; never more than eight dots; no dot on an own place; "Reset trials" takes them away.

**Would a visitor notice it, and miss it?** Notice: at the second tap. Miss: those who compare several spots, yes; that is what most of the page is for.

**Beside "marks" (36) and `changes`.** Marks are set on purpose, stay, and carry their time. The trail comes by itself and is gone after the visit. `changes` names the spot tapped before; the trail shows where it was. The table is also a warning for `changes`: in the country view, two taps a few pixels apart can differ by half an hour, so its sentence says something about two tiles, not about two towns. Therefore the rule in `fourth-list/5-changes-zoom.patch`: silent when a spot was tapped further out than zoom 8.

**Limits.** The dots could be taken for places of one's own. Someone who wants a new tile right beside a dot must zoom in. No people, no real phone, not tried together with the other trials.

**Also read for this** ([study with 254 players 2021](https://doi.org/10.1145/3474698), read in large parts): what looks out of place in a landscape drew the most visits; an explicit goal suppressed exploring, and once it was reached those players explored more than the others; finding something and getting nothing for it disappointed. For the page, as my conclusion: offers to look around belong after the first result, not before it, and a conspicuous spot should have something to say when it is tapped.

## 42. Small pictures of the choices (games, dropped)

**The principle.** Many games show each choice as a small picture of its result. [Small multiples, large singles 2013](https://doi.org/10.1111/cgf.12106) (abstract): with several alternatives side by side people needed fewer steps and looked at more of the possibilities.

**Here.** Each switch (to instead of from, Friday, Sunday, D-Ticket) would carry a small map of what it leads to. That only helps if the maps differ. Compared with the map now (`thumbs.js`, `thumbs.py`; share of the land that gets another colour; the points are a grid over one view):

| | to | Friday | Saturday | Sunday | Longest trip | D-Ticket only |
|---|---|---|---|---|---|---|
| Frankfurt | 12% | 3% | 9% | 9% | | 75% |
| Berlin, Munich and Cologne | 9% | 3% | 8% | 6% | 55% | 74% |
| a spot in the Rhön hills | 31% | 8% | 89% | 92% | | 74% |

![The same view with each choice, as small pictures](../trials/games-film/thumbs.jpg)

**Dropped.** From cities four of the pictures look like the one before; they would cost room and calculation and say "no difference". What does differ is known by its name (D-Ticket, longest trip).

**What remains, a hint only:** from the one country spot tried, Saturday and Sunday are another world, and nothing on the page says so to somebody who only sees Mon–Thu. "Say only what is unusual" (5zg, `claude/ideas-medical-imaging`) would say it for the tapped spot. One spot is no proof.

## 43. Everybody on the way: who has to leave first? (film; a literal method)

**The principle.** Parallel cutting: a film shows several people under way at the same time, all towards one place. The viewer sees at once who is close and who will be late.

**Here.** Tap a town with two to six places and press "Watch everybody set off". A clock runs backwards; whoever has the longest way sets off first, the others wait as white dots, and all arrive together. At the end: "To arrive together, Berlin sets off about 2 h 22 before Frankfurt." With "to the places" it is the way home: all start together and get home one after the other. An hour lasts 0.9 seconds, the whole film at most 9.

![Under way, everybody there, and who had to leave when](../trials/games-film/meet.jpg)

**What is known** (abstracts). Animations [rarely explain better](https://openalex.org/W109927178) than still pictures (2000), except where [the movement itself is to be learned](https://doi.org/10.1007/s11251-021-09541-w) (2021, 88 students). Of parallel cutting on maps nothing was found.

**So, honestly:** the bars on the card already hold the three times, and reading them is quicker. New is the question answered: not "how long?" but "who leaves when?", and that it can be shown to the group.

**Trial** (key `meet`, off by default; `meet.patch`, for 53ce9620 with the four patches of `fourth-list/` and `trail.patch`). While it plays, the card shrinks to name and clock; before that it hid the film on a phone. Whoever asked the device for less movement gets the last picture and the sentence at once.

**Checked** (`meet.js`, Chromium, phone and laptop size, three places): no button with one place; one is under way while others wait; the three times are those of the card; both directions; another tile, "Back" or closing the card ends it.

**Would a visitor notice it, and miss it?** Notice: yes. Miss: hardly; it is something to show around.

**Limits.** The dots move straight and evenly: they show when, not where along. The times are averages; for a real meeting everybody's own connection counts. Station names are cut short; names given by the visitor fit better. Not tried with people, on a real phone, with six places or with places close together, where the labels would cover each other.

## 44. What is this map about? Three missing words (film titles; a repair, no new switch)

**The principle.** The opening title of a film says where and when we are. For charts it is measured: [33 people's eyes followed over 393 charts, and thousands of descriptions, 2015](https://doi.org/10.1109/tvcg.2015.2467732) (abstract): titles and the text beside them should say the message.

**Tried** (`glance.js`: lists the words on the screen after opening a link, phone and laptop size). The empty page says "Travel times by public transport". But the heading changes with the first place. **Whoever opens the link of a ready-made list sees a coloured map at once, and no word on the screen says that it is about public transport**, neither on the phone nor on the laptop. The only hint is the small link "timetables and all sources". Times by car would look the same.

**Repair** (`by-public-transport.patch`, five texts in `web/main.js`). The line at the bottom of the phone, and at the top of the panel, says "By public transport from 49 places, Mon–Thu" instead of "From 49 places, Mon–Thu". The small text under the colours on the laptop says "Average travel time by public transport from door to door". No line more, no map covered.

![Left today, right with the three words, in the line at the bottom](../trials/games-film/by-public-transport.jpg)

**Checked.** Chromium, phone (390 wide) and laptop, three links. The longer lines ("D-Ticket only", one place alone, "now", places with weight 0) would be cut, so they stay as they are; with "D-Ticket only" the phone therefore still does not say it. **The first seconds count** (`seconds.js`, writes down what the screen says second by second on a first visit): with the first version the words came only when everything was calculated, after 45 to 90 seconds on the slow test machine; until then there was an empty map with "Calculating 49 places". So the line now says "Calculating travel times by public transport" while a list is calculated: there after one to two seconds. The number of places is lost there; the blue bar still shows the progress. The patch fits the branch the new page is built on (`research-walks-tiles`). Two checks there wait for a line that begins with "From" or "To" (`compare_check.js`, `site_check.js`); the patch lets them know the new wording too. Those changes are read for errors but not run: `compare_check.js` stops on the new page anyway, because it asks for a function (`allValues`) the new page no longer has.

**Looked at, nothing to do:** the preview a chat shows for the link. Its picture says "Travel Times. Door to door by public transport".

**Dropped:** the words in the heading above the colours. With "except nights" it becomes two lines and covers 14 more points of the map.

**Would a visitor notice it, and miss it?** Whoever knows the page: no. Whoever gets the link from a friend: yes. Not tried with people.

## 45. "Tap anywhere else" (explainers; a sentence, no new switch)

**The principle.** What a visitor is not told at the right moment stays unused: in three trials on news readers hardly anyone touched the filters (round eight), and [users of weather maps did not look for hidden functions, 34 people, 2019](https://doi.org/10.3390/ijgi8060256) (abstract). In puzzles a hint helps when it comes just when it is needed (round five).

**Looked at** (a first visit on the newest page: open, choose a place, tap another spot; phone and laptop size). Until the first place everything is said ("Search or tap the map", "Show travel times from here"). Then the map is coloured, the card says "This is your place." and the guidance stops. **Nowhere, not on the map, the card or in "About", does it say that a tap on another spot gives the exact time there.** Whoever does not try it has only the colours.

**Repair** (`tap-elsewhere.patch`, for 8d40d256 on `equal-countries-ui`; no switch). Two places, never both at once:

- **The card of the only place is open:** "This is your place. Tap anywhere else to see how long it takes to get there." (with "to the places": "from there").
- **No card is open:** the line where "Search or tap the map to choose a place" stood says **"By public transport · tap a spot for its time"**. While the page still calculates farther away: "Ready here · tap a spot for its time"; on a very narrow phone (320) "Public transport · tap for a time". This is the case after closing the card, after opening a list's link, and later if the trial `tidy` (`signs.md`) closes the card of the first place by itself.

It ends with the first time the visitor has seen for a spot, by a tap or with the mouse over the map. A place found by the search does not count: whoever adds two places by searching has never tapped the map. Then the line says "By public transport from 14 places, Mon–Thu" as before. Nothing is stored: at the next visit it stands there once more until the first tap.

![Left the card after the first place, right a list opened by its link](../trials/games-film/tap-elsewhere.jpg)

**Checked** (`paths.js`, `searchvisit.js`): Chromium; phones 390 and 360 wide, laptop; one place "from" and "to", a list by its link, two places by the search (phone). `link_check.js` was extended (first the hint, after a tap the old line, also at 320) and run: the parts on this line pass. Its check "the legend names the open list" fails here with and without the patch. Three mistakes found by these runs and repaired: no hint for lists, two lines at 320, gone too early after a search.

**Not tried:** with people; a real phone; `tidy` itself, which is not built yet (closing by hand stands for it). Not with a time filter, there the line names the filter. `site_check.js` and `compare_check.js` wait for the old line; the patch adapts them, not run.

**What it costs:** until the first tap the line does not name the list and the day; the legend above does say how many places and which day.

**Would a visitor miss it?** Many try a second tap by themselves. Those who do not would never learn what the page can do.

## 46. First visits by other paths (looked at, nothing to build)

One walk each on the newest page, by somebody who knows it; phone size.

| Path | What somebody wants | Where they hesitate | What is missing |
|---|---|---|---|
| Search "Darmstadt" | the map from there | nothing: the first hit is the main station, one tap and the map is there | the hint of 45 |
| Then search "Mainz" | both together | the card says "28 min on average", Darmstadt 56 min, Mainz 0 min: right, but the average with one's own place says little there | nothing new: the card of an own place is point 1 of `signs.md` |
| Link of a list | see what was sent | which spot is quick for whom | the hint of 45, there is no card |
| "To the places" | the way there | nothing | the hint of 45 |

## 47. "Zurich can't be chosen" (visits that go wrong; a repair, no new switch)

**The principle.** Games tell a player at a closed door that it is closed, and why. A door that simply does not open looks like a fault.

**Looked at** (`wrong.js`, phone size, 615d28e5 on `equal-countries-ui`):

| Somebody | gets | What is missing |
|---|---|---|
| searches "Zürich", "Wien", "Basel" | a hamlet in Sweden, one in Bavaria, an address in Rotterdam | **that Switzerland and Austria have no timetables here.** The address service does name Zurich first; the page drops it without a word |
| searches "Istanbul" | places of that name in Oslo, Gävle, Aberdeen | the same |
| taps Zurich, Vienna, Milan or Warsaw | "That point is outside this map." | **the spot is in the middle of the map one sees**; not the map is missing but the timetables |
| types "Frankfrut", "Londn", "Muenchen", an address | the right one first | nothing |
| types "xqzvw" | "Nothing found in the countries on this map." | nothing |
| taps a forest | the tile | nothing |

Slow lines and typing were looked at by others (`perception.md`, `medical-imaging.md`, `genetics-search.md`).

**Repair** (`not-here.patch` for 5fc7fe44: `web/main.js`, `web/search.js`, `web/style.css`; wording shortened by the lead):

- **Search:** above the results "Zurich (Switzerland) isn't on this map." The results stay. When the list slides down because of it, it takes no tap for half a second. It comes when the first hit is a town without tiles, or, for a single word, when the first town among the hits is a city without tiles ("Mailand": first a German village, then Milan).
- **Tap outside:** "No travel times here: this is water or a country that isn't on this map."
- **Tap on a spot without a tile inside a covered country:** "Nothing to choose at this exact spot. Try right beside it." The other sentence would be wrong there.

![The sentence above the results, phone and laptop](../trials/games-film/not-here.jpg)

**Checked.** `towns-not-here.js`, with a stand-in for the address service, phone and laptop size: 13 searches and 9 taps each, all as intended (Zürich, Wien, Mailand, Rom with the sentence; Bozen, Konstanz, Stockholm, Helsinki, a street "Mailänder Straße" and others without). `land.js`: 600 random spots in each of 21 countries, 6,000 in the middle of Germany, 12 remote villages, among them three each in Spain and Slovakia and four in Norway: 370 spots have no tile, **none gets the sentence about the missing country**. For the 21 countries the outline decides, so there it cannot be otherwise; the test says something new for Germany, which has no outline. In the middle of a large German lake (Müritz, Lake Constance) the first sentence comes: it is water.

**Why the address service often gave no answer.** 13 of 16 single requests, 5 seconds apart, broke off after about 5 seconds, before the encrypted connection stood, and without any refusal. Whether the way there, or the service because of our trials, is not to be seen from here. No more questions were sent since; the stand-in is used. For visitors: after one request without an answer for 5 seconds the page asks nobody for 15 seconds and shows stops only, then without the new sentence.

**The project's search checks** pass with the patch (search_order, plain_search, pasted_links, main_station, search_rows, town_for_address, other_letters, taps, tidy); `site_check.js` not run.

**Not tried:** people; real answers of the service for "Mailand" with the page's own request.

## 48. A tour or an introductory story (collected from six sessions, 24 December 2026)

Asked: music and perception, reading maps, fair division, medical imaging, genetics and web search; 17 ideas, plus those from here. Boundaries: skipped at once, never in the way of those who come back or open a list's link, hardly any data, no sound, by thumb, true in every country.

**Two things most came to, independently:** let the visitor guess before the map answers (4 of 6); near on the map is not near in time (5 of 6). The map readers add: offer it, never start it by itself.

**Against any introduction** (known before): tutorials helped only in the most complex of three games (2012); a story in front of a graphic gave less exploring, not more (2015); trying first was no better than being told first for 103 students ([2019](https://doi.org/10.1111/medu.13756), abstract). A guess is therefore meant to make curious, not to teach better.

### The best three

**1. Guess first (recommended as the start).** After the first own place, while the map is being calculated: "How far do you get in one hour? Tap the farthest spot you'd guess." Then the colours come, and "Your guess: 1 h 46".
Why it beats the others: it needs no download of its own and no example, works in every covered country with the visitor's own place, and fills just the seconds in which one waits.
Breaks down: if it feels like a test (one question, never "wrong", "Skip"); where the map is there at once; whoever taps before seeing the question.

![Guess first: question, answer](../trials/games-film/tour/1-guess.jpg)

**2. Three friends (recommended as the story, behind a link).** Hanover, Dresden, Munich on a grey map: "Where would you meet? Tap the map." Most will tap the middle. Then the map: exactly in the middle 7 h 49 on average; lighter areas at Erfurt (2 h 48), Leipzig (3 h 01), Halle (3 h 02), Nuremberg (3 h 05). End: "Now your own friends". No place is announced as the best.
Why it beats the others: it alone shows what the page can do and others cannot, several people on one map, and that the colour is an average.
Breaks down: these three are chosen, among the ten widest gaps of 673 groups (count by the fair division session), so never "always"; each country needs three cities of its own. Calculated live it costs about 7 MB; as finished pictures of the map about 0.13 MB each, to be made anew with every timetable.

![Three friends: question, answer](../trials/games-film/tour/2-three-friends.jpg)

**3. A true sentence about your place.** No tour. After the first own map one line: "From Frankfurt, Cologne and Trier are about equally far. Cologne: 1 h 28, Trier: 3 h 40."
Why it beats the others: nothing to skip, nothing to learn, and it is about the visitor.
Breaks down: needs a rule that finds a good pair and is silent without one. `pairs.js`: around nine large cities (Frankfurt, Berlin, Paris, Stockholm, Madrid, London, Prague, Cologne, Lyon) there was at least one pair of larger cities with 1.5 times the travel time at about the same distance; the values are those of the zoomed-out map, rounded. Smaller places not tried; some pairs lie across the sea (London, Stockholm) and surprise nobody.

![A true sentence: line, both marked](../trials/games-film/tour/3-true-sentence.jpg)

**All pictures are mock-ups:** real map and real times, the cards only laid over it; nothing is built, nothing was tried with people. How to try it: afterwards ask "Which of these two places is quicker to reach?", not count taps.

### The others

| Idea | From | Why not among the three |
|---|---|---|
| One friend, then the second and third; the colours shift | reading maps, music | fits into 2 as its second step |
| Three questions under the empty field | web search | good way in to 2; pushes the field on phones |
| The first tap explains itself, once | reading maps | a sentence on the card, not a story; the card's wording is the owner's |
| A town, then a village at the same scale | medical imaging | needs finished pictures, tells about places nobody asked for |
| The last train: the area shrinks towards midnight | medical imaging | needs the map hour by hour; dull in big cities |
| "This is you", then 30 minutes, then an hour | medical imaging | close to 1, without the guess |
| "24 minutes to the main station. Does that sound right?" | genetics | costs trust where our time is wrong |
| A finished map of a changing city | fair division | exists as the trial `example` (31) |
| Moving for a job | several | the same surprise as 3, with a person in it |

## Reading: what is read and what is open

Second round, 23 December 2026. "Read" means the paper itself, at least in large parts.

| Branch | Read | Abstract only | Open |
|---|---|---|---|
| Reuse of the last picture | [HiPR 2026](https://arxiv.org/abs/2606.26612); parts of [residual path integrals 2024](https://arxiv.org/abs/2406.16302) | [SVGF 2017](https://doi.org/10.1145/3105762.3105770), [A-SVGF 2018](https://doi.org/10.1145/3233301), [survey of temporal antialiasing 2020](https://doi.org/10.1111/cgf.14018), [amortized supersampling 2009](https://doi.org/10.1145/1618452.1618481), [ReSTIR 2020](https://doi.org/10.1145/3386569.3392481) and two successors | a few exact tiles that check whether the old detail is still true (A-SVGF); frameless rendering |
| Level of detail | | [C-BDAM 2006](https://doi.org/10.1111/j.1467-8659.2006.00952.x), [terrain decompression 2010](https://doi.org/10.1145/1730804.1730815): both store only the difference to a value guessed from the coarser level | progressive meshes, geometry clipmaps |
| Sharp only where one looks | | [foveated graphics 2012](https://doi.org/10.1145/2366145.2366183) | |
| Loading large worlds | | [streaming of animations 1999](https://doi.org/10.1145/311535.311564); one Chinese paper of 2009 on loading ahead with priorities | who cites them |
| Path finding | | [compressed path databases 2015](https://doi.org/10.1613/jair.4931), [as estimates 2019](https://doi.org/10.24963/ijcai.2019/167), goal bounding 2021, [FastMap 2018](https://doi.org/10.24963/ijcai.2018/198) ; a Japanese paper of 2022, [search data kept from earlier searches](https://art-science.org/journal/v21n2/v21n2pp111/artsci-v21n2pp111.pdf) (summary and figures; body not extractable): keeps several finished searches and starts from the one whose direction fits best, a relative of idea 9; [flow field tiles](https://docs.rs/crate/bevy_flowfield_tiles_plugin/0.7.0/source/README.md) (description of a program): one field per area, shared by all units with the same goal, only the areas needed | the original chapter on flow field tiles; continuum crowds itself (its followers are about people avoiding each other, no use here) |
| Waiting | parts of [Counting the Wait 2026](https://arxiv.org/abs/2602.04138) | [progress bars 2009](https://doi.org/10.1177/0018720809345684); players: [Waiting to Play 2024](https://doi.org/10.1145/3649921.3649937) (loading time clearly lowers the rating, differently for each game), [waiting in games 2024](https://doi.org/10.1145/3665463.3678791), [loading screens 2023](https://doi.org/10.26503/dl.v2023i1.1928) | Japanese work on waiting for video (titles only) |
| Half-finished pictures | | [review of progressive analysis 2018](https://doi.org/10.3390/informatics5030031), [the human user 2019](https://doi.org/10.2312/evs.20191164) | what people wrongly conclude from early results |
| Film cutting | | [attentional theory of continuity 2012](https://doi.org/10.3167/proj.2012.060102) | |
| Compression between pictures | | long-term memory prediction 1999 | who cites it; maps between days |
| Visibility | | [stored visible sets 1990](https://doi.org/10.1145/91385.91416), [portals 1995](https://doi.org/10.1145/199404.199422), [large occluders 1997](https://doi.org/10.1145/253284.253312), [visible from a whole area 2000](https://doi.org/10.1145/344779.344891); led to the stored winners of idea 8 | a selection that is proven to miss nothing, as in the last two |
| Film restoration | | [video restoration 2024](https://doi.org/10.1109/tip.2024.3372454) and two more: learned methods, nothing to take over | the older methods for scratches and missing pieces |
| Colour | parts of [binning of maps 2016](https://sci.utah.edu/~vdl/papers/2016_infovis_binning.pdf), see below | | colour grading in film; banding (one search, nothing) |
| Maps in games, easy to read | parts of [takeaways from thematic maps 2024](https://arxiv.org/abs/2403.08260); [colours in groups 2024](https://arxiv.org/abs/2407.08287): choices for groups of related colours, no test with people | [interactive contour maps 2024](https://arxiv.org/abs/2410.10032) (62 people: interactive features helped); [100 small game maps 2023](https://doi.org/10.3390/ijgi12020058): counts what is common, not what works | [what cartographers can learn from games 2025](https://doi.org/10.1007/978-3-031-75416-6_22) (closed); [game maps matter 2025](https://doi.org/10.55612/s-5002-065-001) |
| Strategy games | [choke points on game maps 2010](https://doi.org/10.1609/aiide.v6i1.12405): finds narrow passages from the shape of the land; for travel times the same question (which station does everybody pass?) is answered in the living-navigation note, idea 5, and was not needed there | [paths that avoid danger 2012](https://doi.org/10.1609/aiide.v8i3.12544) | |
| Speedruns, guessing games | parts of the study in idea 14 | [the complexity of speedrunning 2018](https://doi.org/10.4230/lipics.fun.2018.27) | [planning speedrun routes 2022](https://arxiv.org/abs/2106.01182); [ways to guide players in 21 games 2014](https://doi.org/10.1145/2701657.2633421) (closed) |
| Chinese, Japanese, Korean | | two rounds, in the catalogue and on the web, in all three languages. Useful: the Japanese paper above; a Korean paper of 2025 on [level of detail for map tiles](https://doi.org/10.23019/kingpc.21.6.202512.010) on the graphics card (longest frames 10 to 15% shorter). The Korean paper on path finding is about believable opponents. Otherwise blogs that repeat English talks | work of Asian groups published in English, by following citations; talks from CEDEC and NDC were not found by search |

**From the reading on waiting, for whoever designs it:** in a test with 425 people and waits of 10 to 60 seconds, a display of the time **left** frustrated more than one of the time **passed**; with no display the wait felt longest. Our waits are mostly shorter, so this concerns long lists only.

**From the reading on colour:** 499 people solved tasks on one map of heights, in grey, with either smooth or stepped shades. Smooth shades were faster to read in most tasks, but in no task more accurate; stepped ones were more accurate in some. That supports the map's colour steps. The authors also mention that a legend with more than 12 steps is hard to read; the trial page has 15. One map, in grey only, so a hint and no proof.

### Third round, 24 December 2026: away from maps

| Read | What it says | For the page |
|---|---|---|
| [A tool for broadcasts of a strategy game, 2018](https://doi.org/10.1145/3210825.3210833) (full text) | It compares each value with thousands of earlier ones and shows only the extraordinary: 38 graphics in 27 matches, 10 seconds each, one message. Viewers wrote more afterwards, most of all about unusually bad values (87% more, against 12% for good ones). Nobody among the commentators read the small print; once a personal record was announced as a world record | Supports two notes that exist already: "Late for its distance" and "Say only what is unusual" (5l and 5zg on `claude/ideas-medical-imaging`). New: the comparison must stand in the sentence itself ("for its distance"), not beneath it; and "surprisingly slow" may interest people more than "surprisingly quick" |
| [Explanations during a broadcast, 2021](https://doi.org/10.1145/3397481.3450699) (abstract) | 111 players: short texts saying what is happening helped them remember; texts saying why were a strain while the match went on | Say what first, why only on request. That is how "why so long?" (38) is built |
| [Small multiples, large singles, 2013](https://doi.org/10.1111/cgf.12106) (abstract) | Seeing several alternatives side by side: fewer steps, more of the possibilities looked at | Tried, see 42: dropped |
| [Maps in films, 2009](https://doi.org/10.1179/000870409x415589) (abstract) | Zooming, sound and moving maps were in films before mapmakers had them | A story, no feature |
| [Space in films, 2014](https://doi.org/10.1111/cogs.12151) (abstract) | On return to a known place the introducing shots are shorter | Not followed up: the page's jumps take 0.6 s already |
| [Choosing a server for a group of players, 2008](https://doi.org/10.1117/12.775138) (abstract) | The larger the group, the fewer servers are fair to all | The same question as our meeting place; "How many towns can a group choose from?" (67, `claude/ideas-fair-division`) has it |

Sound in games, movement in board games, location scouting: searched, nothing that would help here.

### Fourth round, 24 December 2026: first minutes, help, hiding games, board games

| Read | What it says | For the page |
|---|---|---|
| [The first seven minutes of three phone games, 2017](https://doi.org/10.1145/3116595.3125499) (full text) | 28 people. In the game with a strictly guided start, excitement did not rise as its makers had planned; people missed deciding for themselves. 19 were annoyed by minutes of waiting while the game acted alone | Supports "no guided tour" (19). It also speaks against films that start by themselves (18, 43): only on request, and one tap ends them |
| [The first hour, 2014](https://doi.org/10.1145/2658537.2658540) (abstract) | More than 200 reviews and talks with makers: being curious and being informed count as much as fun when people decide whether to stay | The coloured map has to raise a question at once; the example at the start is meant to do that (trial `example`, off by default) |
| [Hints at the point of being stuck, 2011](https://doi.org/10.1037/a0021206) (abstract) | Puzzles: a hint in passing helped most when people had just got stuck, less before and less after long trying | A hint belongs where a tap or a search has just failed, not at the start |
| [Can you see me now?, 2006](https://doi.org/10.1145/1143518.1143522) (abstract) | A chase through a real city with poor positioning. Five ways to deal with what one does not know: remove, hide, manage, reveal, exploit | Useful as a checklist for gaps in timetables. The page reveals them on the card already |
| [Risk in hiding games, 2014](https://openalex.org/W2574573809) (abstract) | Of three measures, simple distance matched people's feeling of risk best | Nothing |
| [Teaching board games, 2016](https://doi.org/10.12973/iji.2016.912a) (abstract) | Playing the same game three times was rated the most useful for learning it | Nothing to build |

Maps in German television news and films: only theory and handbooks found, no trial with viewers.

**Result of the round:** no new idea that a visitor would miss, so nothing was built.

### Fifth round, 24 December 2026: text on screen, games without sight, small maps, film in French and Japanese

All abstracts only.

| Read | What it says | For the page |
|---|---|---|
| [Fast subtitles, 2018](https://doi.org/10.1371/journal.pone.0199331) | 74 people, 12 to 20 characters per second: most read along and followed the picture; slow ones were read twice and annoyed, above all when people knew the language of the film. With an unknown language they preferred slower, shortened text | A yardstick for the films (18, 43): a line of 60 characters needs 3 to 5 seconds. The last sentence of 43 stays anyway; the lines before it change faster and need not all be read |
| [Looking around in games without sight, 2021](https://doi.org/10.1145/3472749.3474768) | Blind players pushed a stick in a direction and heard what lies there. Their picture of the surroundings became more accurate than with a menu | The question is a real one: without sight the coloured map says nothing. Two trials exist: arrow keys that walk over the map (38, `claude/ideas-astro-physics`) and the map in words, by eight directions (23, `claude/ideas-living-navigation`). This study speaks for the first, or for both together. Nobody who needs it has tried either |
| [Small maps in city games, 2017](https://doi.org/10.1080/10447318.2017.1418804) | With a small map players arrived sooner; with directions in words that named landmarks they knew the city better | Speaks for naming a known town beside a tile, as the trial `whereabouts` does |
| [Large and small map together, 1999](https://doi.org/10.1037/1076-898x.5.1.54) | At first searching went best with both at once; after some practice the large one alone was as good | Nothing: our map can be zoomed |

French: books and essays on space in films, theory without trials with viewers. Japanese: the search brought only English papers. Racing and sailing games: nothing about their maps.

**Result of the round:** nothing new to build.

### Sixth round, 24 December 2026: light in film, sports broadcasts, city-building games, shared maps

All abstracts only.

| Read | What it says | For the page |
|---|---|---|
| [Basketball for occasional viewers, 2023](https://doi.org/10.1145/3544548.3581266) | Newcomers are confused because they lack knowledge and find no explanation at the moment of the question. Graphics that appear only where one is looking helped 16 of them without being too much | The same rule as before: explain at the tapped spot, on request, not everywhere at once |
| [Basketball for fans, 2022](https://doi.org/10.1109/tvcg.2022.3209353) | Five graphics for five questions that fans really ask during a match | Start from the visitor's question, not from the data. Nothing to build |
| [Where people in a picture look, 2014](https://doi.org/10.1167/14.13.3) | Viewers follow the eyes of a person shown more often than they look at the most striking spot | No people on the map; nothing |
| [What city-building games teach, 2015](https://doi.org/10.1080/00221341.2015.1070366) | Their makers' assumptions, above all in favour of the car, shape what players take for normal | A reminder: a calm map looks like a fact. The assumptions (walking, waiting, average by day) must stay within one tap |
| [Real towns in a city-building game, 2020](https://doi.org/10.3390/ijgi9010017) | Roads, railways and buildings of two towns were brought into the game automatically | "What if there were a line here?" is a different product; not followed up |
| [Players' paths instead of heat maps, 2011](https://doi.org/10.1145/2018556.2018559) | Several actions shown one after the other explain causes better than a heat map of one number (the makers' claim, no trial with people in the abstract) | "Why so long?" (38) goes that way |

On light and colour in films the search found only studies on eyes and faces; on how players share maps with each other, only tools for makers and analysts.

**Result of the round:** nothing new to build.

### Seventh round, 24 December 2026: speed as felt, first glance

All abstracts only.

| Read | What it says | For the page |
|---|---|---|
| [What people remember of charts, 2015](https://doi.org/10.1109/tvcg.2015.2467732) | Titles and text should say the message; saying it twice helps | 44 |
| [Pictures seen for a moment, 2012](https://doi.org/10.3389/fpsyg.2012.00032) | The sense of a picture is caught in a fraction of a second; to remember it one needs about half a second to think | The first picture after opening counts, see 44 |
| [Weather maps, 2010](https://doi.org/10.1037/a0017683) | Making the important thing stand out helped only after people had learned what it means | Speaks for words before more colour work |
| [Loading screens one can play with, 2016](https://doi.org/10.1145/2851581.2892308) and [2023](https://doi.org/10.1080/0144929x.2023.2224901) | Waiting feels shorter with something to do than with a bar | Our map can be moved and tapped while it calculates; that is the same thing |
| [Delay in games, 2012](https://doi.org/10.1145/2338676.2338683) and [2015](https://doi.org/10.1145/2702123.2702432) | Delay hurts when aiming fast (from 41 thousandths of a second); in calm games people get used to it within minutes | Nothing new: a tap needs an answer at once, the colours may follow (23) |

### Eighth round, 24 December 2026: weather maps on television, news graphics, explainers

The neighbouring field: maps understood in ten seconds by people who did not ask for them. The first two read in full, the rest abstracts.

| Read | What it says | For the page |
|---|---|---|
| [Stories before interactive graphics, 2015](https://doi.org/10.1145/2702123.2702452) (full text) | Three trials on real news readers (about 4,300 visits counted). With a story in front, people spent half as long exploring in the first trial (54 instead of 109 seconds) and in none longer. 15 to 33 of 100 left without one click. Hardly anyone used the filters | No introduction before the map. What is not on the first screen does not exist for many |
| [Television weather maps, 1998](https://doi.org/10.14714/cp30.661) (full text; interviews, no experiment) | Viewers wrote to a news channel asking for the names of the states on the map; presenters fear many do not find themselves on it. Order in a strong explanation: one new thing per picture | Place names over the colours are not decoration. We have them |
| [Weather forecast on radio and television, 1985](https://doi.org/10.1080/00140138508963196) | People remember 22 to 29 of 100 items from radio; maps do not help, short written sentences a little (at most 34) | Speaks for the sentence beside the map |
| [Four maps of the pandemic, 2023](https://doi.org/10.1080/15230406.2022.2155249) | Only 10 to 60 of 100 people understood each map correctly | A coloured map does not explain itself |
| [Misleading charts in the news, 2020](https://doi.org/10.1177/1050651920958392) | One of three usual mistakes: the words needed to understand are left out | 44, and the next paragraph |
| [Pointing at the weather map, 2015](https://doi.org/10.1175/bams-d-13-00217.1.2016.1.test) | 36 students: a hand that points draws the eye to itself, people remember no more | No pointing arrows |

**Compared with the page: on the phone no word says "average".** A list of 49 places gives a coloured map; whether the colour is the time to the nearest place, to the farthest or the average stands only in the small text, and that is not shown on the phone. The laptop shows it. The trial "Words of the legend: Clearer" (`legendwords`) already repairs it: "Average from 49 places, Mon–Thu, except nights" stays one line on a phone 390 wide (two with "D-Ticket only"). Nothing new to build; a reason to choose "Clearer", at least for lists.

### Ninth round, 24 December 2026: travel-time maps for lay people, news graphics

All abstracts only. No study found of how lay people read a map of travel times in colours; the search brings methods for planners.

| Read | What it says | For the page |
|---|---|---|
| [Stretched travel-time maps, 2014](https://doi.org/10.1145/2556288.2557224) | Several rounds with users, because trials on such maps are rare and opinions differ | Not taken up: places leave their spot |
| [Graphics in the news, 2017](https://doi.org/10.1080/1461670x.2016.1267592) | Eye tracking and a survey: readers do look at graphics, and like them if their purpose is understood at once | 44 |
| [Science news with graphics that move or can be used, 2020](https://doi.org/10.1177/1075547020962100) | 45 people: graphics one can use held them longer, and they remembered more | The map can be used from the start |
| [Use of interactive parts of newspapers, 2008](https://doi.org/10.1111/j.1083-6101.2008.00414.x) | 542 people asked: such parts are rarely used | 45: say it at the right moment |
| [Drawings with text against films with a voice, 2005](https://doi.org/10.1037/1076-898x.11.4.256) | In 4 of 8 comparisons the still picture was understood better, never worse | No explaining film |

### Checked on request: "at least 47 of your 49 places so far", 24 December 2026

Only the sentence is wrong, no place is missing. In the list of 49 places two pairs share a tile (HTW and TU Dresden; MESA and TUMi München), so 47 calculations stand for 49 places; the two shared ones count double. The old text compared 47 calculations with 49 places. `missing.js` compares every part of the map in view with the wanted places, laptop size, five views, also with one place removed: on 34573cc0 the sentence stays for good, on c5d0fa03 it does not; on both, 0 places are missing in every part (9 to 189 parts), and the weights add up to 49 (48). Repaired by e6f098dd, which c5d0fa03 contains. Not measured: the phone; whether the times themselves are right.

## Searched without use

Japanese talks on loading in large games (CEDEC 2019, only the abstract; a talk on a console version, slide text searched for memory budgets, nothing found), Chinese articles on loading ahead by speed and direction (summary only), talks on open-world games (list of titles only).
