# Ideas from computer games, real-time graphics and film

Working note, 23 December 2026. `SPEC.md` ranks above it. Nothing here is on the page. Programs: `trials/games-film/`.

**In short**

| | Idea | Kind | Outcome |
|---|---|---|---|
| 1 | **Kept detail:** move the coarse picture, keep the fine structure of the old one | method | 93 to 100% right colours from 3 to 6% of the tiles, for another place, day or direction; for a list of six 98 to 99.9% |
| 2 | **Load the place where the jump will land, when the jump begins** | method | complete 0.27 s after landing instead of 0.8 s, never an empty landing; about 15 lines |
| 3 | **Sharpen first where a colour could still change** | method | after half the work 1 to 35% of the wrong colours are left, instead of 39 to 67% |
| 4 | **Who holds the memory** | measurement | not our tiles: the street map's library fills up to a level and stays there |
| 5 | A coarse picture of everything, always held | method | works, but adds nothing once idea 2 is there |
| 6 | Swap the picture while it moves | inspiration | not tested with people |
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

**A caution about the saving.** In the trial page a coarse tile costs about as much as any other (3.3 against 2.9 millionths of a second). In the faster program of the session on genetics and web search, neighbouring tiles share work, and every 16th tile alone cost a third of all tiles. There 3 to 6% of the tiles would cost clearly more than 3 to 6% of the time. Not measured for this idea.

**Where it breaks down.** It is an estimate and has to be replaced by exact values. The worst single tiles are 12 to 114 minutes off, so a number that is shown on tapping should come from the exact calculation. Tested on the mean of the day, not on single hours, and on a list of 6, not 49. A picture must be there already, or one place must be worked out in full first.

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

## Searched without use

Japanese talks on loading in large games (CEDEC 2019, only the abstract; a talk on a console version, slide text searched for memory budgets, nothing found), Chinese articles on loading ahead by speed and direction (summary only), talks on open-world games (list of titles only).
