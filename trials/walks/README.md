# Longer walks between stops: what the 500 m limit costs (23 December 2026)

`SPEC.md` ranks above this note. It asks for walks with no cut-off. Changes on foot between two stops end at 500 m of path.

**In short**
- **Most hours stay the same.** With walks up to 4,000 m, 3.1% (towards a place) and 3.6% (from a place) of all residents x hours get another colour step. The range over eight places is 1.2 to 6.1%. Where a value changes, it is by 4 to 16 minutes in the middle; one changed value in twenty gains 46 minutes to 2 hours or more.
- **Changes between two rides are the smaller part:** 0.9% and 1.4%. The larger part is the start and the end of a journey: the engine also lengthens those with the same footpaths, and the lists of stops per tile are too short.
- **The lists choose the wrong "nearest train station".** 19,528 tiles with 2.4 million residents have a station within 3.3 km that has at least twice the trains of the best one in their list.
- **Cheapest repair:** choose the stops of a tile by the lines that call there, and allow changes on foot up to 1,000 m, chosen the same way.

## How it was measured

Monday to Thursday, Germany's published files, all 1,619,098 tiles, 24 hours, both directions. Places: Berlin Alexanderplatz, Köln Hbf, München-Aubing, Hamburg-Bergstedt, Oberursel, Emmerich, Dobbertin, Schierke. Today's real walks stay. Every further pair of served stops gets 30 s + 1.2 x the straight line at 4.8 km/h; pairs within 500 m by that rule but without a published walk count at least 376 s. With today's walks the changed engine gives the same checksums as the unchanged one (Dobbertin, both directions).

**How good is the estimate?** Compared with the published real walks from tiles to stops, which go beyond 500 m: in the middle the real walk takes 0.98 to 1.08 times the estimate where at least 50 people live, 1.03 to 1.11 times over all tiles. Up to 2.8% of the pairs beyond 383 m in a straight line take more than twice as long (rivers, railways). With all new walks 25% slower, Berlin's 2.0 and 2.2% become 1.4 and 1.5%, and Schierke's 6.1 and 5.3% become 3.5 and 3.7%. So the figures are good for the size of the effect, not for single tiles.

## What changes

Share of residents x hours with another colour step, mean of the eight places:

| Walks up to | Only between two rides, to / from | Everywhere, to / from | Everywhere, 0-5 h, to / from | Everywhere, 6-20 h, to / from | Gain of 15 min or more, to / from |
|---|---|---|---|---|---|
| 1,000 m | 0.7 / 1.2% | 1.1 / 1.6% | 1.3 / 1.1% | 1.0 / 1.6% | 2.8 / 3.7% |
| 2,000 m | 0.8 / 1.2% | 1.7 / 2.2% | 2.6 / 1.6% | 1.4 / 2.2% | 4.1 / 4.9% |
| 4,000 m | 0.9 / 1.4% | 3.1 / 3.6% | 5.6 / 3.9% | 2.0 / 3.5% | 7.2 / 8.7% |

"Gain" is for walks used everywhere. The effect still grows at 4,000 m; farther was not measured. Most residents live far from any one place, so this says little about the surroundings of a place: among values under 2 hours (Berlin) 1.3 and 1.4% change.

**Examples** (`trace.c`; walks estimated, extra times of the largest stations left out; the timetable stands for Wednesday 13 January 2027, trains for 7 January):
- Berlin Alexanderplatz to Heligoland, leaving 03:15: 10 h instead of 34 h. Cuxhaven station to the ferry on foot (26 min), instead of a bus that arrives two minutes after the 10:30 ferry has left.
- Gotha, Hersdorfplatz to Berlin, leaving 20:15: 4 h 26 instead of 9 h 39. 27 min on foot to Gotha station; the tile's list only has Gotha Ost.
- Oberursel to Lüneburg, Theodor-Haubach-Straße, leaving 16:15: 5 h 39 instead of 13 h 33. 7 min on foot from the train to the bus.
- Großheide (East Frisia) to Schierke, leaving 11:15: 8 h instead of 19 h. 7 min on foot in Marienhafe, 10 min in Einbeck.

## The lists of stops per tile

- The list has all stops within 800 m, three beyond, and the nearest train station, however few trains stop there: Gotha Ost (32 departures) and not Gotha (93), Rottweil Göllsdorf (6) and not Rottweil (101).
- The Harz railway's timetable holds 203 points along the track ("Wernigerode Schr_Bb 003 P3") where nobody may get on or off. The search ignores them rightly. But 1,708 tiles (57,000 residents) have one in their list; for about 936 of them (23,000 residents) it stands where the nearest real train station should be.
- The place itself uses the same kind of list. Adding all stops within 4 km to the place's list alone changes nothing for five of the eight places, up to 1.3% for Hamburg-Bergstedt and Oberursel, and 4.3 and 3.1% for Schierke, for no measurable time.

## On real paths (23 December, later)

The proposal is built: `walking/README.md`, "Chosen by line". All on real paths, compared with the old rule on the same paths (`real_tables.c`; Monday to Thursday, 24 hours, all tiles). Share of residents x hours with another colour step, to / from the place:

| Place | Estimate | Real paths, by line | and up to 4 km where fewer than 20 lines call (**built**) |
|---|---|---|---|
| Berlin Alexanderplatz | 1.4 / 1.5% | 1.0 / 1.1% | 1.2 / 1.4% |
| Köln Hbf | - | 1.9 / 2.0% | 2.2 / 2.3% |
| München-Aubing | - | 1.2 / 1.5% | 1.4 / 1.7% |
| Hamburg-Bergstedt | - | 1.6 / 1.5% | 1.9 / 2.0% |
| Oberursel | 2.4 / 2.8% | 1.9 / 1.9% | 2.1 / 2.2% |
| Emmerich | - | 1.3 / 3.1% | 1.5 / 3.3% |
| Dobbertin | 0.8 / 1.0% | 0.6 / 0.8% | 0.7 / 0.9% |
| Schierke | 1.2 / 2.3% | 1.0 / 2.1% | 3.3 / 3.7% |

List entries: 10.8 million before, 12.5 by line, 15.5 as built (+43%); footpaths 378,826 and 893,092. No value rises by more than 1 minute, and at most 196 of 39 million rise at all.

By hand (a plain search forwards, `trace.c` with the real tables of the middle column): Gotha, Hersdorfplatz to Berlin at 20:15 takes 4 h 26 instead of 9 h 39, by 29 min on foot to Gotha station. Berlin to Heligoland at 03:15 takes 10 h instead of 34 h, by 9 min on foot from the bus to the ferry. Both as estimated.

**Longer lists where few lines call.** 42% of residents live where such a list grows. 40 places drawn from them, compared with the choice by line alone:

- The middle one gains 0.2 / 0.3%, the average one 1.3 / 1.2%. Few gain very much: 8 of the 40 more than 1% in one direction. The most is 31%, for journeys to Langscheid on the Sorpe lake, whose list gets five more stops 2.2 to 3.8 km away.
- A first draw of ten places had shown too little of this.
- Why 20 lines: in an earlier build, which still missed some of these stops, 15 lines lost the place with the largest gain and 10 lost most. Not repeated with the final build; more than 20 not tried.
- The farther stops come on top of the ordinary choice. Chosen together with it, a nearer stop of "the same" line could push out a train station, and single values rose by hours.

**Time in WebAssembly** (Node, one run per search, two per tile step, Berlin and Köln, both directions, all 1,619,098 tiles), old lists and as built:

| | old lists | as built |
|---|---|---|
| Search | 1.5 to 3.3 s | 2.3 to 4.1 s |
| Tile step, published engine's way | 4.3 to 5.7 s | 5.9 to 9.1 s |
| Tile step, the new way (`claude/research-walks-tiles`) | 0.7 to 1.1 s | 0.9 to 1.4 s |

Both ways gave the same values for every tile, also where a block of 128 tiles has more than 256 stations (up to 276). Not timed on a phone or in the page.

## What each part costs and brings (23 December, last round)

Browser engine in Node, new tile step, 4 places both ways, best of 4 runs each, mean over the 8. Two rounds on a shared machine, the second quieter. Differences below 0.1 s mean nothing. Sizes in a plain compressed form, not the published packing.

| Lists / changes on foot | Search, 1st / 2nd round | Tile step | Walks | Size of the walks |
|---|---|---|---|---|
| today / today | 1.32 / 1.30 s | 0.58 / 0.56 s | 10.8 million | 27.1 MB |
| by line, no 4 km part / to 1,000 m | 1.88 / - | 0.72 / - | 12.5 million | 31.4 MB |
| as built / to 1,000 m | 1.81 / 1.56 s | 0.72 / 0.69 s | 15.5 million | 38.7 MB |
| as built / today | 1.37 / - | 0.79 / - | 15.5 million | 38.7 MB |
| as built, thinned / to 1,000 m | - / 1.60 s | - / 0.66 s | 13.4 million | 33.7 MB |
| by line, no 4 km part, thinned / to 1,000 m | - / 1.68 s | - / 0.61 s | 10.7 million | 27.0 MB |

- **The longer search comes from the changes on foot,** not from the lists: 0.26 to 0.5 s. They bring 0.8% of residents x hours in another colour (eight places, both ways, up to 2.4%), and 1.4 MB.
- **A limit per station does not pay:** the best 4 beyond today's walks lose 5% of that gain, the best 2 lose 13%; the search gets at most 0.1 s shorter, and single journeys take hours longer again.
- **Thinned** means without walks that can never be of use (`trials/useless-walks`, branch `claude/ideas-genetics-search`): 13% fewer as built, 15% without the 4 km part, 19% on today's lists. 4 s for Germany. Same results: with the engine's two inaccuracies taken away 0 of 700 million values differ, as it is 13 of 700 million, by one minute (6 places, three of them villages with the 4 km part; Monday to Thursday both ways, Saturday one way each). It holds only for the timetable it was made with.
- **Thinned, the walks without the 4 km part are as large as today's;** with it 24% larger.

**A second way of thinning, by winners** (`trials/games-film/kept-winners.c`, branch `claude/ideas-games-film`): keep only the walks that were best in some hour for one of eight earlier places, to or from. Tested on the lists as built, every hour, the three villages below and four random places, the thinned list also at the place itself:

| | Walks kept | Size | Residents x hours in another colour | Largest single error |
|---|---|---|---|---|
| Proof (`trials/useless-walks`) | 87% | 33.7 MB | none | 1 min |
| Winners of Monday to Thursday, Saturday and Sunday | 61% | 23.3 MB | 0 to 0.03% | 2 h 27 (Monday to Thursday), 4 h (Saturday) |
| Winners of Monday to Thursday only | 56% | 21.5 MB | 0 to 0.05%; used on a Sunday up to 2.7% | 3 h 30; on a Sunday over 8 h |

- **The proof program has a newer version** (4b58798 there): it counts footpaths as a substitute too, keeps the nearest stop and minds countries switched off and the D-Ticket. On the lists as built 14.5% go instead of 13.3%. Same test, 6 places with the three villages: 0 of 933 million values differ by its rule (Monday to Thursday both ways, Saturday from, Sunday to), with the engine as it is 16 of 466 million, by one minute (Monday to Thursday). The table shows the older version.
- **The villages keep their gains** with both ways: with winners at most 3 minutes longer in any hour, on the four routes tried per village.
- **Winners lose rare connections,** nearly always in the evening and at night, and nothing in the result shows it. They also hold only for the choice of trains they were found with: with regional trains only, other walks win (not tried). The proof still holds when whole trips are left out.
- **Advice:** the proof for the published lists. Winners at most for a first quick picture that the exact one replaces.

**Three villages,** door to door, without and with the 4 km part, mean of the hours 5 to 19 (`SHOW=` with `real_tables.c`; connections by hand with a plain search). They are among the ones that gain most.

| | without | with |
|---|---|---|
| Dortmund to Langscheid (Sorpe lake) | 142 min | 133 min |
| the same, leaving 20:00 to 21:00 | 9 h 40 | 2 h 31 |
| Köln to Langscheid, leaving 19:00 to 20:00 | 6 h 35 | 3 h 09 |
| Hespert (Reichshof) to Olpe / back | 164 / 151 min | 112 / 104 min |
| Rennersdorf (Oberlausitz) to Zittau | 95 min | 88 min |

In Langscheid the evening bus still goes to Hachen, 35 minutes on foot away. From Hespert to Gummersbach, Köln and Bonn almost nothing changes.

## How the engine treats two walks in a row

Between two rides exactly one footpath counts, never two joined. So the footpaths need not be closed under joining, and longer ones can simply be added to the file. At the start and the end, a walk from the list may go on along one more footpath.

## The price, and a choice that lowers it

- **All walks:** 1.3 / 4.1 / 12.7 million directed walks for 1,000 / 2,000 / 4,000 m, against 0.38 million. At 4,000 m the search takes 4 to 9 times as long.
- **Chosen by line** (`select_walks.h`, 'h'): from a stop, the next nearest stop is kept only when a line calls there that calls at no nearer kept stop; variants that share half their calls with a busier line count as that line. This leaves 0.89 / 2.03 / 4.91 million. Against all walks at 4,000 m, only 0.01 to 0.03% of residents x hours then differ by a colour step (Berlin, Schierke).
- **Only to or from train stations** is cheaper but loses about a third of the effect at 4,000 m.
- **Fuller lists** (`fuller_lists`), by the same rule: 'v' takes all stops up to 2 km and train stations up to 4 km, 18% more entries; 'u' takes all stops up to 4 km, 76% more.

Least of two runs, native, one thread, shared machine; share of residents x hours with another colour step, to / from:

| | Search, Berlin | Search, Dobbertin | Tiles, Berlin | Berlin | Dobbertin | Oberursel | Schierke |
|---|---|---|---|---|---|---|---|
| Today | 1.9 / 1.5 s | 1.2 / 0.8 s | 2.0 / 1.6 s | - | - | - | - |
| Lists 'v' alone | as today | as today | about +20% | 1.0 / 1.0% | 0.5 / 0.6% | 1.5 / 1.3% | 0.5 / 0.6% |
| Lists 'v' + 1,000 m by line | 2.9 / 1.9 s | 1.5 / 1.2 s | 2.7 / 2.1 s | 1.4 / 1.5% | 0.8 / 1.0% | 2.4 / 2.8% | 1.2 / 2.3% |
| Lists 'v' + 2,000 m by line | 3.7 / 3.0 s | 2.4 / 1.8 s | 2.7 / 2.2 s | 1.7 / 1.8% | 1.0 / 1.2% | 2.8 / 3.1% | 1.4 / 2.5% |
| Lists 'u' + 2,000 m by line | as above | as above | about +90% | 2.1 / 2.2% | 1.2 / 1.4% | 4.5 / 4.6% | 6.4 / 5.9% |
| All walks to 4,000 m | 14.4 / 6.7 s | 7.3 / 4.5 s | 3.0 / 2.0 s | 2.0 / 2.2% | 1.2 / 1.5% | 4.5 / 4.7% | 6.1 / 5.3% |

**Size of the footpaths file:** in a plain compressed form 0.62 / 1.57 / 4.11 MB for 1,000 / 2,000 / 4,000 m by line; today's walks take 0.25 MB in that form and 1.42 MB in the published file. The scatter of the real walks was assumed for this.

## Proposal

1. **Lists first.** Leave out points where nobody may get on or off. Choose stops by line, at least 'v'; villages gain from 'u' (Schierke), so 'u' where a list is short and 'v' elsewhere is worth a try (not measured).
2. **Then changes on foot up to 1,000 m,** chosen by line: 0.51 million walks more, the search 1.2 to 1.5 times as long.
3. Compute real paths for just these pairs, then measure again with them.
4. Only at night makes little sense: a single file serves the whole day, and by day there is a gain too.

**Not checked:** Friday to Sunday; other countries; time in the browser; D-Ticket only, where the choice by line has to be made among covered lines alone.

## Running it

    python3 -I trials/walks/patch_engine.py engine/engine.c <engine_far.c>
    clang -O3 -msse4.1 -Wno-psabi -DENGINE='"<engine_far.c>"' -o <program> trials/walks/<measure|repair|trace>.c -lm

The inputs come from `trials/search/export_inputs.mjs` (branch `claude/research-search`), with three more streams in `tiles.bin` (`population`, `h3_high`, `h3_low`) and the station streams written plainly as `st_<stream>.bin`. The engine is the one of that branch; `inputs.h` is a copy from there.

Two small extra programs, `registers.py` and `pack_lists.mjs`, belong to the third round of questions in `research/reader.md`. They need files of the branch `claude/research-walks-tiles`.
