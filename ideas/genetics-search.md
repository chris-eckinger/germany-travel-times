# Ideas from genetics and web search

Working note, 23 December 2026. `SPEC.md` ranks above it. Nothing here is on the page. Programs: `trials/quick-list/`, `trials/useless-walks/` and `trials/typing-errors/`.

The second field, testing without knowing the right answer, has its own note: `testing-rules.md`. The third, planned against real travel times: `planned-and-real.md`.

**In short**
- **A changed weight in about 0.13 s instead of a new calculation** (idea 1). Finished picture + a quick estimate of the difference: 99.6 to 99.9% of the tiles in the right colour, for all 17 countries at once, 49 places, 56 MB kept.
- **A first complete picture of a list without working out the tiles for every place** (idea 2): 92 to 98% in the right colour for most lists, the best meeting tile exactly right in 13 of 14 trials.
- **Which tile is the best can be proven** by working out 16 to 256 tiles exactly instead of 1.6 million (idea 3). Only needed if the ranking of best places is wanted.
- **A fifth of the walks from tiles to stations can never be of use** (idea 5) and can be left out before the files are made: 19% in Germany, 23% in the 17 countries. That makes the walk part of the tile files about 16% smaller, with the same results.
- **Which blocks to make exact first** (idea 6): after half of the blocks 11 to 18% of the wrong colours are left instead of 70 to 79% when starting in the middle.
- Several ideas failed, among them the ones that looked most obvious. They are listed below.

Measured on Germany (1.62 million tiles, 246,884 stations), Monday-Thursday unless noted, mean of the hours 6 to 22, all places weighted alike unless noted. "Right colour": the same of the page's 15 fields as the exact value; tiles with 10 hours and more are left out. Each figure is one run on a shared 4-core machine. Times "in WebAssembly" were taken in Node, not in the page or on a phone.

## How the two fields think

- **Genetics:** two people's genomes hardly differ. So one reference is kept, and of everybody else only the difference; and the work is done once on what is common.
- **Web search:** nobody looks at everything. A cheap estimate orders the candidates, exact work goes only where it can still change the answer, and a bound says when one may stop.

## Idea 1: the finished picture is the reference, a change is only a difference (genetics; a literal method)

**Principle.** The exact picture of the list is there already. When a weight changes, only the change is estimated, so the estimate's error nearly cancels out.

**Here.** For every place and station one number is kept (mean travel time over the hours that count, 2 bytes). New picture = finished picture + quick picture with the new weights - quick picture with the old ones. "Quick picture" is idea 2. No result of a single place is needed; today's page holds 3 single results on a laptop and 1 on a phone (78 MB each), and beyond that a changed weight can mean calculating the place again.

| What changes | Old picture left as it is | Quick picture alone | Finished picture + difference |
|---|---|---|---|
| | tiles in another colour, from / to | | |
| 49 places, 8 of them count double | 1.5 / 1.7% | 11.3 / 5.5% | **0.1 / 0.1%** |
| 49 places, 3 count five times | 10.7 / 10.5% | 10.9 / 5.3% | **0.3 / 0.3%** |
| 8 of 49 leave | 2.1 / 2.3% | 11.3 / 5.5% | **0.1 / 0.1%** |
| only 8 of 49 stay | 10.8 / 12.1% | 11.5 / 5.7% | **0.6 / 0.6%** |
| only 3 of 49 stay | 48.8 / 49.8% | 9.6 / 5.5% | 1.4 / 1.7% |
| 8 places within 40 km, 3 count double (two such lists) | 1.3 to 2.9% | 4.9 to 11.0% | **0.3 to 0.4%** |
| the same, 3 of 8 leave | 2.8 to 6.2% | 4.9 to 10.7% | 0.6 to 0.8% |

With 8 of 49 counting double the values are off by 0.05 minutes in the middle, nine of ten by at most 0.3.

Time in WebAssembly, one thread, 49 places: Germany 6 + 54 ms; 17 countries (4.61 million tiles, 572,883 stations) 14 + 115 ms (stations + tiles). Kept: 24 and 56 MB. So the map could follow a slider.

**Where it breaks down.** It is an estimate; the exact values have to follow when there is time, or errors add up over many changes. Always start from the last exact picture, not from the last estimate. A place that comes in should work the same way after its search, but that was not run by itself. Another choice of hours needs the 24 numbers per station of the sums (idea 2). Direct walks are left out of the quick part, so tiles next to a place are the least certain. How it feels in the page is untested.

## Idea 2: add up at the stations first, then one step to the tiles (web search; a literal method)

**Principle.** Search engines first give every document a cheap score and look closely only afterwards. Here the cheap score comes from assuming that everybody uses the same stop.

**Here.** Exact is: for each place the best stop of the tile, then add up. Quick is: add up the travel times of all places per station, then the tile takes the best stop once. From the places the walk is simply added at the end, so the quick value is never too fast except for rounding. To the places it is read between two hours and can miss either way.

| List | Direction | Other colour | Off, middle / 9 of 10 below |
|---|---|---|---|
| 49 places | from / to | 5.7 / 2.4% | 4.7 / 17.9 and 1.8 / 6.8 min |
| 14 places, Friday | from / to | 5.8 / 2.6% | 5.6 / 22.0 and 2.3 / 8.3 min |
| 8 places | from / to | 5.0 / 2.5% | 4.3 / 16.6 and 1.8 / 6.8 min |
| 3 places | from / to | 4.6 / 2.6% | 4.1 / 16.6 and 1.9 / 7.5 min |
| 8 random places, Sunday | from / to | 0.0 / 0.5% (nearly everything is one colour) | 1.8 / 11.2 and 0.5 / 4.0 min |
| 8 places within 40 km | from / to | 7.5 / 4.5% | 2.5 / 12.2 and 1.4 / 8.5 min |

- More than one colour step off: at most 0.04% of the tiles.
- The session for ideas from earthquakes and weather built it again with a program of its own on 20,000 other tiles: 93.7% in the right colour (49 places, to). So 94 to 98% is not a promise for every part of the map.
- **Best tile:** in 13 of 14 trials the quick picture's best tile is the exact best one; in the other it has 0.3 minutes more.
- **Time in WebAssembly per place:** about 0.19 s (0.13 to 0.23) for the station sums instead of 0.45 to 0.93 s for the tiles, then once 0.09 to 0.2 s for the whole list. For 49 places in Germany that is roughly 9 instead of 35 s of one engine's time. The search itself is not touched.
- **What has to be handed over.** The list of 49 now hands over 2.5 to 4.2 GB of profiles (`prototype/always-on/README.md` of the timetables session). The station sums of 17 countries are 57 MB for all places together, and each helper can add up its own.

**Where it breaks down.** The error is largest where different places need different stops, or where two stops take turns by the minute. Tiles close to the border of a colour change once when the exact value comes.

**How to show ideas 1 and 2** (advice of the session for ideas from music, magic and waiting, from sources, not tried with people; `ideas/perception.md` on `claude/ideas-perception`): show the estimate visibly unfinished, say that exact values follow, give no minutes for a tapped tile until then, and correct once per region instead of place by place.

**If long trips should weigh more** (proposal of the session for ideas from living things: colour by the root of the average squared time): ideas 1 and 2 carry it with one more number per station. With S1 the weighted sum of the times, S2 of their squares, W of the weights and g the walk, a tile's quick value is the smallest S2 + 2 g S1 + W g g. Here each place's time is first averaged over the hours 6 to 22, then squared. One number per station and place; first 3, first 8 and all of the 49 places:

| Tiles in another colour, from / to | Average | Root of squares |
|---|---|---|
| Quick picture, 3 places | 9.5 / 5.5% | 8.4 / 5.0% |
| Quick picture, 8 places | 11.4 / 5.7% | 9.9 / 5.1% |
| Quick picture, 49 places | 11.3 / 5.5% | 9.7 / 4.9% |
| 49 places, 8 count double: finished picture + difference (of the squares) | 0.1 / 0.1% | 0.1 / 0.1% |

The best tile was exactly right in all of these quick pictures. The finished picture must then keep its squared sum. Not tried: squaring each hour by itself, places close together, speed.

## Idea 3: a bound that proves the best meeting place (web search; a literal method)

**Principle.** Per block the best value that anything in it could reach is known. Blocks that cannot beat what has been found are never opened.

**Here.** A made-up tile holds every station of 16 neighbouring tiles at its shortest walk. No tile of the 16 can be quicker. In 10 trials the bound was never broken. The best tile was proven with 16 to 256 exact tiles, the best 100 with about 400 to 1,000, the best 1,000 with about 3,000 to 5,000 (blocks of 16; with blocks of 128 two to four times as many).

**Where it breaks down.** The spec wants every tile coloured, not a shortlist, and for that the bound is too weak: it settles the colour of only 78% of the tiles. In today's code it costs more than the exact step (0.8 to 0.9 against about 0.5 s per place). Cheaper for the last step: one search in the opposite direction gives a tile's exact value for all places at once (idea of the earthquakes and weather session). Not to be built without the owner's word.

**Beside it: which region first.** Sorted by the summed straight-line distance to the places, the best tile lay in the 2nd to 5th of 47 boxes of about 110 km, the best 1,000 within the first 5 to 11 (four lists). So a list could start with the regions where the good meeting places are, instead of the nearest to the first place. Not tried in the regions of the search.

## Idea 4: begin while the finger is still moving (web search; an inspiration)

Google's result page loads the first two results in advance. Here: when the address search shows its suggestions, the first one can already be searched. With the regions the surroundings are ready 0.15 s and all countries 1.2 s after the start (figures of the timetables session, without tiles). Whoever takes a second to tap would find the colours waiting. **Only thought through, not tried.** Breaks down on phones with little battery, and if a wrong guess holds up the right one; it must be possible to break off. In Google's own test the gain was small (67 ms), because there only the loading was saved, not a calculation.

## Idea 5: leave out walks that provably never win (web search; a literal method)

**Principle.** Search engines throw entries out of their index beforehand. Most do it by a rule of thumb; a few prove that the answers stay the same.

**Here.** A tile lists all stops within 800 m and some beyond. A walk to stop B is useless if every trip that can be boarded there can be had at another listed stop of the tile without leaving the door earlier, and the same for every trip that sets down at B, on all four kinds of day. The other stop may lie before B on the trip, or behind it if every stop in between is reached on foot no later than by the trip. B's footpaths count as well. An earlier trial of another session looked at footpaths only and found 15 useless walks; the timetable is what makes the difference.

| | Walks | Stay | Time to find out, 4 cores |
|---|---|---|---|
| Germany | 10,832,222 | 8,760,625 (80.9%) | 7 s |
| 17 countries | 27,407,519 | 21,034,456 (76.7%) | 6 to 12 s |

- **Same results?** The rule is exact; the engine is not in two places. It can lose a first boarding (found by the session for a faster search), and it knows only the straight walk to the place, which can be reckoned longer than the walk by a shared station. With both taken away, **0 of 1,554 million values differ** (Germany, 10 random places, to and from, Monday-Thursday and Saturday). With the engine as it is, 18 of 777 million values differ, each by a minute (the same places, Monday-Thursday). In an earlier run with 12 places and all kinds of day it was 90 of 1,865 million, at most 4 minutes; 17 countries, 4 places: 4 of 885 million, a minute each. No value ever became quicker.
- **Gain:** the walks of the tiles in the coding of the always-on prototype get 16.4% smaller (every sixth stretch of Germany). The step to the tiles was about 10% shorter in most runs, but the machine was too busy for a firm figure.
- **Where it breaks down.** It holds only for exactly the timetables it was worked out from, so it belongs into the step that builds the files, after all countries and sets are joined, and must be redone with each timetable. Leaving out whole trips is safe (regional trains only, a set or a country switched off), because the proof goes trip by trip; new trips, trips cut in two or changed footpaths are not (thought through, not run). Not tried: the longer walks chosen by line that are planned (more overlap, so probably more to drop), and the page.
- **The same for walks between stops** drops only 8 to 10% and needs one list per direction. 0 of 311 million values differed. No gain in time could be shown. Not worth it for now.

### Second trial: the lists with walks by line, and a whole site in one command

`trials/useless-walks/thin_site.sh <site folder> <empty work folder>` takes a packaged site, joins all countries, links, groups and the set Paris + Lyon, and rewrites the tile files, `manifest.json` and `countries.json`. A walk goes only if it is useless on all four kinds of day, to and from, with all connections and with the D-Ticket only, and whichever countries are switched on: a country's own walk may only be replaced by its own walks, and trips that a link replaces count as running. The nearest stop of each list stays, because the page names the tile after it. The special lists for the D-Ticket abroad stay whole.

| | Walks | Go | |
|---|---|---|---|
| Germany, new lists by line | 15,474,850 | 14.5% | 6 s. Growth over the old 10.8 million: 22% instead of 43% |
| Luxembourg, new lists by line | 129,497 | 13.2% | |
| Site as built on 23 December (old lists), 20 countries beside Germany, links, set | 79,849,342 | 22.8% | whole command 3 min; tile files 309.0 -> 267.6 MB |

- **Time in WebAssembly** (Node, new German lists, 5 places, both directions, mean of the best of 3): the step to the tiles 0.60 -> 0.56 s (old lists 0.49 s). The search does not change: 1.5 s, old lists 1.2 s.
- **Same results?** Every difference found is at a tile that can be reached at least as quickly on foot by way of a stop near both ends. The engine does not know that walk; it finds a short ride instead, and can lose that ride. With that walk added and equal change times, no value differs. With the engine as it is:
  - Germany, new lists, 10 random places, Monday-Thursday, to and from: 89 of 777 million values, 1 minute each.
  - All countries, 6 places, the same: 2,748 of 1,850 million, up to 27 minutes. All but one belong to one remote place in Spain, where the values are walks of about half a day; the largest is 2.9% of its value.
  - Germany, Luxembourg, Netherlands and Belgium with the D-Ticket only, 8 places, three kinds of day: below 18 hours 469 of 1,262 million, at most 3 minutes. Longer values could not be judged, because the export for the check cuts walks at 18.2 hours.
  - No value became quicker.
- **Changes on foot:** of the 893,092 new ones, 7.7% per direction can go, but only 0.2% in both. The search did not get faster.
- **Not tried:** the command on a site with the new lists of all countries, the page in a browser, a phone. The export reads the thinned site with the page's own code.
- **Always start from the full lists.** After any change to days, links or footpaths, package again and then thin again; the command refuses a site that was thinned before.

## Idea 6: make exact first what is probably in the wrong colour (web search and games; a literal method)

**Principle.** Look closely first where the cheap answer is least certain. The session for ideas from games and film proposed the rule and tried it on one place (`claude/ideas-games-film`).

**Here.** The quick picture of idea 2 is there; the tiles become exact in blocks of 128. The doubt about a tile is exp(-minutes to the next colour border / expected error), the doubt about a block is the mean of its tiles. The expected error of a block is seen from 4 of its tiles worked out exactly (3% of the tiles).

| Wrong colours left after a quarter / half / three quarters of the blocks (49 places) | Middle first | Doubt, error taken as 2 min | Doubt, error from 4 exact tiles | Best possible |
|---|---|---|---|---|
| Berlin, 60 km around, from | 89/79/35% | 67/28/5% | **36/18/3%** | 26/5/0% |
| Berlin, to | 90/77/36% | 65/23/2% | **39/16/3%** | 27/7/0% |
| Hamburg, from | 95/70/39% | 65/34/12% | **33/12/3%** | 22/4/0% |
| Hamburg, to | 88/73/42% | 47/15/1% | **38/11/1%** | 26/5/0% |

With 8 instead of 49 places and around Munich, Magdeburg, Frankfurt and Rostock it looks alike; Frankfurt is the hardest (23 to 27% left after half).

**Where it breaks down.** The 4 tiles per block must be worked out for every place of the list first, and scattered tiles cost more than whole blocks; that time is not in the table. Without them the rule costs next to nothing and is already far better than the middle first. Order worked out on real values, not in the page. What is on the screen should still come before everything else.

## Idea 7: the page's own station search forgives typing errors (genetics; a literal method)

**Principle.** A short piece of DNA is looked up in a genome although some letters were read wrongly. A piece with at most k errors, cut into k + 1 parts, has at least one part without an error. So look for the parts exactly ("seed") and compare letter by letter only where one is found ("verify"). Nothing can be missed.

**Here.** Without an answer from the address search, the page searches its own station names, and only for exact pieces of words. One wrong letter and it finds nothing. `trials/typing-errors/tolerant.mjs` allows one error in words of 4 to 8 letters and two in longer ones; wrong, missing, doubled and swapped letters count as one each. It needs no index and no further data. A test types the first word of a train station's name, with one error, and asks whether a stop within about 1 km is among the first 7:

| Error, all countries (917,823 names, 120 stations each) | Today | Forgiving | Its first line |
|---|---|---|---|
| none | 95% | 95% | 76% |
| wrong letter | 0% | 95% | 68% |
| missing letter | 13% | 78% | 56% |
| doubled letter | 0% | 93% | 76% |
| two swapped | 4% | 93% | 78% |

Germany alone (246,884 names, 250 stations each): 0 to 16% today, 86 to 94% forgiving. "mucnhen hbf", "oberusrel", "strassbourg" and "berlin sudkreutz" find nothing today and the right station with it.

- **Time in Node:** half of the searches under 0.09 s in Germany and 0.28 s in all countries, the slowest 0.7 and 1.1 s. Today's search takes 0.02 and 0.06 s. So use it only when today's finds nothing, or in a worker.
- **What it is worth.** Photon, the address search, forgives errors itself: it answered three of eight such questions, all three rightly. The other five got no answer in this trial; one tried again also broke off after 5 seconds, so it may be the connection of the test machine. The gain is therefore for the moments when Photon does not answer.
- **Not tested:** real typing by people, a phone, the order of results beyond "train stations first".

### Second trial: a slow processor, in the browser's own page

Chromium with the processor slowed four times, as a stand-in for a phone; the page's newest search code, names of the site before the rebuild. "Stands still" is the longest time in which the page could not react.

| | Germany | All countries |
|---|---|---|
| Typing errors forgiven, in one go | 0.2 to 1.4 s, page stands still all that time | 0.9 to 2.5 s, page stands still all that time |
| The same in steps, a pause after every 8 ms | 0.2 to 1.8 s, page stands still at most 0.03 s | 1.0 to 2.2 s, page stands still at most 0.02 s |
| Another letter typed after 0.1 s | old search given up at once | old search given up at once |
| Today's search among all stops, first time | 2 to 3 s, page stands still all that time | 10 s, page stands still all that time |
| The names prepared in steps instead (`namesInSteps`) | 0.9 s, at most 0.02 s | 2.2 s, at most 0.06 s |

- So the search has to run in steps (`tolerantSearchInSteps`); it finds the same as in one go.
- The 10 seconds are in the page already, without this idea. They come only when the address search fails: otherwise the page looks at the train stations alone. The time goes into decoding and simplifying each name by itself; a thousand at a time is about four times quicker.
- `namesInSteps` and then `completeNames` give exactly the page's names (917,823, none different).
- How to call it, stop it and check it: `trials/typing-errors/README.md`.
- With the page's newest search code the hits stay the same in kind: today 0 to 8% with an error, with the idea 72 to 100% (60 stations for each kind of error).
- Not tried: a real phone, its memory, other browsers.

## Tried and dropped

| Idea | Outcome |
|---|---|
| Correct the quick picture with every 16th tile worked out exactly (genetics: filling in what was not measured) | 98.0% (from) and 98.6% (to) in the right colour. But the scattered tiles cost 0.16 s per place, a third of all tiles, so most of the gain is gone. |
| Then exact only where a colour border is near | 99.4 to 99.6% right with 11 to 15% of the tiles, but natively 0.42 instead of 0.45 s per place: scattered tiles share no work. |
| Monday-Thursday as the reference for the other days, in the picture | Only 2% of Friday's trips differ, yet 6% (list of 6) and up to 17% (one village) of the tiles have another colour. Sunday 9 to 14%, single places up to 26%. With the quick difference on top: Friday 1.2 and 2.9%, Sunday no better than the quick picture alone or little (3.7 and 3.9%). |
| The same in the files | Friday's new trips are 0.3 of 4.6 MB. The storage format already keeps a trip once with a mark for its days, so nothing is left to gain. |
| A new timetable as a difference to the last one | Not measurable yet: the only two versions in the history were made from the same dates (0.3% new trips). At most 11 MB per release to save. Repairs measured on 24 December: "After an update" below. |
| Similar trips found by short common pieces (stop, next stop, minute) without comparing all pairs | Works: 1.3 to 1.5 s for 1.65 million trips. But little is left to find: 323 exact copies in all 17 countries (0.02% of the rides). 105 pairs of alike trains between the Norwegian file and those of Denmark (94) and Germany (11), for example Berlin-Malmö; Norway was not joined with them in this state. List for all four kinds of day, with 1 to 5 more shared with Sweden: `trials/quick-list/norway_shared_trains.csv`. Copies do not change a travel time. |
| Groups of places that use the same stops, one sum per group | 4 groups instead of 1 for 49 places: 4.6 instead of 5.7% wrong. Not worth it. |
| Give the stations new numbers, so that those used together lie together in memory (search engines renumber their documents) | Same values, no firm gain: along a curve through the map the search took 1.47 against 1.78 s in one run, 1.62 against 1.62 s in the best of later runs. The timetable's own numbers already keep neighbours together (half of all neighbouring stops are at most 3 numbers apart). A random order cost about 5 to 20%, so an order must not be lost when files are joined. |
| Predict a walk's seconds from the distance to the station and from the errors of near tiles, keep only the rest (sequence compression) | The seconds are 70% of the walk data. 9.8 instead of 11.0 bits per walk with today's coding, 9.4 with an arithmetic coder: about 7 to 10% off the walk data, for more work in the reader. Real paths wind too much. Possible, but idea 5 gives more for nothing. |
| Live weights for single parts of the day from a short description of the day's curve (vector compression) | Mean + 4 numbers per station instead of 24. "8 of 49 count double", mornings, evenings, nights: 0.2 to 0.8% of the tiles in another colour, against 0.4 to 1.2% with the mean alone and 0.7 to 2.3% with the old picture left as it is. All 24 numbers: 0.1 to 0.3%. Works, but the gain over the mean alone is small. |
| Station sums as the form for ready-made lists | 3.4 to 3.7 MB, no smaller than today's files, which already keep values by station. |

## Map of the reading (second round, goes on)

| Branch | State | What it gave |
|---|---|---|
| Web search: throwing index entries out beforehand | read: the 2001 and 2007 classics (abstracts), a comparison of 2026 (parts) | Idea 5. The comparison says why it helps everywhere: such work waits for memory, not for arithmetic |
| Web search: order of work, bounds, stopping early | read in round one; two works of 2024 to 2026 (parts) | Ideas 3 and 6. The newest exact index wins by keeping fixed blocks small enough for the fastest memory; our 128-tile blocks do the same already |
| Web search: compressing lists and graphs | begun: survey of 2020, copying from similar lists (2026), short lists (2026), all in parts | Lists copied from similar lists, reordered numbers. Stations are only 25% of our walk data, so little to gain; the seconds do not copy |
| Web search: order of the entries | begun: titles and abstracts | Tried with the stations' numbers, no firm gain (table above) |
| Web search: short codes for vectors | begun: overview of titles, abstracts | The day's curve in 5 numbers (table above) |
| Genetics: indexes of many genomes, trees of similar data | read: compression by a family tree (2025, full text skimmed), sets of colours in genome indexes (2024, parts), shared trees along a genome (2026, full text) | Put similar data side by side, then compress as usual; keep one of a group whole and the others as differences. For timetables the storage session already has both |
| Genetics: sketches, looking up pieces with errors | read: small stand-ins for genomes in an inverted index (2025, parts) | Idea 7. Stand-ins estimate how alike two things are; we need exact times, so no use |
| Genetics: filling in what was not measured, placing in a tree | open | |
| Web search: suggestions while typing | read: a large shop's system (2020, parts), search on the phone with typing errors (2022, full text) | Idea 7. Indexes pay from millions of entries; our names can simply be read through |
| Web search: keeping results | read: eight abstracts from 2008 to 2012 | After a change of data, discard only the results it touches, or by age and popularity. Our data changes as a whole, so all kept results go at once: nothing gained yet |
| Changing networks: values that stay the same | read: a work of 2025 (parts) | Search once with only the common rides and once with all rides; where both agree, every version in between agrees. Two searches more to save one: no use for one place |
| Web search: learned and tiered indexes, freshness | open | |
| Works in Chinese | begun: 21 hits, four looked at (abstracts, one only title) | Compressed lists, renumbering, stopping within a time limit: nothing new for us |
| Works in other languages | open | |

## Sources

| Work | Read | What it gave |
|---|---|---|
| [Anytime ranking on document-ordered indexes](https://arxiv.org/abs/2104.08976) (2021) | the parts on order, bounds and stopping | Ranges in the order of their bound; stop safely when no bound can beat the worst kept result |
| [Block-max indexes](https://research.engineering.nyu.edu/~suel/papers/bmw.pdf) (2011) | introduction and method in part | One bound per block instead of one for the whole list |
| [Aggregate nearest neighbor queries in road networks](https://cse.hkust.edu.hk/~dimitris/PAPERS/TKDE05-ANN.pdf) (2005) | introduction, method in part | Our meeting place, as a question about roads; bounds from straight-line distance |
| [Aggregate nearest neighbour on roads](https://jcst.ict.ac.cn/en/article/pdf/preview/10.1007/s11390-015-1560-z.pdf) (2015, China) | only a search engine's summary; the page asked for a check against robots | Many starting points replaced by a few centres |
| [Optimal aggregation](https://arxiv.org/abs/cs/0204046) (2002) | abstract | The best of several sorted lists without reading them to the end |
| [Compressive genomics](https://www.nature.com/articles/nbt.2241) (2012) | excerpts | Work in proportion to what is new, not to all data |
| [Imputation with Beagle 5](https://pmc.ncbi.nlm.nih.gov/articles/PMC6128308/) (2018) | method and results in summary | A few measured places, the rest filled in between |
| [Tag SNPs](https://pubmed.ncbi.nlm.nih.gov/14681826/) (2004) | only through later papers' summaries | A few that stand for many, chosen greedily |
| [minimap2](https://arxiv.org/abs/1708.01492) (2018) | excerpts | Short common pieces first, then chains of them |
| [Cascade ranking](https://arxiv.org/abs/1706.02093) (2017, China) | excerpts | Cheap stage, then exact stage |
| Chrome team: [How Google Search uses speculation rules](https://developer.chrome.com/blog/search-speculation-rules) | excerpts | Loading in advance, with measured gain |
| [Pruning policies for two-tiered inverted index with correctness guarantee](https://doi.org/10.1145/1277741.1277776) (2007) | abstract | A thinned index whose answers are proven to be the same (idea 5) |
| [Static index pruning for information retrieval systems](https://doi.org/10.1145/383952.383958) (2001) | abstract | Beginning of the field: entries that hardly matter are dropped, not exact |
| [Static pruning across sparse retrieval regimes](https://arxiv.org/abs/2608.16309) (2026, China) | abstract and parts | Thinner lists help in every engine, because memory is the limit |
| [The abc index](https://arxiv.org/abs/2611.28555) (2026) | parts on layout, bounds and order | Fixed blocks in the fastest memory; exact need not be slower |
| [Compact and efficient indexes for learned sparse retrieval](https://arxiv.org/abs/2610.12300) (2026) | parts on compression | Packing short lists in groups of 8, numbers reordered so that what occurs together lies together |
| [Techniques for inverted index compression](https://arxiv.org/abs/1908.10598) (2020) | parts on whole indexes | Overview; one made-up reference list per group of lists |
| [Copy, predict, code the rest](https://arxiv.org/abs/2605.21510) (2026) | abstract, introduction, background | Copy from a similar list, predict, keep only the surprise |
| [Fuzzy substring matching on the phone](https://arxiv.org/abs/2211.02767) (2022) | full text | Names on the device, typing errors allowed; distance to any part of a name, taken from comparing DNA (idea 7) |
| [Efficient and effective query auto-completion](https://arxiv.org/abs/2005.06213) (2020) | parts | Words in any order, 20 to 32 bytes per entry, for millions of entries |
| [Stable values in a changing graph](https://arxiv.org/abs/2502.10579) (2025) | parts | Bounds from the common edges and from all edges |
| [Trees along a genome, tskit 1.0](https://arxiv.org/abs/2602.09649) (2026) | full text | 2.48 million virus genomes in 32 MiB, because neighbours share their tree |
| [Phylogenetic compression](https://doi.org/10.1038/s41592-025-02625-2) (2025, found through PubMed) | full text, skimmed | Order by a family tree, then compress as usual: 10 to 100 times smaller |
| [Where the patterns are](https://doi.org/10.1101/2024.07.09.602727) (2024) | parts | Groups with one representative, the others as differences |
| Keeping search results: [2009](https://doi.org/10.1145/1526709.1526768), [2010](https://doi.org/10.1145/1772690.1772710), [2010](https://doi.org/10.1145/1835449.1835466), [2011](https://doi.org/10.1145/2009916.2010046) and four more | abstracts | Refresh by popularity and age; discard only what a change touches |
| [Compressed inverted indexes for sequence similarity](https://doi.org/10.1101/2025.11.21.689685) (2025) | parts | Similar data side by side makes the lists a third smaller; pairs that cannot reach a limit are dropped early |

No work was found that adds up timetable results at the stations before going to the tiles; only a few searches in English and Chinese were made.

## Running it

`export_inputs.mjs` and `inputs.h` come from `trials/search` of the branch `claude/research-search`. For all countries `loadJoinedChangeTimes` there needs `canonical` as its third argument now.

```
clang -O3 -msse4.1 -Wno-psabi -I<folder of inputs.h> -o check_quick trials/quick-list/check_quick.c -lm
./check_quick <inputs> 0 178395,813770,941037
clang --target=wasm32 -O3 -nostdlib -ffreestanding -fno-builtin -msimd128 -mbulk-memory -Wl,--no-entry -Wl,--strip-all -o engine_quick.wasm trials/quick-list/engine_quick.c
node trials/quick-list/bench_weights.mjs <inputs> engine_quick.wasm 49
```
`station_sums.c` holds all functions: `add_station_sums` after each search, `quick_tiles` once per list (24 hours), `weigh_stations` and `quick_values` for a changed weight. The table of idea 1 was worked out in Python with the same formula; `check_quick.c` covers ideas 2 and 3.

`trials/useless-walks/`: `thin_site.sh` does all for a site (`export_network.mjs`, `walk_lists.py`); `export_choice.mjs` writes what the page hands its engine, for `check.c`. `useless_walks.cpp` writes one byte per walk (1 = keep), `check.c` compares all values.
```
g++ -O3 -march=native -fopenmp -o useless_walks trials/useless-walks/useless_walks.cpp
./useless_walks <inputs> keep.u8 weekday friday saturday sunday
clang -O3 -msse4.1 -Wno-psabi -Iengine -I<folder of inputs.h> -o check trials/useless-walks/check.c -lm
SAME_CHANGE=120 WALK_ON=1 ./check <inputs> 0 1 keep.u8 948708,1173927
```
`trials/quick-list/block_order.py` works out the table of idea 6 from two files with the quick and the exact values.

`trials/typing-errors/`: `node --max-old-space-size=8000 trials/typing-errors/try.mjs <site folder> all 120` (or `home 250` for Germany alone) runs the test of idea 7. `node trials/typing-errors/page.mjs <site folder> 4` runs the second trial in Chromium (needs Playwright).

## Second round, 23 December, evening

- **Hidden borders** (`ideas/hidden-borders.md`): works; led to ferries missing in the source timetable.
- **Lines without a way back** (`trials/one-way-lines/`): works; led to a fault at Landsberg (Lech). It adds to `lines_that_end.py` of another session, which looks for whole lines that stop.
- **What if this line did not run?** (`ideas/one-line-missing.md`): works; a suggestion and a guard for updates.
- **The same trip entered twice** ("the same sample twice"): nothing to gain in Germany. Of 829,676 weekday trips only 274 are exact doubles. Spain has its own program for this.
- **Trips as paths through a "genome graph"**: instead of station numbers, only "the usual next stop" or "the second most usual". Station lists shrink from 2.01 to 1.30 MB for Germany. Not used, as the packed format was set aside elsewhere because speed counts more. Read as a list only: PBWT and its relatives, arXiv 2605.04244, https://doi.org/10.1101/051409.
- **Read on timetable faults:** "A Survey of Errors in GTFS Static Feeds from the United States", https://doi.org/10.32866/001c.116694 (abstract): about 21% of 632 files have an error a program can see; others only show when looked at by hand. "Recurring Public Transit Schedules", arXiv 2606.14713 (full text, most pages): groups days with the same timetable; says itself that it cannot tell a fault from an intention. "rt2gtfs", arXiv 2603.11477 (full text, most pages): timetables as they really ran, for English buses.

**Later the same evening:** the search for lines without a way back now covers all 21 countries on the finished files ([README](../trials/one-way-lines/README.md)); hidden borders now include 16 national borders; and what the missing ferries cost is measured ([missing ferries](missing-ferries.md)).

**Many stops in the same minute** (from "imputation"): `ideas/same-minute.md`. Rare, the repair works, useful as a check at updates.

**Between two cities** (from "admixture"): `ideas/between-cities.md`. In 16% of places the nearest big city is not the quickest to reach.

**When to fetch the sources again** (from web crawling): not worth a trial. The [estimate of how often pages change](https://arxiv.org/abs/2004.02167) (2020, full text) helps when there are far more pages than one can visit. We have a few hundred sources and can ask each one whether it has changed. One lesson to keep: counting "changed or not" at each visit underestimates sources that change several times between two visits.

**Rank lookup** (from web search): `ideas/rank-lookup.md`. The step from stations to tiles up to 1.35 times as fast with the same values, by a change of about ten lines.

**Planned changes** (from "essential genes", counting what is missing): `ideas/planned-changes.md`. The timetable shows which change times it was planned for. Czechia's are too long on our map, France's at small stations look too short.

**Smaller timetable files** (from genome compression): not tried. The storage session's pattern format already does what genome files do: each chain of stops is written as "like that earlier one, except", each trip as a start time only.

**First letters** (web search; works in the trial). When the address search is slow or silent, the page's own stations are listed with the shortest name first: "lon" shows no London. One entry per town, the town with the most trains first, puts the right town into the list after three letters for 82 of 100 people instead of 71. See `ideas/first-letters.md`.

**Single wrong times** (from genetics: a shift in reading that a second one makes good again; the idea is textbook knowledge, no paper was read for it). One mistyped time in a trip makes one ride too short and the next one too long by the same amount. The checks we have look for speeds no vehicle can reach; an error below that limit passes, and a search for the quickest way would pick just such a ride. **Finding: there is hardly anything to repair.** In 55 million pairs of rides in 19 countries, compared with other trips over the same three stops:

- About 100 pairs look like one wrong time (at least 4 minutes off, at most half the usual fast ride, made good on the next ride): Great Britain 42, France 24, Spain 16, Germany 15, Ireland 2, Norway 1. The clearest are trains near Murcia: Totana to Lorca in 8 minutes instead of 18, and the 10 minutes come back on the next 1.3 km. Whether each is an error was not checked against the operators.
- About 150 trips have a ride 5 minutes or more too short that nothing makes good, faster than 70 km/h in a straight line. Mostly single school and village buses.
- The effect on the map was not measured. With so few trips it can only be a few places at a few hours. Not worth a repair of its own; the program (`trials/single-wrong-times/`) takes under two minutes per country and can be run once for a new one.
- Blind for: stops with fewer than 8 trips in a row the same way (5 to 14% of the pairs), and errors that all trips of a line share.

**Holes in the rhythm: did not work** (from genetics: filling unread places from relatives who share the stretch around them; textbook knowledge). A direction runs every 30 minutes, one departure is left out, and Friday has exactly that one: a sign that a trip got lost on the other days. Looked for in 13 countries, Monday to Thursday against Friday and back.

- Found: 2 whole trips. That sounds good, but means little: of 3,651 trips taken out on purpose in five countries, the search found 158 (4%). In 27% of the cases the missing trip left three or more holes; the rest ran in no even rhythm, or beside other lines.
- So it says nothing about whether trips are missing. Comparing the days or two editions directly ("Has something silently gone missing?" in `ideas/living-navigation.md`) is the better way.
- One by-product: nearly all holes are there on both kinds of day (Germany 14,750, of which Friday fills 30). They look intended, or are the same mistake on both days; this cannot tell them apart.

Read for it: [Recurring Public Transit Schedules](https://arxiv.org/abs/2606.14713) (2026, results in the text, the rest searched by keyword). It sorts the dates of a timetable by which of them have the same trips. Of 39 Japanese operators, the listed ones have 3 to 39 such kinds of day. For us: one weekday stands for all, and this method would show for which operators that is a poor choice. It needs the full timetables with their calendars, not the finished files. Not tried.

**Residents within 45 minutes: the sketch loses, two things learned on the way.** From web search: HyperLogLog and its relatives count "how many different ones" in very little memory, and two such counts can be joined without counting anybody twice. So one pass backwards through the day could give every station its count at once. Germany, weekday, 245,446 stations, simplified network (`trials/reach-sketch/`), exact searches from 1,000 stations beside it.

- **It works, but is slower than counting.** Right on average (0.99 of the exact value), single values off by about 13% with 16 registers (usual estimate: 26%; the paper promises 18 against 27% for equal weights). It was stopped after two minutes, with 9 of 16 hours done. An exact search that ends after 45 minutes takes 0.07 ms from a station: for all stations at 16 start times that is under 5 minutes (worked out, not run). The sketch would only win if every minute of the day were wanted. Dropped.
- **Start times on the clock mislead.** Average over 6 to 21 h, against a start every 2 minutes. Timetables repeat by the hour, so a sample every hour or half hour meets the same minute again and again. A start by chance within each stretch costs the same and is far better:

| Starts between 6 and 21 h | Evenly spaced from 6:00: middle error, 9 of 10 below | By chance in each stretch |
|---|---|---|
| 15 (hourly) | 18.3%, 65% | 7.5%, 31% |
| 30 (half-hourly) | 12.4%, 44% | 4.8%, 18% |
| 90 (every 10 minutes) | 5.7%, 20% | 1.9%, 8% |

- **What for.** Every check or trial of ours that samples start times should draw them by chance within each stretch. The page is not concerned, it counts all minutes. For a ranking (only if the owner wants one) 144 such starts a day from 1.03 million tiles would be about 2 to 3 hours on one core for "within 45 minutes", against about 9 hours for the full count in `ideas/medical-imaging.md`. That is extrapolated from the simplified network; walks from tiles to several stops come on top.

Read: [All-Distances Sketches, Revisited](https://arxiv.org/abs/1306.3284) (2013, the introduction and the passages on this estimator), and the abstract of [City-Scale Visibility Graph Analysis via HyperBall](https://arxiv.org/abs/2604.08374) (2026).

**The way between street and platform: looked missing, is mostly counted already.** From Chinese and French work with ticket-gate data. When changing, our map counts getting off and boarding. At the first boarding and after the last ride it counts neither: the walk ends at the station's point on the map. For a bus stop that is right. For an underground station the stairs and passages are missing.

What others measured between gate and platform:

- Nanjing, four stations: most people take 2 to 5 minutes. The authors cite 20 to 70 seconds for Singapore and explain the gap with how the stations are built.
- Paris, RER A: on average about 55 m at Vincennes and 439 m at La Défense, at about 1 m/s. That is about 1 and 7 minutes.

Trial (`trials/station-ways/`): Germany, weekday, 1,000 starting stations, 15 starts by chance between 6 and 21 h, every destination within 60 minutes, weighted with residents. Simplified network, not our engine. A way is added at the first boarding and after the last ride, for rail only:

| Added at each end | All starting stations | Stations from which over 30% of the destinations are reached with rail last (91 of 1,000) |
|---|---|---|
| 1 minute | 0.3 min | 0.8 min |
| 1.5 minutes | 0.4 min | 1.1 min |
| S-Bahn and underground 2, train 2.5 | 0.5 min | 1.4 min |

- **Meaning.** On a trip of 44 minutes on average this is about 1%, for the rail-heavy starting points about 2 to 3%. The error always goes the same way: rail looks slightly too fast against the bus. Single starting points gain up to 10 minutes, because a train is just missed.
- The three values are assumptions, not measurements for Germany. So the next step was to check them.

**Checked: our walk already contains most of it.** 60 S-Bahn and underground stations drawn by chance in Berlin, Hamburg, Munich, Nuremberg and Frankfurt, 58 usable. For each, up to 150 street points 200 to 380 m away: the walk to our station point against the walk to the platform (average over its corners), on the same open map paths, which include stairs and passages.

| Missing per end | Average | Middle | 8 of 10 stations between |
|---|---|---|---|
| Distance only | 0.5 min | 0.5 min | -0.2 and 1.0 min |
| Stairs 2.5 times slower (assumed) | 0.6 min | 0.7 min | 0.0 and 1.2 min |
| The same, platform below ground (37 stations) | 0.7 min | 0.7 min | 0.1 and 1.2 min |

- **Verdict: no change needed.** About 40 seconds are missing at each end, less than the smallest row of the first table. That row makes trips 0.3 minutes longer on average, so the real effect is smaller still. My first suggestion, to charge part of the change time at the ends too, is withdrawn.
- Two of the 58 stations miss 3 minutes or more (one each in Berlin and Munich). Not looked at; it can be our station point or a gap in the open map.
- Not covered: ticket gates (Germany has none), queues, waiting for lifts, large train stations, other countries. Where gates and deep stations are common (London, Paris) the gap may be larger.

Read: [Estimate Passengers' Walking and Waiting Time in Metro Station Using Smart Card Data](https://doi.org/10.1109/access.2020.2965155) (2020, full text) and [Exploiting smartcard data to estimate distributions of passengers' walking speed and distances along an urban rail transit line](https://doi.org/10.1016/j.trpro.2017.03.006) (2017, full text). Searches in Chinese and Japanese brought mostly other subjects; only abstracts were seen there.

**Coupled trains: a real gap in the rules, but almost never in the timetable.** From genetics: people who share a long identical stretch of the genome share an ancestor, and the positional Burrows-Wheeler transform finds such stretches quickly by sorting (textbook knowledge; of the papers only the first lines in a result list were seen). Here: two trips with the same stations at the same minutes are probably one train of two parts. A traveller who comes with the one part and goes on with the other is already sitting in the right train. Our map asks for the full 5 to 8 minutes of change time, so it misses the connection and waits for the next train.

Searched in 17 countries, Monday to Thursday, trains without S-Bahn and underground (`trials/coupled-trains/`). Counted is a way from train 1 to train 2 that only the change time prevents:

| Country | Pairs of trains with a shared hop | Ways missed | of these, two hops or more together |
|---|---|---|---|
| Germany | 1,761 | 97 | 20 |
| Belgium | 346 | 228 | 72 |
| Netherlands | 162 | 86 | 0 |
| Spain | 545 | 41 | 6 |
| France | 161 | 2 | 0 |
| 12 others together | 113 | 0 | 0 |

- **Most hits look like chance:** two trains side by side on parallel tracks, as in Brussels between the South and North stations, or in Cologne between Deutz and the main station. The files do not say whether two trips are coupled.
- **What looks real is tiny.** The clearest case in Germany: Neuenmarkt-Wirsberg to Lichtenfels, 8 trains a day from Nuremberg, going on to Bamberg, 14 minutes lost, which hardly anybody rides, since direct trains go from Nuremberg to Bamberg. Coupled trains mostly start or end together, and then nobody has to cross over.
- **Verdict:** no rule of its own, no repair. For a new country the program takes under a minute.
- Not looked at: S-Bahn, and the other days of the week.

**Bus lines of the open map: names the missing lines in a town, almost without false alarms.** From web search: how much of the web did a search engine find? Compare two lists made independently; what the one has and the other lacks shows the gap. The paper read for it estimates one total share. For us that is no use (`ideas/species-counting.md` on the medical imaging branch says why: bus companies go missing as a whole). But the comparison itself, line by line, is what `ideas/medical-imaging.md` had proposed and could not try, because the map servers did not answer there. One did now.

How: all bus lines the open map draws within 3 km of a town, with their stops. A line counts as served if one single trip of ours calls at half or more of its stops near the town. No line names of ours are needed. Weekday (Monday to Thursday), `trials/lines-on-the-open-map/`.

| Towns | Lines on the map | Without a trip of ours |
|---|---|---|
| 10 ordinary German towns, chosen beforehand as a control | 223 | 0 |
| 20 German towns drawn by chance (15,000 to 150,000 residents) | 230 | 2 (a volunteers' bus in Bad Rappenau, line 203 in Bad Kreuznach) |
| 8 German towns the other gauges had left open | 98 | 48, in 7 of the 8 towns, see below |

**Germany, towns left open until now:**

| Town | Lines without a trip | Company on the map |
|---|---|---|
| Sömmerda | all 14 | ÖPNV Sömmerda, VWG des ÖPNV Sömmerda |
| Delmenhorst | 9 of 28 (201, 202, 204, 206, 207, 212, 213, 214, 218) | Delbus |
| Papenburg | 9 of 11 | Fischer Linienverkehre, Jacobs, Levelink |
| Füssen | 6 of 11 | Regionalverkehr Allgäu and partners, Regionalbus Augsburg, Postbus |
| Meppen | 4 of 16 (1 to 4, the town lines) | Levelink |
| Kevelaer | 4 of 7 | four volunteers' buses, no gap of a company |
| Nördlingen | 2 of 4 (503, 508) | Schwarzer |
| Buchloe | 0 of 7 | no gap by this test |

Marktoberdorf, Vreden and Montabaur: the server gave no answer.

**Abroad:**
- France: Pontarlier misses its town lines 1 to 7 (Keolis Monts-Jura), Martigues 9 of 15 (RTM Ouest-Métropole), Sallanches 2 of 8. Vitrolles (11 lines), Salon-de-Provence (21) and Épernay (10) are complete by this test; the other gauge had them as open.
- Sweden: Köping and Nyköping complete, Mjölby misses 1 of 4.
- Finland and Ireland: hardly any bus lines are drawn in the towns tried, so the test says nothing there.

**How far to trust it.**
- The map can be out of date: a line may have ended or changed. So each hit is a strong hint with a name to look for, not proof. None was checked at the company's own site.
- "No line missing" only means: none of those the map knows. Celle has 2 lines on the map, certainly not all.
- A line that runs once a day in our files counts as served.

**Use.** 1. The names say which timetable files to look for. 2. For the sentence "the town buses are missing here" on the page, these are candidates to confirm. 3. For whole countries the same test should run on the map extracts the walking step already downloads, not on a public server: after about 60 towns the server stopped answering. Not built.

Read: [Estimating Absolute Web Crawl Coverage from Longitudinal Set Intersections](https://arxiv.org/abs/2603.15416) (2026, full text). Two harvests of the same crawler overlap less the further apart they are; drawn back to "no time between", the overlap gives the share found: about 46% for German university sites. Map data © OpenStreetMap contributors, ODbL.

## The same for whole countries

**The question of the section "Bus lines of the open map", now for every line drawn in 15 countries.** One extract of the open map per country, all bus and tram lines with 5 or more stops, compared with our trips on weekday, Friday, Saturday and Sunday. A line is missing if none of our trips calls at half or more of its stops.

**How far the map can be trusted, per country:** the share of our own weekday bus and tram trips that are drawn on it. The higher, the more a silent map means. "Clear" are missing lines where at least half of the stops have no departure or arrival of ours at all on a weekday.

| Country | Our trips drawn | Lines drawn | Missing | of these clear | What stands out |
|---|---|---|---|---|---|
| Germany | 86% | 14,178 | 465 | 260 | list below |
| France | 87% (Paris and Lyon 97%) | 7,800 | 656 | 466 | list below |
| Great Britain | 64% | 4,137 | 119 | 36 | Nearly complete; Lerwick and Aylesbury to look at |
| Spain | 86% | 3,902 | 2,746 | 2,669 | Known: only parts of Spain are in. City buses of Barcelona (54 of 65) and Palma (32 of 42) are missing too |
| Belgium | 100% | 1,160 | 12 | 8 | Complete by this test |
| Netherlands | 98% | 1,223 | 37 | 30 | Volunteers' and holiday buses only |
| Luxembourg | 96% | 279 | 14 | 5 | Town lines of Wiltz |
| South Tyrol and Trentino | 97% | 398 | 24 | 19 | Small valley lines only |
| Slovakia | 100% | 499 | 379 | 378 | Known: regional and most town buses are missing |
| Czechia | 68% | 1,548 | 18 | 8 | Kladno, probably an old map |
| Sweden | 77% | 1,523 | 42 | 25 | No town stands out |
| Finland | 75% | 896 | 19 | 11 | Vammala: 7 of 9 town lines |
| Ireland | 48% | 318 | 4 | 2 | No town stands out, but half of our trips are not drawn |
| Norway | 44% | 417 | 5 | 0 | No town stands out, but more than half of our trips are not drawn |
| Denmark | 37% | 205 | 12 | 6 | Says little: two thirds of our trips are not drawn |

Not done: Estonia, Latvia, Lithuania, Slovenia, Cyprus and Iceland. The server used has no extracts of them, and the usual one cannot be reached from here.

**A check of the method that came by itself:** the two French towns with the most missing lines are Châtellerault (15 of 18) and Saumur (15 of 23). These are the two the new state of the page names already, found there in another way.

**Germany: towns where it is clear** (all 300 places in `missing/germany.tsv`):

| Town | Missing of drawn | Company on the map | Bus departures of ours within 2.5 km, weekday |
|---|---|---|---|
| Nordhausen | 11 of 11 | Verkehrsbetriebe / Stadtwerke Nordhausen (A to K, 21, 23, 25) | 2,799, trams among them |
| Edewecht | 10 of 10 | Bruns (374 to 397), Weser-Ems Bus (380) | 0 |
| Meppen | 10 of 12 | Levelink (1 to 4, 919 to 930), Elbert | 559 |
| Delmenhorst | 9 of 23 | Delbus (201 to 218) | 695 |
| Papenburg | 8 of 9 | Fischer, Jacobs, Levelink | 164 |
| Anklam | 8 of 18 | Anklamer Verkehrsgesellschaft | 315 |
| Nienburg (Weser) | 6 of 9 | VLN (2, 3, 4, 40, 42, 50) | 1,044 |
| Sömmerda, with Kölleda | 10 of 11 | ÖPNV Sömmerda, VWG des ÖPNV Sömmerda | 0 |
| Füssen | 5 of 8 | Regionalverkehr Allgäu, Regionalbus Augsburg, Postbus | 34 |
| Sögel | 4 of 4 | Emsländische Eisenbahn | 0 |
| Haren (Ems) | 3 of 3 | Levelink | 0 |
| Herzberg am Harz | 3 of 4 | Regionalbus Braunschweig | 100 |

Many lines of one company, spread over villages: Autokraft around Flensburg (18), Bischoff-Touristik (6). Missing volunteers' buses (Kevelaer, Hemer, Gauting, Leingarten, Bad Laasphe) are no gap of a company.

**An open timetable we don't use yet?** Only pages were read, on 23 December 2026; nothing was downloaded.

| Where | Source | Terms |
|---|---|---|
| Sömmerda, Kölleda, Nordhausen (Thuringia) | [VMT, open data](https://www.vmt-thueringen.de/service/open-data/): the network's area "and the whole of Thuringia", without Deutsche Bahn; no login | The page says CC BY and shows the address of CC BY 4.0, but the link behind it leads to CC BY-ND 2.0, which forbids changed versions. **To be asked at VMT before use.** Whether the two companies are inside is not said |
| Heilbronn, Leingarten, Löwenstein (Baden-Württemberg; few lines each) | [NVBW](https://www.nvbw.de/open-data/fahrplandaten): the whole state or parts of it | [Data licence Germany, attribution 2.0](https://www.nvbw.de/open-data/lizenz) for the files without line shapes |
| Edewecht, Meppen, Delmenhorst, Papenburg, Nienburg, Sögel, Haren, Herzberg (Lower Saxony) | [Connect](https://connect-fahrplanauskunft.de/datenbereitstellung/): timetables of northern Germany | Account needed, the licence is shown per file only after logging in. **Not cleared.** The separate query service allows own purposes and unchanged content only |
| Anklam (Mecklenburg-Vorpommern) | none found | – |
| Füssen, Deggendorf, Straubing, Regen, Nördlingen (Bavaria) | [Bayerninfo](https://bayerninfo.de/en/about-bayerninfo-1/data-offer/public-transport-data): no exports of its own at present, single ones need a contract; otherwise the nationwide file | – |
| Flensburg (Schleswig-Holstein), North Rhine-Westphalia | the states' data pages refused or did not answer | unknown |

**The nearest gain is Thuringia:** one file, no login, about 29 missing lines with these companies, and one question about the licence.

**France: towns where it is clear:** Châtellerault (15 of 18), Saumur (15 of 23), Senlis (9 of 9), Lillebonne (8 of 14), Châteaubriant (7 of 7), Hazebrouck (7 of 10), Martigues (9 of 12), Fourmies (6 of 6), Nyons (5 of 9), Saint-Gervais-les-Bains (5 of 8), Wormhout (5 of 5), Lodève (5 of 7), Le Mée-sur-Seine (4 of 4), Gisors (4 of 4), Pontarlier (4 of 8), Templeuve-en-Pévèle (4 of 4), Dinard (3 of 5), Sisteron (3 of 4), Saint-Sauveur (3 of 3), Orchies (3 of 3), Saint-Amand-les-Eaux (3 of 8), Saint-Flour (3 of 3), Clermont (3 of 9), Gien (3 of 4). The companies are in `towns-for-the-card.txt`, all 353 places in `missing/france.tsv`.

**For the note on the card** (list of 31 towns, `ideas/astro-physics.md`, 29):
- **37 towns to add**, in the same form: 12 in Germany (Delmenhorst is on the list already), 24 in France, 1 in Finland: `towns-for-the-card.txt`.
- **11 can go** with the newest timetables: Nîmes, Valence, Valenciennes, Belfort, Montbéliard, Douai, Arras and Compiègne now have 9,000 to 34,000 bus departures of ours around the middle, Telford, Tamworth and Ipswich 12,000 to 32,000. In Compiègne 4 regional lines of 16 are still missing.

**How far to trust it.** None of the lines was looked up at the company. A line on the map may have ended, been renumbered or moved, or run only in summer or in the ski season (Saint-Gervais, Les Gets, Morzine). Dunkerque, Kladno and Lerwick were taken off the list for that reason: many buses of ours run there. A line that runs once a day counts as served, so towns with too few trips are not found. For Denmark, Norway and Ireland a silent map proves nothing.

Program: `trials/lines-on-the-open-map/`. Map data © OpenStreetMap contributors, ODbL; the lists are under the ODbL too.

## Needless trips and companies compared (23 December, late evening)

**In short:** leaving out needless trips is not worth it. Comparing companies with each other shows no steady difference that would need correcting, but it led to two real faults: about 27 British bus trips with ride times several times too long, and a test line in France.

### Trips that can never be the best choice (failed)

**From the reading.** "Computing All Shortest Passenger Routes with a Tropical Dijkstra Algorithm" ([2412.14654](https://arxiv.org/abs/2412.14654); read: abstract, sections 1 to 3 and the conclusion, not the algorithm or the experiments). If only a shortest and a longest time is known for each stretch, a route is worth keeping exactly if it wins in its own best case: its own stretches at their shortest, all others at their longest.

**Here.** Our times are fixed, so the test becomes simpler: a trip is needless if one other trip of the same kind leaves each of its stops not earlier and arrives at each not later.

| Weekday | Trips | Needless |
|---|---|---|
| Germany | 847,506 | 2,579 (0.3%) |
| Great Britain | 435,118 | 469 (0.1%) |
| France | 321,122 | 689 (0.2%) |
| Netherlands | 122,561 | 135 (0.1%) |
| Spain | 63,682 | 346 (0.5%) |

Sweden, Belgium, Denmark and Luxembourg: 0.1 to 0.3%. Most have the same times as the trip that covers them, so they may be the same bus or train listed twice. Too few to make files or searches lighter. Program: `trials/covered-trips/`.

### Does one company's timetable run steadily fast or slow? (genetics: batch effects)

**Principle.** Samples measured in different laboratories differ a little because of the laboratory. So the first question is always whether samples from one laboratory resemble each other more than they should; correct only if they do. Source, found through PubMed and read up to the description of its example data: "Diagnostics and correction of batch effects in large-scale proteomic studies: a tutorial" ([DOI](https://doi.org/10.15252/msb.202110240)).

**Here.** The laboratory is the company. Between the same two neighbouring stops, buses from 6 to 20 h, each company's usual ride is compared with that of the others.

| | Companies compared | Middle | Half of them between | Nine of ten between |
|---|---|---|---|---|
| Germany | 255 | 1.00 | 0.97 and 1.03 | 0.90 and 1.10 |
| Great Britain | 419 | 0.99 | 0.92 and 1.05 | 0.83 and 1.16 |
| France | 78 | 1.01 | 0.93 and 1.08 | 0.84 and 1.21 |
| Netherlands | 16 | 1.01 | 0.99 and 1.05 | 0.93 and 1.13 |
| Sweden | 22 | 1.03 | 0.97 and 1.04 | 0.91 and 1.13 |

**No correction needed.** Differences of this size can be real: fewer stops, other hours, another road. The outliers in Germany (district of Cham 0.58, district of Landsberg 0.64) mostly have rides of one minute where others have two; times in whole minutes make that look large.

### What the outliers showed

**1. Rides that hold the time since the last timed stop instead of the last stop.** London school bus 646 needs 83, 140, 246, 358, 444, 523, 594 seconds from stop to stop; other buses need 40 to 70 there. The differences (83, 57, 106, 112, 86, 79, 71) fit. So each ride seems to contain all rides before it, starting again at every timed stop.

| Line | Trips a weekday | Whole trip in our file | With differences | Usual on these stretches |
|---|---|---|---|---|
| London 646 | 6 | 227 min | 57 | 76 |
| London 656 | 5 | 169 min | 39 | 56 |
| London 652 | 3 | 128 min | 45 | 42 |
| London 632 | 6 | 83 min | 29 | 27 |
| London 686 | 5 | 35 min | 12 | 10 |
| Hawkes Coaches 891 | 2 of 4 | about 64 hours | 10 | 9 |

(Middle value of the trips. In line 891 each ride is about 30,000 seconds, growing by 60 or 120: it looks like a clock time in place of a ride.)

**What it does to the map:** little. These are 27 trips, most of them school buses, and nearly every stretch has quicker buses. Times get too long, never too short.

**Repair, if wanted:** in these lines take the difference to the ride before, as long as the rides grow. Not looked up: whether the fault is in the published file or comes from our conversion, and the companies' own timetables.

**Other candidates, not checked one by one:** the program lists 120 trips in 21 countries (the London lines above included), among them 51 in France, 18 in Sweden, 3 in Germany. Some are certainly just slow: London SL10 and Leeds PR1, for example, look like ordinary rush-hour and event traffic.

**2. A test line in France.** Line "TEST1" of "Agence Ruban" (between Vaulx-Milieu, L'Isle d'Abeau and Bourgoin-Jallieu) has 20 trips a weekday, four of them with exactly 30 minutes between all stops. By its name and times it is a trial entry. **Suggestion: leave it out.** A search for "test", "demo", "dummy", "fictif" and similar words in the line and company names of all countries found only this one.

Program: `trials/companies-compared/`.

## What slows a walk: slopes and traffic lights (23 December, late evening)

**Where it comes from.** A study of driving times from open data alone (2602.15069, read up to the discussion) counts turns, lights and crossings on the way: plain length divided by speed is 21 % too short there, with the counts 1 % too long on average. The same question for our walks, which are length / 4.8 km/h.

### Slopes: the rule in use adds nearly twice too much

`walking/add_slopes.py` (used where height tiles are present, for example Switzerland) takes Tobler's rule, mean of up and down. Two studies fitted walking speeds to recorded walks. Time compared with flat ground, mean of up and down:

| Slope | Rule in use | 7,636 walks, 88,000 km, paved roads (2303.16065) | 98 hikes (bioRxiv 10.1101/188417) |
|---|---|---|---|
| 5 % | 1.02 | 1.03 | 1.07 |
| 10 % | 1.21 | 1.10 | 1.15 |
| 15 % | 1.44 | 1.21 | 1.27 |
| 20 % | 1.72 | 1.39 | 1.40 |
| 30 % | 2.44 | 1.97 | 1.66 |

The two do not share their data and agree well up to 20 %. The first also finds 4.85 km/h on flat paved roads, which supports our 4.8, and says that Tobler's rule is too quick on gentle descents. That is what goes wrong here: the rule is set to 1 on the flat, where it is far below its own peak, so every slope looks worse than it is.

**Suggestion for `add_slopes.py`:** with `a` = slope in degrees, factor = exp(0.00218 a² + 0.00389 a) × cosh(0.00726 a). One line; the rest stays.

**What it changes** (ways of up to 15 minutes to a stop; extra seconds, in brackets what one way in ten exceeds):

| Area | Rule in use | Measured |
|---|---|---|
| Oberberg | 60 (138) | 34 (78) |
| Wuppertal | 49 (115) | 28 (64) |
| Solingen, Remscheid | 32 (83) | 18 (44) |
| Bergisch Gladbach, Overath | 28 (93) | 16 (48) |
| Cologne | 3 (8 to 11) | 2 (6 to 7) |

So in Germany's hills the flat walks are about half a minute too short, a minute or more for one in ten; in the plain nothing changes. In steep countries the difference between the two rules is larger.

**Limits.** Both studies recorded people who like to hike, not people on the way to a bus. Heights are those of the surface every 30 m, smoothed over about 90 m; slopes below 4 % count as flat, bridges and tunnels too, as in the existing program. The first study's second slope (that of the hill itself) is set equal to the way's.

### Traffic lights: about one on the way to the stop in a big city, none in the country

| Area | Lights on the way to the nearest stop | To all stops within 15 minutes |
|---|---|---|
| Cologne, inner city | 1.04 | 2.32 |
| Cologne, outer districts | 0.45 | 1.13 |
| Wuppertal | 0.27 | 0.97 |
| Solingen, Remscheid | 0.15 | 0.61 |
| Bergisch Gladbach, Overath | 0.17 | 0.55 |
| Oberberg | 0.04 | 0.20 |

How long one light costs: a study of 18,009 lights in Hamburg (2403.18830, full text) names 60, 75 and 90 seconds as the usual cycles and 20 to 23 seconds as the middle green time by day, for all kinds of traffic together. Who arrives at random then waits 13 to 27 seconds on average (red² / 2 × cycle; own calculation). That makes roughly 15 to 30 seconds to the nearest stop in inner Cologne and next to nothing elsewhere.

**Not worth building in:** small, the map shows whole minutes, and the count is an upper bound, because people choose ways around lights and cross on red. Useful only as a sentence: "in big cities allow half a minute more for red lights".

Program: `trials/what-slows-a-walk/`. Paths and lights: © OpenStreetMap contributors (ODbL). Heights: Copernicus DEM GLO-30, © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018, provided under COPERNICUS by the European Union and ESA; all rights reserved.

## Two harmless failures: is the second way really a second way? (genetics; 23 December, night)

**Principle.** Many genes of yeast can be switched off without harm, because another one steps in. Switch off both and the cell is ill or dies ("synthetic lethal"). So a harmless single loss proves nothing. A study of 23 million pairs compares each double loss with what the two single ones let one expect; the stronger the effect, the more closely related the work of the two genes tends to be, and vital genes have about five times as many partners as the others. (According to PubMed: "A global interaction network maps a wiring diagram of cellular function", [DOI 10.1126/science.aaf1420](https://doi.org/10.1126/science.aaf1420); read as far as the section on genetic interactions within and between protein complexes.)

**Here.** `one-line-missing.md` takes out one line at a time and has the same blind spot. This trial takes out whole groups, as in a strike, alone and together: trains of Deutsche Bahn (S-Bahn lines run by it included), other trains, trams and underground, buses.

**Trial.** 700 homes in Germany, each one resident drawn at random. Mean time to the residents around (near ones count more, falling off over 25 km, up to 120 km), departures at 7:10, 11:25, 16:15 and 20:35. Walks as the crow flies × 1.3; journeys end at 5 hours or at the time on foot. Longer by:

| Taken out | Middle home | One in four over | One in ten over |
|---|---|---|---|
| Deutsche Bahn | 16% | 27% | 45% |
| all trains | 49% | 65% | 78% |
| tram and underground | 1% | 4% | 10% |
| buses | 38% | 52% | 97% |
| Deutsche Bahn, tram and underground | 24% | 41% | 59% |
| Deutsche Bahn and buses | 72% | 97% | 128% |

**The idea itself: hardly any case.** 24% of the homes lose under 10% without Deutsche Bahn and also under 10% without tram and underground. Only 2 of these 168 or so lose over 25% when both are missing. With buses as one of the two there is none, because almost everybody notices missing buses. The strongest pairs are where one expects them: S-Bahn and underground in Berlin and Nuremberg. One home in Berlin: 54 minutes, 65 without Deutsche Bahn, 57 without tram and underground, 90 without both. **Nothing to build from it.**

**What it showed on the way: homes depend on Deutsche Bahn very differently.** Without its trains (homes within 15 km of the centre; few homes per city, so only a first impression):

| City | Homes | Middle | From | To |
|---|---|---|---|---|
| Bremen | 7 | 9% | 4% | 15% |
| Essen | 11 | 11% | 8% | 18% |
| Cologne | 18 | 14% | 9% | 39% |
| Berlin | 27 | 17% | 8% | 32% |
| Hamburg | 15 | 19% | 12% | 36% |
| Munich | 15 | 21% | 16% | 35% |
| Stuttgart | 10 | 27% | 19% | 50% |
| Nuremberg | 13 | 53% | 31% | 103% |

**What could come of it (a suggestion, not built):** a switch "without Deutsche Bahn", like the one for the D-Ticket: on a strike day the map shows what still runs, and before moving house it shows how much a place depends on one company. It needs one more bit per trip; the company is in the trip facts already.

**Limits.** In real strikes some trains run by an emergency timetable, so these are upper bounds. Trains of other companies can stand still too when signal boxes are on strike. The company is known from its name in the timetable (24,512 trips a weekday counted as Deutsche Bahn).

Program: `trials/two-failures/`.

## A home for every hour? (plant breeding; 23 December, night)

**Principle.** A wheat variety can win on wet fields and lose on dry ones ("genotype by environment"). So breeders grow every variety on many fields and ask two things: does the same one win everywhere, and if not, what should the final order go by? Homes are the varieties here, hours and days are the fields.

**Read:** "An axiomatic approach to cultivar ranking in multi-environment trials" (bioRxiv [10.64898/2026.06.27.734959](https://doi.org/10.64898/2026.06.27.734959)), main text in full, appendix only begun. Many usual measures of "steady" can put a variety that is worse on every field above one that is better on every field. A few plain demands, such as "better everywhere must rank higher" and "a third candidate must not change the order of two", leave only the family of power means: plain average, geometric mean, squared average and so on, down to the smallest and up to the largest value.

**Trial.** Germany, page engine, both directions. 40 lists of two places and 18 of three, drawn by residents, 10 to 60 km from the first. For each 1,200 homes drawn by residents within 40 km. Which home is best from Monday to Thursday, 6 to 22 h, and how many minutes does it lose against the best one in other hours?

| Hours | Two places: middle | 1 in 4 over | 1 in 10 over | Most | Three places: 1 in 10 over | Most |
|---|---|---|---|---|---|---|
| Mon-Thu 6-9 | 0 | 0 | 1 | 11 | 6 | 15 |
| Mon-Thu 9-15 | 0 | 0 | 1 | 9 | 4 | 27 |
| Mon-Thu 15-19 | 0 | 0 | 1 | 6 | 0 | 3 |
| Saturday 8-19 | 0 | 0 | 1 | 12 | 1 | 34 |
| Sunday 8-19 | 0 | 0 | 3 | 10 | 2 | 40 |
| Mon-Thu 19-24 | 0 | 6 | 9 | 52 | 18 | 34 |
| Friday 19-24 | 0 | 6 | 13 | 24 | 8 | 30 |
| Saturday 19-24 | 0 | 6 | 25 | 76 | 9 | 31 |
| Sunday 19-24 | 0 | 6 | 14 | 50 | 19 | 33 |

- **By day the same home wins almost always,** on weekends too, although the times themselves differ. Nobody has to think hard about which daytime hours to count.
- **Late evenings are another field.** In one of four pairs of places the usual best home loses about 6 minutes or more against the best one for the evening, in one of ten 9 to 25.
- **A steadier home is rarely to be had.** Among homes at most 5 minutes slower in the usual hours, one that saves 10 minutes or more at the worst time exists in 10% of the pairs and 17% of the threes.
- **Which average hardly matters over the hours.** Squared instead of plain average over the nine kinds of hours: the same home in 90 and 94%.

**What follows.** The page's one weighted average is a sound basis for daytime life, and that is now measured, not only assumed. For those who are often out late it can pay to look at the evening hours by themselves; the page can do that already. **Nothing to build**; at most a sentence in the help: "Which daytime hours you count hardly changes the best area. Evenings can."

**Limits.** Homes are drawn, so the true best tile can be a little better. "19-24" also holds departures close to midnight, some of which arrive only the next morning; that makes the evening differences large. All places of a list count alike. The walk all the way is a straight line at 975 seconds per km.

Program: `trials/home-by-hour/`.

## One slow answer in a hundred (web search; 23 December, night)

**Principle.** A search engine asks many machines at once and is as slow as the slowest. So it does not wait for a straggler: it asks a second time and takes what comes first. That is common knowledge of the field. Our page already does both: 9 seconds of silence start a file again, a trickling file gets a second request.

**Read:** "Constructing efficient strategies for the process optimization by restart" ([2309.05877](https://arxiv.org/abs/2309.05877), opening pages only). Starting again pays when the time a task takes varies a lot by chance, and every restart throws away what was done. A download is mostly plain work, so throwing it away is the dear part. Read too, nothing for us: "Hierarchical BM25" ([2608.00229](https://arxiv.org/abs/2608.00229), about half): searches only the likeliest groups and may miss a right answer; our map must not. "A Scalable Crawling Algorithm Utilizing Noisy Change-Indicating Signals" ([2502.02430](https://arxiv.org/abs/2502.02430), most pages): a site's own notice "this has changed" was right in under a fifth of the cases, so compare the content, not the notice.

**What the page does today.** A file that breaks off is asked for from its first byte again. Our largest files have 15.6 MB. After four tries the page gives up, even if every try got further.

**The change** (about 40 lines, `trials/go-on-loading/data.js.patch`): keep what has arrived and ask only for the rest. If the file has changed meanwhile, the server sends it whole. As long as a try gets further, the tries are counted afresh. GitHub Pages can send the rest of a file (checked with one request to one of GitHub's own pages).

**Does the browser do it already? Not on our site.** *(Corrected the same night. The first version said "hardly any gain for Chrome"; that held only for a server that sends files as they are.)* GitHub Pages compresses our files on the way, and then no browser tried goes on by itself. The first patch did not either. The browser session found this on the real site and repaired it by one line (`trials/browser/resume.md`, branch `claude/research-browser`); the repair is now part of the patch.

| File of 15 MB with two breaks, server like GitHub Pages (measured by the browser session) | Today | With the change |
|---|---|---|
| WebKit for Linux (Safari's engine, not an iPhone) | 30 MB sent | 15 MB |
| Chromium, normal window | 30 MB | 15 MB |

**Safari on an iPhone and Firefox could not be tried.** This is what a first visit of 29.7 MB looks like on a ride with tunnels (simulated, 20 rides per line, the same tunnels for both; gaps of 15 seconds on average; "Try again" pressed after 2 seconds):

| Speed, time between tunnels | Middle: today | with the change | Slowest tenth: today | with the change | MB sent: today | with the change |
|---|---|---|---|---|---|---|
| 1 MB/s, 60 s | 30 s | 30 s | 52 s | 46 s | 31.5 | 29.7 |
| 1 MB/s, 20 s | 50 s | 47 s | 133 s | 88 s | 35.0 | 30.2 |
| 0.5 MB/s, 60 s | 64 s | 64 s | 116 s | 101 s | 33.1 | 30.0 |
| 0.5 MB/s, 20 s | 149 s | 110 s | 278 s | 198 s | 43.4 | 31.5 |
| 0.25 MB/s, 20 s | 419 s | 220 s | 774 s | 290 s | 61.0 | 32.2 |

- On a good connection nothing changes. On a bad one the slowest visits gain most, and "Try again" is hardly needed any more.
- Every file arrived without a wrong byte, also in Chromium when the file was exchanged in between, when the server ignored the request for the rest, and when it sent the wrong part. The same holds with a server that compresses, and there the second request beside a trickling file also asks only for the rest: 2.8 instead of 4.8 MB for a file of 3 MB.

**Verdict.** Worth building: on our real site it helps in every browser tried, and it costs nothing on a good connection. Still open: one try on an iPhone, and breaks on the real site.

**Limits.** The tunnels are invented, not measured. What has arrived is lost when the page is closed. The first visit's files are those of the manifest for one kind of day, not a recording of the page.

## There and back: does the direction matter? (genetics; 23 December, night)

**Principle.** Wind, rivers and currents carry genes more easily one way than the other, but most methods only say how closely two populations are connected, not which way. "Genetic Gravity: Extracting the Direction of Gene Flow from Population Graphs" (bioRxiv [10.64898/2026.11.28.769910](https://doi.org/10.64898/2026.11.28.769910), abstract only) looks for the direction. Every visitor of the page has to choose one: to the places, or from them. How much hangs on that?

**Trial.** Germany, page engine, 89 places drawn by residents, for each 1,200 homes drawn by residents within 60 km. The hour is that of the departure in both directions.

| Hours | Travel time, middle | There and back differ by: middle | 1 in 10 over | Another of the five colour ranges | Another shade |
|---|---|---|---|---|---|
| Mon-Thu 6-22 | 139 min | 4 min | 23 min | 4% | 16% |
| Mon-Thu 6-9 | 134 | 5 | 20 | 5% | 16% |
| Mon-Thu 9-15 | 134 | 4 | 16 | 4% | 13% |
| Mon-Thu 15-19 | 134 | 5 | 23 | 5% | 17% |
| Saturday 8-19 | 143 | 4 | 19 | 4% | 14% |
| Sunday 8-19 | 146 | 4 | 21 | 5% | 15% |
| Mon-Thu 19-24 | 206 | 18 | 72 | 11% | 37% |
| Saturday 19-24 | 181 | 13 | 94 | 12% | 35% |
| Sunday 19-24 | 211 | 18 | 75 | 11% | 38% |

- **By day the choice hardly matters.** The order of the homes is nearly the same, too (rank agreement 0.99, lowest place 0.93). Whoever looks at the wrong direction by mistake is hardly misled.
- **In the evening it does.** Over the whole country no direction is slower, but single places are "uphill": near Dinkelsbühl the way home, leaving between 19 and 20 h, takes 5 hours longer than the way out, because the last bus has gone. This fits "Home before dawn" of the living-navigation session.
- **There in the morning and back in the afternoon** is about 8 minutes shorter for both ways together than twice the daily average from 6 to 22 h.

**What follows.** Nothing to build. Two sentences for the help, if wanted: "By day it hardly matters which direction you choose. In the evening it does: for the way home choose 'from the places'."

**Limits.** Only homes within 60 km, Germany only. An hour is an average over its minutes, waiting included. The timetables of the weekend and of Friday were not compared with each other.

**Looked at on the way, nothing to gain: what should the browser keep between visits?** Search engines know that the rule "throw out what was not used for longest" fails when one long pass flushes out everything else. Our page is safe from that: long lists are never put into the store. "When Fancy Eviction Fails" ([2609.28870](https://arxiv.org/abs/2609.28870), about half) compares 14 rules on real records of use: hardly any beats the simple one, and those that count how often something was used do much worse. So the page's rule stays.

## Fewer letters: the busiest station first (web search; 23 December, night)

**Principle.** Search engines measure their suggestions by how many letters one must type until the right one is in the list. The plain rule "what is asked for most comes first" already does well. The survey "A Survey of Query Auto Completion in Information Retrieval" ([10.1561/1500000055](https://doi.org/10.1561/1500000055); the parts on measures and on presentation read) adds that more than three quarters of all clicks go to the first two lines.

**Here.** The page has its own train stations. It shows them when the address search is slow or fails. Main stations come first, and among the others the *shortest name*: "ha" gives Hagen, Halberstadt, Halle; Hamburg and Hannover are missing. "be" gives Bernburg and Berchtesgaden before Berlin.

**Trial.** 300 wishes "near home" (the train station nearest to a resident drawn at random) and 300 wishes "busy station" (drawn by departures), typed letter by letter; Germany, the page's own search code. The new order keeps main stations first, but takes the one with the most departures instead of the shortest name, and it ignores "S" and "S+U" at the start of a name.

| Wanted station is among the 7 lines after | Near home, today | Near home, new | Busy, today | Busy, new |
|---|---|---|---|---|
| 2 letters | 23% | **39%** | 29% | **50%** |
| 3 letters | 51% | **68%** | 55% | **79%** |
| 4 letters | 72% | **82%** | 77% | **88%** |
| Letters until it is the first line, mean | 6.6 | **5.8** | 6.2 | **5.4** |

- Of the 300 wishes near home, 118 need fewer letters, 141 the same, 41 more. Those 41 are mostly small stations with short names: Düren, Roth, Lehrte need 3 letters instead of 2.
- **No gain:** each town only once, residents nearby instead of departures, main stations counted ten times.

**What it needs.** One number per station, its departures, in the station file; and one changed line in the sorting.

**A step further, only a suggestion.** Today nothing appears until typing pauses for 0.4 s and an answer has come over the network. A list of the 8,132 German train stations, in this order, would be 87 kB. Looking through it takes about 0.5 ms per letter on the test machine (today's search 6 ms). So the first lines could stand there with every letter, and many visitors would never have to ask the address search. Snapchat searches the names of friends on the phone for the same reason, "Fuzzy Substring Matching" ([2211.02767](https://arxiv.org/abs/2211.02767), read in full); its test for typing errors comes from genetics, the Smith-Waterman alignment.

**Limits.** Drawn wishes, no real visitors: how people really type, and whether they want a station, a town or an address, is not known. "Busy" is drawn by the same departures that make the order, so "near home" is the fairer test. Lists that change under the finger are a danger of their own; the page avoids that today.

**Looked at and left:** positional Burrows-Wheeler transform for genomes, "Faster Iterative φ Queries on the Positional BWT" ([2605.04244](https://arxiv.org/abs/2605.04244), most of it): pure theory, no measurements. A search in Chinese for surveys on search engines brought nothing of use.

## Too good to be true? The winner's curse (genetics; 23 December, night)

**Principle.** Whoever looks through a million places of the genome and reports the strongest ones reports them too strong: chance helped them win. Later studies find less. According to PubMed, two papers describe this and how to correct it: "Quantifying and correcting for the winner's curse in genetic association studies" ([10.1002/gepi.20398](https://doi.org/10.1002/gepi.20398)) and the review "Review and further developments in statistical corrections for Winner's Curse in genetic association studies" ([10.1371/journal.pgen.1010546](https://doi.org/10.1371/journal.pgen.1010546)); abstracts only. The first says that the overestimate shrinks as the study gets stronger.

**Here.** The engine takes the quickest of many ways from every home, and the eye then goes to the best tiles. If each walk is a little wrong, both choices favour the walks that are wrong in the good direction.

**Trial.** Germany, page engine, 60 places, 3,000 homes each within 40 km, Mon-Thu, 6 to 22 h, middle travel time 113 minutes. The walks as they are count as the truth; the map sees each walk from a home to a stop with an invented error of its own.

| Usual error of a walk | Shown minus true, all homes | In the 1% best homes | In the worst tenth | Spread of the single homes |
|---|---|---|---|---|
| 10% | -0.4 min | -0.1 | -0.5 | 1.8 |
| 20% | -1.4 min | -0.3 | -1.5 | 3.8 |
| 30% | -2.9 min | -0.8 | -2.8 | 6.0 |
| 20%, the same for all walks of a home | -0.4 min | -0.3 | +0.8 | 4.6 |

- The curse is there, but small: about 1% of the travel time with errors of 20%.
- The best homes suffer least, because their walks are short. The 1% that the map calls best take 22.8 minutes on average in truth; the best possible 1% take 22.7.
- **Nothing to correct.** Chance errors in single walks hardly harm the map. If more work goes into walks, it should go to errors that all walks share, such as the rule for slopes.

**Limits.** The size of the errors is invented; how wrong our walks really are is not known. Only walks at the home were changed, not walks between stops and not the timetable. Late vehicles are a different matter: "When trains are late" of the living-navigation session.

## Town or street? (genetics; 23 December, night)

**Principle.** Population genetics splits all differences into two parts: those between populations and those between members of one population ("F-statistics"). If nearly everything lies between, it is enough to know where somebody comes from. According to PubMed, the standard review is "Genetics in geographically structured populations: defining, estimating and interpreting F(ST)" ([10.1038/nrg2611](https://doi.org/10.1038/nrg2611); abstract only).

**Here.** Somebody looking for a home first chooses a town, then a street. Which of the two decides the travel time? And is one tile (about 0.8 km across) fine enough?

**Trial.** Germany, page engine, 45 places drawn by residents, all inhabited tiles within 40 km (about 12,000 per place), Mon-Thu, 6 to 22 h, one way to the place.

| Two residents live apart by | Their times differ by, middle | 1 in 10 over | Another of the five colour ranges |
|---|---|---|---|
| under 1 km (next tile) | 4 min | 9 min | 6% |
| 1 to 2 km | 7 | 18 | 11% |
| 2 to 5 km | 12 | 33 | 20% |
| 5 to 10 km | 20 | 53 | 31% |
| 10 to 20 km | 30 | 76 | 42% |
| 20 to 40 km | 44 | 109 | 54% |

- **The town decides.** 94% of all differences (measured as variance) lie between squares of 5 km, 83% between squares of 10 km. That includes the plain effect of being nearer.
- **The street is still worth a look.** The quickest inhabited tile within 1 km that is *not nearer* to the place saves 4 minutes per trip in the middle case, and more than 11 in one case of ten. Within 2 km it is 7 and 18 minutes. On long trips it is hardly more than on trips of an hour: it is the stop at the door that counts.
- **The tiles are fine enough for the five colour ranges:** next to each other, only 6 in 100 pairs of residents fall into different ranges. Smaller tiles would show finer minutes, but seldom another colour range.

**What follows.** Nothing to build. A sentence for the help, if wanted: "First look for the right town, then zoom in: a kilometre further, a trip is often 4 minutes shorter, sometimes 11." The zoom already shows it.

**Limits.** One place at a time; to places with 50 residents or more in the tile. "Quickest tile around" is the best of several, so part of the gain is luck in the estimated walks (see "Too good to be true?"). Differences inside a tile are not in it. Squares are not towns.

**Read for this round, nothing new to try:** "Copy, Predict, Code the Rest: Lossless Graph Compression with Decoder-Side Neighbor Prediction" ([2605.21510](https://arxiv.org/abs/2605.21510), parts): files a good deal smaller, but much slower to unpack, which would hurt on a phone. "Dynamic Superblock Pruning for Fast Learned Sparse Retrieval" ([2504.17045](https://arxiv.org/abs/2504.17045), abstract): skips whole groups of blocks by a bound; bounds for blocks of tiles were tried before.

## The first search waits for the wrong thing (web search; 23 December, night)

**Principle.** Large search engines keep a small index of what is asked for most in quick reach and turn to the full one only when it is needed. "On the Feasibility and Implications of Self-Contained Search Engines in the Browser" ([1410.4500](https://arxiv.org/abs/1410.4500), only the start of the abstract seen) asks how much of a search can run in the browser itself.

**Finding on the live page.** The address search has answered, but the page holds its answer back for up to 4 seconds: it wants to add the town's own station and waits for the station files of all countries (13 MB, one after the other). On most lines they do not arrive in time. So a first visitor waits the full 4 seconds and gets the list *without* the station. Only train stations are used at this point: 22,663 of 940,000 stops.

**Trial.** All train stations in one file of 0.28 MB, loaded with the first search. The large files only come when they are needed: for bus stops, when the address search does not answer. Live page, Chromium, laptop size, fresh visitor, one or two runs each, seconds after the last letter:

| Line | Address search answers after | Today | With the small file |
|---|---|---|---|
| 8 Mbit/s | 0.2 s | 4.8 s, without the station | **0.8 s**, with "Karlsruhe Hbf" |
| 50 Mbit/s | 0.2 s | 4.8 s, without the station | **0.8 s**, with it |
| 2 Mbit/s | 0.2 s | 5.3 s | **1.8 s** |
| 8 Mbit/s | 1.5 s | 6.3 s | station after **1.3 s**, all after 1.9 s |
| 8 Mbit/s | never | 17.5 s | stations after **1.3 s**, bus stops after 18.7 instead of 17.8 s |

0.4 s of each number is the page's own pause after typing. Data for the search: 0.3 instead of 3.8 to 13 MB.

**Checked.** For 412 questions (400 station names drawn at random, 12 large towns) the first four stations are the same places in 407. The others differ in order or in the last one or two. Without the new file the page does what it does today.

**Cost.** One more small program at every update, one changed place in `search.js`.

**Limits.**
- It helps until the large files are there. The page still loads them after the first place is chosen, for "Near ..."; the names by region ("Networks", 1c) end that. Both together, and hardly anyone needs the 13 MB.
- The address search is a stand-in here. How quickly the real one answers was not measured.
- Not tested: a real phone, other browsers.
- The small file joins the stations of all countries. Whether every licence allows that in one file has to be looked at; Paris and Lyon are kept apart already.

**Even smaller step, without a new file:** wait 0.5 s instead of 4 s for the station (`searchWaitForStationsMilliseconds`). One number; the answer comes about 3.5 s sooner on a first visit, but still without the station. Calculated, not tried.

**Fits together with** "First letters": the same file could carry one number per station, its trains per day, for the better order.

**Built as a patch** (24 December): `trials/light-names/light_names.patch`, on step B with 22 countries, order as in "First letters". It replaces the first trial. The packed page of step B, seconds after the last letter:

| Line | Address search answers after | Step B | With the patch |
|---|---|---|---|
| 8 Mbit/s | 0.2 s | 4.8, without the station | **0.8**, with it |
| 8 Mbit/s, typed right after opening | 0.2 s | 5.3, without the station | **1.3**, with it |
| 50 Mbit/s | 0.2 s | 3.5 | **0.8** |
| 8 Mbit/s | 1.5 s | 6.3, without the station | station **1.3**, all 1.9 |
| 8 Mbit/s | never | 15.5 | stations **1.3**, stops 17.7 instead of 15.9 |

- Of 300 station names, 296 give the same first four stations as the large files. The 18 fixed questions are all good with both.
- One small file missing: the search goes on without that country's stations. The main one missing: as before.
- Sources that ask for the same licence have files of their own: Slovenia, France, Paris and Lyon. The question about licences above is settled that way.
- With the names by region of step B, a visitor for whom the address search answers no longer needs the 13 MB for searching or tapping.
- Not tested: a real phone, Safari, Firefox, a complete run of `pack_all.sh`.

**Is there a second such wait in the search? No.** Before it shows results, the page also makes sure that the map around every result is known. With eight places named Neustadt all over Germany and beyond this costs only two borders of countries, 64 kB: the results stand after 0.8 s at 8 and at 50 Mbit/s, after 1.9 s at 2 Mbit/s (live page with the small file, address search as a stand-in). Nothing to repair. What the map itself waits for is the subject of other sessions and was not looked at again.

## Why grey? Nothing is grey (web search; 24 December)

**Principle.** A shop's search that finds nothing loses the customer. Databases have a remedy: name the one condition that shut everything out, so that it can be dropped. Read: only titles and abstracts, among them "Query Rewriting for Voice Shopping Null Queries" ([10.1145/3397271.3401052](https://doi.org/10.1145/3397271.3401052)), which replaces a failed question by a similar one that works.

**Here.** A tile without a value would be such a failed question. The card could say why: no stop within reach, no trip on that day, or no way onward.

**Trial.** 82 million residents of Germany; 4,000 homes to 12 places, every hour of the day, Mon-Thu and Sunday. **Not one tile without a value.** Every inhabited tile has a stop in its table, if need be hours away, and every such home has one with trips on Sunday too. Nothing to explain, idea dropped.

| Nearest stop on foot | Residents |
|---|---|
| up to 10 min | 95.2% |
| 10 to 20 min | 3.9% |
| 20 to 30 min | 0.5% |
| more | 0.5% |

About one trip in eight takes more than 12 hours, all hours of the day and night counted, between two homes drawn anywhere in Germany. Why a time is long is answered elsewhere (waiting for the departure: "Splits" of the session on games and film).

**Limits.** Germany only; islands of other countries were not looked at.

## Genes nobody uses (genetics; 24 December)

**Principle.** Bacteria that live inside a host lose the genes they no longer need; what is left is small and quick to copy (textbook knowledge, no paper read for it). Web pages carry such unused code too: "JavaScript Dead Code Identification, Elimination, and Empirical Assessment" ([2308.16729](https://arxiv.org/abs/2308.16729), parts read) removed it from 30 pages on a phone. They loaded a little sooner (small effect); the first picture did not come sooner.

**Trial.** Live page, one visit in Chromium: open, zoom, tap, drag, search, add a place, turn to upright format.

| File | Runs | Over the line | Of that used, about |
|---|---|---|---|
| Map library | 35% | 278 kB | 93 kB |
| Hexagon library | 38% | 66 kB | 27 kB |
| Page's own `main.js` | 61% | 40 kB | 25 kB |

**Not worth it.** About 0.2 MB could go, while the page loads some 32 MB of data within 5 s of opening on a fast line, before a place is chosen. At 8 Mbit/s it is 0.2 s at the start (calculated). Against that stands a cut-down library that has to be made anew at every update and breaks where nobody has tried it: other browsers, touch, the map background.

**Limits.** One visit, one browser, no map background: with it, more of the map library runs, so even less could go.

**Also read, nothing to try:** "A Universal Scheme for Dynamic Partitioned Shortest Path Index" ([2310.08213](https://arxiv.org/abs/2310.08213), summary and the beginning): cutting a network into parts with a common table of the borders, and keeping it right when roads change. Our regions with their shared table are built that way already.

## One gene, many names (genetics; 24 December)

**Principle.** The same gene has carried many names in different laboratories. Databases therefore keep one valid name and a list of the others, and a search finds it by any of them (textbook knowledge, no paper read for it). Towns are the same: Strasbourg, Straßburg, Estrasburgo.

**Trial.** 1,105 towns with more than 40,000 people in 22 countries whose station the page's own search finds; their names in ten languages from [GeoNames](https://www.geonames.org/) (CC BY 4.0), 1,647 in all. Is the town among the first three answers?

| | Today | With the table |
|---|---|---|
| Not found | 623 | 59 |
| of them in English | 47 | 15 |
| of them in German | 122 | 19 |

Not found today: "The Hague", "Seville", "Straßburg", "Nizza", "Londres", and the German towns' full names "Esslingen am Neckar" and "Ludwigshafen am Rhein". What is left with the table is mostly no name anybody types ("Croydon Grants").

**Does it spoil anything?** Of 2,258 names typed, 1,669 give the same answer as before, 538 found nothing before, 18 gain another town below the first. 33 have another first answer; I read them all. Nearly all are better ("Hambourg": Hamburg, no longer Chambourg). Stations with exactly the name typed come first, then up to three that begin with it, then the other town: "Bergen" gives the three Bergens before Mons, which is Bergen in Dutch. The two checks of the search pass.

**Limits.** Only the page's own search was tested. The address search answers a little later and knows some of these names; which ones was not asked, as no series of questions is sent to it. So the gain is a quicker answer, and one at all when the address search is silent. First letters of another name ("Nizz") count only when nothing else is found. In Chromium, on the trial page of step B with a silent address search: "Straßburg" gave three bus stops in Germany before, now Strasbourg; "Nizza" gave Pianizza, now Nice; "The Hague" gave bus stops, now the central station. Then once more with the light names and a complete packing (`pack_all.sh`, all checks good): nine names right, no file missing, the first stations 1.3 s after typing at 8 Mbit/s, as without the table. Safari and Firefox are not tried.

**Built as a patch:** `trials/town-names/`.

**Also searched:** Japanese and Spanish studies of travel times by public transport, by title and summary only (OpenAlex). Mostly single cities; nothing to try. "Compact Answers to Temporal Path Queries" ([2507.22143](https://arxiv.org/abs/2507.22143), main parts read): answers over time kept as intervals. Pure theory for databases, no measurement; our 24 values per tile are small already.

## What is on the screen comes first (web search; 24 December)

**Principle.** Searches for places weigh how well the name fits against how near the place is. "H2CE: Modeling Geo-Semantic Interactions for POI Reranking" ([2610.11277](https://arxiv.org/abs/2610.11277), main parts read): without distance, rating and number of reviews the first answer is right in 55% of the questions, with them in 71%; for distance alone no figure is given in the parts I read. The page's own station search does not look at the map: "Neustadt" gives the same list over Dresden and over the Palatinate.

**Trial.** The map shows 60 x 40 km around a random station of the 22 countries, its name is typed, 90 stations per line. Rule: up to three stations on the visible map that hold the typed words as whole words come first; a train station that begins with the question stays before them.

| Typed | Listed today | With the rule | First today | With the rule |
|---|---|---|---|---|
| Train station, whole name | 100% | 100% | 98% | 98% |
| Train station, last part of the name | 49% | 56% | 43% | 47% |
| Stop, whole name | 90% | 97% | 88% | 97% |
| Stop, last part of the name | 69% | 87% | 53% | 76% |

Far towns do not suffer: 50 large towns typed over Munich, Berlin, Paris and the country near Bremen, the first answer stays the same in all 200.

**Small use.** The page's own search lists stops only when the address search is silent or finds nothing, and the address search is told the middle of the map already. So this helps on bad days only. About ten lines in `searchStations`; no patch made. Worth taking along if somebody works on the search anyway.

**Limits.** Random stations, not what visitors type; the last part of a name is often only "Bahnhof". Trial: `trials/in-view/in_view.mjs <site folder> <web folder> 90`, about 90 s.

## Which changes are planned: buses (genetics; 24 December)

**Mostly done before.** [Planned changes](planned-changes.md) of 23 December had already compared the waits between trains with chance, for all countries and with error ranges. This section was written without looking there. For trains that file holds, not the rows below. New here are only the stops where German buses are made to meet; the older file found no such pile-up between buses in Czechia and concluded that the method says nothing about buses. For Germany it does.

**Principle.** Two genes that turn up together more often than chance allows ("linkage disequilibrium") tell of a common history. According to PubMed, that is a sensitive sign of the forces that shape a genome: "Linkage disequilibrium: understanding the evolutionary past and mapping the medical future" ([DOI](https://doi.org/10.1038/nrg2361), only the abstract read; PubMed Central gives no full text). Carried over: if the arrival of one line and the departure of another lie a certain number of minutes apart far more often than chance allows, somebody planned that change. The timetable itself then says how long a change takes, without a word about it in the file.

**Trial.** Germany, Monday to Thursday, departures from 6 to 20 h, only those where nothing else goes to the same next stop for 30 minutes before and after. Number of pairs by gap in minutes:

| From, to | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | usual (-10 to -6) | our rule |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Train, train | 2,123 | 2,248 | 2,534 | 2,731 | 3,491 | 3,785 | 4,378 | 4,156 | 3,656 | 2,770 | 5 (7 or 8 at large stations) |
| Train, bus | 2,575 | 2,751 | 2,786 | 3,407 | 3,416 | 4,375 | 4,611 | 4,098 | 3,940 | 3,096 | 4 |
| Bus, train | 11,194 | 10,659 | 11,152 | 11,993 | 12,860 | 13,668 | 13,541 | 13,064 | 12,969 | 11,632 | 4 |
| Bus, bus | 119,779 | 100,874 | 102,470 | 102,944 | 96,111 | 100,617 | 92,554 | 89,439 | 89,236 | 85,597 | 3 |

- **With trains our rule fits:** planned changes begin at 3 to 4 minutes and are most frequent at 5 to 6. The older file says the same, and more exactly: large German stations perhaps a little long.
- **Buses are made to meet at 0 to 2 minutes, and there the map misses the change.** Much of it is parallel lines, where nobody would change; without them most of the rest is one bus ending where another starts, perhaps the same vehicle. For the passenger it is all the same: the change works.
- **It happens at few stops:** 794 have at least 20 such meetings and more than three times the usual number, together 29,651 where chance gives about 4,000. Many are called just that: "Buchholz, Treffpunkt", "Bad Wildungen Treffpunkt", "Bergkamen, Busbahnhof"; also Amberg, Kleve, Hoyerswerda, Lingen.
- **Checked on other days:** the same stops on Saturday have 5,534, 3,878 and 5,427 pairs at 0, 1 and 2 minutes, against 560 to 940 at -10 to -6; on Sunday 2,016, 1,403 and 1,861 against 310 to 470.

**What the map would gain.** Changing between buses at once at 745 of these stops (49 could not be placed), 6 to 22 h, all inhabited tiles within 40 km of a place:

| Places | People who gain 5 minutes or more on average | Mean gain | Largest gain of a tile |
|---|---|---|---|
| 36 drawn by residents | 0.17% | 0.04 min | 20 min |
| Lingen | 3.3% | 0.8 min | 67 min |
| Bergkamen | 3.7% | 0.5 min | 18 min |
| Hoyerswerda | 0.6% | 0.1 min | 49 min |
| seven other towns with such a stop | 0 to 1.1% | 0 to 0.1 min | 0.4 to 21 min |

**Judgement.** True, but small: a matter for villages around a few dozen towns. Not worth new ready-made lists by itself; if change times are touched again anyway, this list belongs in. The engine allows no change below 30 seconds, so meetings at 0 minutes need a small change there too. For a new country, use `verdict.py` of the older trial, not this one.

**Limits.** A meeting in the timetable does not promise that the bus waits. The stops were chosen and the gain was counted on the same days. Changes on foot between two stops are not counted. At the chosen stops bus to train also became 1.25 minutes shorter; without the 119 that have a train within 400 m the gain is nearly the same (Lingen 0.8, Bergkamen 0.5). Trial: `trials/planned-meetings/`.

## Can anybody find the map? (web search; 24 December)

**The other way round.** So far this field helped the search inside the map. Here: what does a search engine make of the map itself? Read in Google's documentation, by an agent that reported back: [titles](https://developers.google.com/search/docs/appearance/title-link), [pages built by JavaScript](https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics), [sitemaps](https://developers.google.com/search/docs/crawling-indexing/sitemaps/overview), [same content at several addresses](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls), [guide for beginners](https://developers.google.com/search/docs/fundamentals/seo-starter-guide).

| What they advise | Our page |
|---|---|
| A title that describes the page, not a vague one | **"Travel Times"** fits any page about journeys. The first title, "Germany Travel Times", said more |
| Words on the page itself; pages made by JavaScript are run before they are read | Good. After 12 seconds the page shows "travel times by public transport"; on a laptop also train, bus, Germany, door to door (`trials/found-by-search/seen.mjs`) |
| Each page names its own main address (canonical) | Missing. The side pages (legal notice, privacy, previous version, trial) are kept out of the index already |
| Different content needs different addresses; the part after # does not count | The ready-made lists stand after #, so they cannot be found one by one. That part never reaches a server, which protects visitors: **leave it** |
| A sitemap is not needed for small sites | Nothing to do |
| New pages are found through links from other pages | Nothing in the page can replace that: somebody has to link to it |

**Suggestion for the owner** (the name is the owner's decision and stays on the page; only the line in the browser tab and in search results changes), two lines in `web/index.html`:

- `<title>Travel Times: door to door by public transport, on a map</title>`
- `<link rel="canonical" href="https://chris-eckinger.github.io/germany-travel-times/">`

With a list loaded the tab puts the list's name first, as today. The link preview can keep the short name.

**Limits.** Whether the page is listed at all, and for which words, was not checked; that needs the site owner's access to the search engines' tools. No gain is promised: the title helps to be understood, links decide whether one is found.

## Twenty switches, a handful of testers (web search and plant breeding; 24 December)

**Principle.** Search engines rarely compare two versions with two groups of visitors, because people differ too much. They let the same person meet both versions at once. "Harnessing the Power of Interleaving and Counterfactual Evaluation for Airbnb Search Ranking" ([2508.00751](https://arxiv.org/abs/2508.00751), main parts read): about 50 times fewer visitors were needed, and the direction agreed with the ordinary test in 82% of 29 comparisons. Plant breeders add a second trick (general knowledge, no source read): do not try one change per field, but give every field a random half of all changes. Each field then says something about every change.

**Here.** The trial page has 20 switches waiting for a decision, all of which can be on together. So: every test person opens the page twice, first with a random half of the switches on, then with exactly the others.

**Simulated**, no real test. Four of the switches matter: three make a task 20% quicker, one 20% slower. Everybody does six short tasks. Share of the four found with 95% certainty:

| Test persons | One group per switch | Everybody tries one switch, with and without | **Everybody has half of all, then the other half** |
|---|---|---|---|
| 30, 20 switches | 8% | 15% | **53%** |
| 50, 20 switches | 9% | 21% | **96%** |
| 100, 20 switches | 12% | 39% | 100% |
| 30, 12 switches | 8% | 22% | **82%** |

In every way about one harmless switch in twenty is wrongly named, as 95% certainty means.

**With fewer than 30 people** no way measures seconds well. Then ask "which is clearer, before or after?", one switch at a time, and look for clear majorities: of 10 people at least 9 must agree, of 15 at least 12, of 20 at least 15. If 8 in 10 of all people really prefer one version, 10 votes show it in 38% of the cases, 15 in 65%, 20 in 80%.

**Ready to use:** `trials/few-testers/links.mjs` prints two links per person. Nothing on the page has to change. Tried in Chromium with one pair of links each on the trial page of 24 December (20 switches) and an earlier one (12): the page had exactly the switches of the link on, and the second link turned on exactly the others (`check_links.mjs`).

**Suggestion for the owner:** for a round among friends, send each person the two links with three small tasks, and ask what was easier.

**Limits.** The spread between people (about 40%) and between tasks (35%) is assumed. Switches that disturb each other are not in the simulation. A switch counts only if the task touches it; several of the 20 are about understanding, not speed, and need the question instead of the clock. The page measures nothing and should not: people tell their times themselves.

## Pasting a link or coordinates into the search (web search; 24 December)

**Principle.** A search engine first asks what kind of question it has before it: a name, a number, an address of a page (general knowledge; a search for studies of what people type into maps gave 24 titles, none of them on this). Our search field takes everything for a name.

**Who needs it.** Whoever looks for a flat or a meeting place often has a link from another map or a pair of coordinates, not an address.

**Today** (trial page of the interface session, Chromium, the address search replaced by a stand-in): coordinates and whole links go to the outside address search as they are. That also hands over whatever else the link contains. What the real address search makes of them was not tried.

**Trial.** `pasted.js`, 3 kB, reads them in the browser:

| Pasted | Before | With the patch |
|---|---|---|
| `48.1372, 11.5755`, also with commas, N/E, degrees and minutes | sent outside | the spot, nothing sent |
| Link from Google Maps, Apple Maps, Bing or OpenStreetMap that holds a spot | the whole link sent outside | the spot, with its name if the link has one; nothing sent |
| Link that holds only words ("Rathaus Leipzig") | the whole link sent outside | "This link holds a name but no spot. Search for: Rathaus Leipzig". Nothing sent |
| Short link (`maps.app.goo.gl/…`), route, any other page | the whole link sent outside | "This link does not say where it leads. Copy the address instead, or the coordinates." Nothing sent |
| A spot outside the map (New York) | sent outside | "Nothing found in the countries on this map." |

**Checked:** 43 of 43 examples right, and none of the 33 with links or coordinates causes a request; the search of before fails the same check (`checks/pasted_links.mjs`, in the patch; addresses made by hand after the forms I know, no link copied from the real maps); none of the 353,106 stop names of the German timetable is taken for a spot; six of the cases in the browser (`browser.mjs`), with no script error.

**Accepted** as a repair for everybody, for the step of the second builder. The patch `trials/pasted-places/pasted_places.patch` fits `web/` of the interface session (56b66084), alone or with `trials/town-names/town_names.patch` in either order; with both, `pasted_links`, `search_order` and `station_order` pass (the station files were those of the packing before).

**Limits.** Short links are what phones share most, probably, and they cannot be read without asking the other company. The other maps can change the form of their links at any time; then the sentence appears instead of a wrong place. Not tried: Safari, Firefox, a phone.

## Slow on foot and slow at changing: does it add up? (genetics; 24 December)

**Principle.** Two genes can do more, or less, together than the sum of what each does alone: epistasis. The test is simple: neither, one, the other, both. According to PubMed, the reviews are "Detecting epistasis in human complex traits" ([10.1038/nrg3747](https://doi.org/10.1038/nrg3747)) and "Epistasis and quantitative traits: using model organisms to study gene-gene interactions" ([10.1038/nrg3627](https://doi.org/10.1038/nrg3627)); abstracts only.

**Here.** The map assumes 4.8 km/h on foot and fixed times for changing. Other sessions have changed one of the two at a time. But whoever walks slowly also changes slowly, and a missed connection could make the two worse together. According to PubMed, a meta-analysis of 23,111 people found mean walking speeds from 5.2 km/h (men of 40 to 49) down to 3.4 km/h (women of 80 to 99) ([10.1016/j.physio.2010.12.004](https://doi.org/10.1016/j.physio.2010.12.004), abstract).

**Trial.** Germany, page engine, 48 places drawn by residents, all inhabited tiles from 1 to 40 km around, Mon-Thu, 6 to 22 h, one way to the place. Slow = 3.6 km/h and a third more time for changing, rounded to 15 s (`trials/slow-walker/slow.mjs`, results in `places.tsv`). Mean over residents for each place; the table shows the middle place and the range.

| | More minutes per trip | Range over the places |
|---|---|---|
| Only slow on foot | 8.3 | 3.7 to 30 |
| Only slow at changing | 2.7 | 1.1 to 8.7 |
| Both | 12.8 (12% of the trip) | 6.6 to 32 |
| Both, beyond the sum of the two | 0.3 | -1.3 to 1.7 |

- **It adds up.** The two together cost what they cost alone. In the middle place, for 2% of the people the sum is wrong by 5 minutes or more; in the worst place for 13%.
- **The good homes stay good.** Of the quickest tenth of the homes, 94% are also in the quickest tenth of the slow walker (87 to 100%).

**What follows.** Nothing to build. Walking speed and change times can be checked one at a time; no trial needs all combinations. And the map's order holds for slower people, only its minutes do not. A sentence for the help, if wanted: "If you walk slowly, count about an eighth on top; the good places stay the same."

**Limits.** One place at a time, up to 40 km. Stops that are too far to be in the walking lists are missing for all alike. Lifts, stairs and wheelchairs are another question. The third for changing is my assumption.

## After an update: how much of a timetable is new? (genetics, web search; 24 December)

**Principle.** Two people share nearly all of their genome, so archives store one reference and only the differences. Search engines and browsers do the same with a "shared dictionary": the old file helps to unpack the new one (general knowledge, nothing read for this).

**Here.** Files are named after their content. One changed trip gives a file a new name, and a returning visitor loads all of it again. For the tiles the networks session has solved that ("After an update, load only what changed"); it left the timetables open.

**Trial.** The live state against the newest state of the interface session, Monday to Thursday, ten countries (`trials/after-an-update/same_trips.py`). A trip is the same if all its stops lie at the same positions and all times are equal. Sizes: trips packed with xz, not with the page's own format.

| Country | Same trips | All trips | Only the new trips, with a mark for each one kept |
|---|---|---|---|
| Cyprus, Estonia, Latvia, Lithuania, Ireland, Finland, Norway, Sweden | 99.8 to 100% | 40 to 577 kB | 0 to 3 kB |
| France | 96.7% | 1,582 kB | 72 kB |
| Great Britain | 93.7% | 2,967 kB | 196 kB |

**This is not a new timetable.** Both states use the same dates; the differences are our own repairs. What a truly new timetable changes is still not measured.

**What follows.** Nothing to build now. To load only differences, the page would need the old file at hand, a second way of reading, and a difference file for every earlier version, for a few MB at each update. Two simple habits get part of it for free: publish small repairs of the timetable together instead of one by one, and keep the borders of the regions as they are when the timetable changes (the networks session saw that a new cut changes every timetable file).

**When to look again:** at the first update with new dates, one run of the script (two minutes) gives the figure.

**Limits.** Trips that were removed are not in the sizes. The page's region files hold more than trips and were not compared.

## Only the part that is needed (genetics: genome browsers; 24 December)

**Principle.** Genome files are far too large to send. Genome browsers cut them into small blocks, each packed by itself, put a small index beside them and fetch only the blocks in view; a plain web server is enough. Read in full, through PubMed: "BigWig and BigBed: enabling browsing of large distributed datasets" ([10.1093/bioinformatics/btq351](https://doi.org/10.1093/bioinformatics/btq351)); "JBrowse 2: a modular genome browser with views of synteny and structural variation" ([10.1186/s13059-023-02914-z](https://doi.org/10.1186/s13059-023-02914-z)).

**Here.** The file that says where the tiles lie (`shapes.bin`, 1.9 MB) is built just like that, one packed block per region, but the page always loads it whole. A view of one city needs 57 of its 558 regions, a fifth of the bytes. No tile can be drawn before it is there.

**Trial** (`trials/outlines-in-pieces/`), a visitor who comes back with one place (München), seconds after opening, three runs each, simulated line:

| | First tiles | First colours | Finished | This file |
|---|---|---|---|---|
| Phone size, 8 Mbit/s | 3.7 to 3.8 → **2.3 to 2.5** | 9.9 to 10.2 → **9.0 to 9.3** | 21.0 to 21.5 → 20.1 to 20.5 | 1.9 → 0.8 MB |
| Laptop size, 8 Mbit/s | 3.2 to 3.6 → **1.9 to 2.0** | 9.8 to 10.0 → **9.1 to 9.2** | 21.4 to 21.8 → 20.8 | 1.9 → 0.8 MB |
| Phone size, 25 Mbit/s | 3.5 to 3.7 → **1.6 to 1.9** | 8.1 to 8.6 → **6.7 to 7.3** | 11.4 to 12.0 → 11.2 to 11.9 | 1.9 → 1.2 to 1.3 MB |
| Laptop size, 25 Mbit/s | 3.8 to 3.9 → 1.4 to 3.6 | 8.0 to 8.3 → 7.9 to 8.1 | the same | 1.9 → 1.6 to 1.7 MB |

**Two ways that failed:**
- *Parts of the one file, as the genome browsers do it.* The site's server does answer them (status 206). But every worker asks for itself, up to 38 small requests came one after the other, and the first tiles came after 8 to 9 instead of 3.5 seconds. So the file is cut beforehand, into 24 files by large area.
- *Pieces also for the whole map.* Without a place all 24 are needed, and each one that arrives paints the map again. The first tiles came sooner, but on phone size the whole map stood after 6.4 instead of 5.2 seconds. So with the whole map in view the page takes the one file as before.

**Checked.** `region_page_check.js`, short form, laptop and phone size, Chromium: 21 checks passed, all travel times as in the full search.

**What follows.** Worth taking: about 1.5 seconds sooner to the first tiles for everyone who comes back with a place, for one short step more when the tiles are made. The patch fits the newest state.

**Limits.** Simulated line, one town here (Göttingen gave the same with an earlier form). Safari, Firefox and real phones not tried, nor `pack_all.sh` as a whole: the pieces were cut from the packed page. Zooming out later loads the other pieces one by one. New visitors gain nothing: links carry only a ready-made list, never a place of one's own, and the page opens them with the whole map (read in `web/main.js`, not measured).

**Looked at and left:** places of the same name (in the literature the other places in a text tell which one is meant; abstracts only). The address search already favours what lies near the middle of the map, and `namesakes.patch` of the perception session does the rest.

## The answer already in the list of results (web search: good abandonment; 24 December)

**Principle.** A search that ends without a click is often a success: the result list itself held the answer. Read as abstract only: "Good abandonment in mobile and PC internet search" ([10.1145/1571941.1571951](https://doi.org/10.1145/1571941.1571951)).

**Here.** Whoever has a place on the map and types a town mostly wants to know how long it takes to get there. Today they choose the result, the map moves, and the card tells the time. The list could tell it at once, in the colour of the map. It also helps to tell several places of the same name apart.

**First trial: every time asked for.** It worked, but the price was data: 0.2 to 3.7 MB more per search, and each entry got a third line.

**Second trial, gentler** (switch `times=results`, off by default; `trials/times-in-results/`, picture `phone.jpg`). A time the map already has stands there with the name. The others are asked for 0.8 seconds after the last change of the list, for the first three results only. With data saving on, on a mobile network, and on a phone whose browser does not name the network, nothing is asked for. Seconds after the last letter, one place (Göttingen), one run each, the address search replaced by fixed answers after half a second:

| | Names, as now → with the switch | Times of the first three (laptop / phone size) |
|---|---|---|
| Fast local server | 0.9 to 1.1 → 0.9 to 1.1 | 1.0 to 2.8 / 2.4 to 3.6 |
| 4 Mbit/s, Kassel | 0.9 → 0.9 | 0.9 / 5.9 |
| 4 Mbit/s, Neustadt | 2.8 → 2.8 (laptop), 2.1 → 2.2 (phone) | 11.1 / 8.3 |
| 4 Mbit/s, Paris | 0.9 → 0.9 to 1.0 | 7.7 / 8.0 |
| 4 Mbit/s, Hamburg | 0.9 → 0.9 to 1.0 | 5.7 / 4.1 |

- **Data for the times** (laptop size, fast server): Neustadt 0.8 MB instead of 2.5 before, Hamburg 0.8, Paris 1.8 (one large region, so three results cost as much as seven). With data saving on, or on a mobile network: none.
- **Nothing moves:** looked at every 30 ms, no entry changed its place, size or order once the list was complete. The column for the time is kept free from the start, so on a phone some long second lines wrap.
- **The same number as the card** in every case compared, with one place and with three (average, longest trip, short and fair, fairness).

**What follows.** Handed on as a trial; whether it goes live is the owner's decision.

**Limits.** Simulated lines. On the slow line the background loading of the map went on as well. On iPhones only known times appear, because Safari does not name the network. Long lists, the real address search, Safari, Firefox and real phones not tried.

**Looked at and left:** the copying model for haplotypes (a new genome as a patchwork of known ones), which would mean building a new place's map from its neighbours' maps. According to PubMed: "A spatial haplotype copying model with applications to genotype imputation" ([10.1089/cmb.2014.0151](https://doi.org/10.1089/cmb.2014.0151), abstract). The astronomy and medical imaging sessions have measured such estimates already. Whether a neighbour's result could shorten an exact search was not tested.

## How wrong is a map with a gap? (genetics: ascertainment bias; 24 December)

**Principle.** A cheap DNA test looks only at places that were found beforehand, mostly in Europeans. Compare peoples with it, and those who were looked at less closely come out wrong. To see how wrong, one takes people whose DNA was read completely, keeps only what the cheap test would have seen, and compares. According to PubMed: "SNP ascertainment bias in population genetic analyses: why it is important, and how to correct it" ([10.1002/bies.201300014](https://doi.org/10.1002/bies.201300014), text read, figures not seen); "Ascertainment biases in SNP chips affect measures of population divergence" ([10.1093/molbev/msq148](https://doi.org/10.1093/molbev/msq148), abstract).

**Here.** In some towns the town buses are missing in the data. The card then says "trips there can be quicker in reality", but not by how much. So: take towns that have their buses, hide them, compare.

**Trial** (`trials/hidden-town-buses/`): 20 German towns of about 50,000 to 130,000 people, weekday, mean of 6 to 22 o'clock, homes within 5 km of the main station, weighted by residents. Hidden: every bus (and other vehicle that is no train) whose stops all lie within 7 km of the station. Regional buses stay. Minutes the map would be too long:

| Trip to | On average | Half of the people below | 9 of 10 below |
|---|---|---|---|
| the town's own station | 5.8 | 4.4 | 13.6 |
| Frankfurt | 4.3 | 1.8 | 12.7 |
| Berlin | 4.3 | 2.0 | 11.9 |

**It depends on how far one lives from the station** (average, to the own station / to Frankfurt):

| Distance, straight | Town buses missing | Regional buses missing too |
|---|---|---|
| below 1 km | 0.2 / 0.3 | 0.2 / 1.5 |
| 1 to 2 km | 2.6 / 1.4 | 3.5 / 3.2 |
| 2 to 3 km | 7.2 / 4.5 | 11 / 8.5 |
| 3 to 4 km | 10 / 8 | 19 / 19 |
| 4 to 5 km | 11 / 10 | 26 / 31 |

The averages of the single towns lie between 3 and 9 minutes (own station) and between 2 and 7 (Frankfurt).

**What follows.**
- Around the station of such a town the map is right; no warning is needed there.
- Farther out the sentence can say how much: for example "The town buses of Delmenhorst are missing on this map. Real trips from here are often 5 to 10 minutes quicker." It would fit the trial `gaps=near` of the astronomy session, which knows the towns and could tell the distance.
- Where regional buses are missing as well, the times on the edge of a town are half an hour out. There "can be quicker" says too little.

**Limits.** An estimate from German towns; other countries may run more or fewer buses. Only trips at 6 to 22 o'clock, only two far cities. Whoever is left without a bus is taken to walk. The towns were picked by hand, and the station is not the middle of every town. No correction of the map's numbers is meant: the single home can differ a lot from the average.

## Is all of tomorrow needed? (web search: personal PageRank; 24 December) – small gain, not recommended

**Principle.** How near is every page to one given page? The methods for that differ in one thing: go through the whole web again and again, or work only where something still moves. The best do both, and leave out what can no longer change the answer. Read: "Efficient Algorithms for Personalized PageRank Computation: A Survey" ([2403.05198](https://arxiv.org/abs/2403.05198), a machine-made summary only); "Unifying the Global and Local Approaches: An Efficient Power Iteration with Forward Push" ([2101.03652](https://arxiv.org/abs/2101.03652), abstract and a few lines on the change from one to the other).

**Here.** Our search goes through every departure of today and of all of tomorrow. Tomorrow counts only for those who left today and are still on the way. So: read tomorrow only up to some hour.

**Trial** (`trials/tomorrow/`): Germany alone, weekday, 8 places drawn by residents, mean of 6 to 22 o'clock at 6,000 homes and 6,000 tiles drawn by area. Two runs side by side on one computer, so the times are rough:

| Tomorrow read up to | Search "to" | Search "from" | Homes off by a minute or more (to / from) | Homes with another colour (to / from) |
|---|---|---|---|---|
| 24:00 (today) | 100% | 100% | none | none |
| 20:00 | 90% | 93% | none | none |
| 18:00 | 86% | 95% | 0.004% / none | none |
| 16:00 | 77% | 94% | 0.06 / 0.015% | 0.004 / 0.002% |
| 14:00 | 68% | 86% | 0.9 / 0.04% | 0.05 / 0.002% |

**Why not.**
- The page shows all of Europe. A trip of 20 hours that starts in the evening ends tomorrow evening; there the cut would give wrong times. That was not measured, but it follows from the method. In Germany almost no trip is that long.
- Even within Germany it is not exact: at single stations (not tiles) with one departure in the afternoon, the time was up to 3 hours off with a cut at 20:00.
- The gain is a tenth of the search, and the search is only a part of what the page does.

**Where it could be used:** calculations for Germany alone that run for long, such as rankings over many places, if an error at a few remote stations does no harm.

## Searching again for what was found before (web search: re-finding; 24 December) – suggestion, trial built

**Principle.** People often use a search engine to get back to something they know. "Information Re-Retrieval: Repeat Queries in Yahoo's Logs" (2007, [text](https://people.csail.mit.edu/teevan/work/publications/papers/sigir07.pdf); read: beginning, classes of queries, parts on changed ranks): one year, 114 people, 13,060 searches. In about 40% a result was clicked that the same person had clicked in another search too; a third repeated an earlier search word for word. When the result had moved in the list, it was clicked again less often (53 instead of 88% of the clicks were repeats) and it took longer.

**Here.** Comparing places means coming back: look at one town, look at another, back to the first. A place looked at but not added is gone from our page, and has to be typed and asked for again. So: the empty search field offers the last places chosen from it.

**Trial** (`trials/searched-before/`, switch `again=on`, off by default): works in Chromium at laptop and phone size, asks the address search nothing, "Forget" deletes the list. Together with the times beside results (`times=results`) it becomes a small comparison: the places looked at, each with its travel time.

**Limits.** The figures are from 2005, from general web search and few people; how often visitors of a travel-time map search again is not known.

## One train in two halves (genetics: split reads; 24 December) – error found, repair ready

**Principle.** Machines read DNA in short pieces. If a piece fits the known genome only in two halves, that shows where something was cut out or joined. According to PubMed: "Pindel: a pattern growth approach to detect break points of large deletions and medium sized insertions from paired-end short reads" ([DOI](https://doi.org/10.1093/bioinformatics/btp394)) and "Next-generation sequencing as a tool for breakpoint analysis in rearrangements of the globin gene clusters" ([DOI](https://doi.org/10.1111/ijlh.12680)); of both only the abstract read.

**Here.** Which trips end at a stop where a trip of the same line starts within minutes and goes on, instead of back? Then the timetable has probably cut one ride in two. We already mend that where nobody may get on or off (`cut_trips.py`), but not at ordinary stations. There our map asks for a change (train to train 5 minutes), misses the second half and waits for the next train.

**Found (Germany, weekday).** All S5 trains between Stade or Buxtehude and Hamburg are cut at Neugraben, with 2 minutes in between; it is so in the source. In reality the line runs through. Joined, mean of 6 to 22 o'clock:

| Way | Residents of the area with 1 minute or more too much | 3 or more | 5 or more | Most |
|---|---|---|---|---|
| to Hamburg main station (S5) | 239,000 | 140,000 | 40,000 | 9 min |
| from Hamburg main station (S5) | 208,000 | 96,000 | 20,000 | 6 min |
| from Leipzig main station to the Zwickau area (S5, cut at Gößnitz) | 362,000 | 338,000 | 281,000 | 20 min |
| to Leipzig main station from there | 61,000 | 6,000 | 100 | 5 min |

The areas are rectangles, for Hamburg 53.25–53.75° N, 9.0–9.95° E, for Zwickau 50.55–51.0° N, 12.1–12.75° E. Nobody got slower.

**Looked up, does the train really go on?**

| Line and station | Answer |
|---|---|
| S5 at Hamburg-Neugraben | yes, the line runs Stade–Elbgaustraße ([station article](https://de.wikipedia.org/wiki/Bahnhof_Hamburg-Neugraben)) |
| S5 at Gößnitz | yes, for now: every two hours a direct S5 Leipzig–Zwickau by way of Glauchau, while Werdau is closed, planned until 20 February 2027 ([operator](https://www.laenderbahn.com/sbahnmitteldeutschland/reiseinformationen/werdau/)). Our timetable has just these trains |
| S5X at Gößnitz | **no**, it ends there for now (same page), although two trips fit by their times |
| RB2 at Zwickau | yes, one column in the operator's timetable from 13 December 2026, minute for minute as in ours |
| S31, S32 at Ubstadt | yes, as a rule: coupled between Karlsruhe and Ubstadt, says the transport association's plan of 2026 |
| RE22 at Regensburg | yes, Nuremberg–Munich airport without a change ([railway](https://microsites.bahn.de/regional-de/regionen/bayern/ueber-uns/wir-und-unsere-partner/flughafenverkehr-regio-bayern)) |

**Repair.** `trials/cut-lines/cut_trips.patch`: joins only places in a list with a source, and prints the others that fit. The S5X shows why the times alone are not enough. 256 trips on a weekday. Not run: a whole build, and other countries. The list has to be looked through with every new timetable, Gößnitz above all.

**Buses.** There are far more such places, and most joins gain nothing. A few would gain a lot if the bus really goes on: line 500 Sigmaringen–Überlingen at Pfullendorf (1 minute in between), 691 in Solingen, 8 in Würzburg. The timetable does not say whether it does, so they are left out of the repair; the operator's own timetable would have to be looked at line by line.

## Stops that look switched off (tried: nothing to repair)

**There.** Many genes seem to be switched off, but part of that is errors in the data; the study filters 2,951 suspected cases strictly and estimates about 100 real ones per person. According to PubMed: "A systematic survey of loss-of-function variants in human protein-coding genes" ([DOI](https://doi.org/10.1126/science.1215040), only the abstract read).

**Here.** A stop where a train or bus calls but nobody may ever get on or off is a switched-off stop. If that is a mistake in the source, a place is missing on our map.

**Found (Germany, weekday, calls between first and last stop).** The most frequent ones are all real:
- about 220 points of the Harz narrow-gauge railway, mostly signal points between stations ("P1", "P2"); the main stations looked at are open
- places at city limits in Berlin where only the fare zone changes, turning loops, border points of the railways, and goods stations
- the Skyline train in Frankfurt airport has no stop left in the middle, only its ends

No station worth repairing among the 25 most frequent, nor among the 40 lines looked at. Not looked at: the rarer ones, and whether single trips are closed by mistake where all others are open.

## Times slipped by one stop, stops in swapped order (tried: next to nothing)

**There.** One missing letter in a gene moves everything after it by one place, a "frameshift". A program can notice it, because the text behind no longer looks like a gene. According to PubMed: "Frameshift detection in prokaryotic genomic sequences" ([DOI](https://doi.org/10.1504/IJBRA.2009.027519), only the abstract read). A piece built in the wrong way round is an "inversion" (textbook knowledge).

**Here (Germany, weekday, 828,175 trips).**
- **Slipped times:** do the minutes between stops fit the distances much better when moved by one stop? 822 trips (0.1%) are suspected. In the 25 most noticeable groups the misfit is mostly a minute or two per stop, as whole minutes and winding roads give anyway. One looks like a real slip: line 113 Bad Herrenalb–Moosbronn, two trips, 10 minutes on the short ride and 4 on the long one after it. Not looked up.
- **Swapped stops:** is the way much shorter with two neighbouring stops exchanged? 105 places, 3,499 trips. Most frequent are taxi buses on call that list their area by the alphabet, all in one minute. The timetable build already takes such trips out when the stops lie more than 3 km apart. Only at 9 places, 106 trips, do other trips run in the sensible order.

Not worth a repair or a check of its own.

## As slow as the slowest (web search: tail latency; tried, small gain)

**There.** A search engine cuts its index into parts and is only as fast as the slowest part. So the cost of a question is estimated beforehand, and what will take long is treated differently. Processors with fast and slow cores, as phones have them, make it harder. Read, abstracts only:
- "Delayed-Dynamic-Selective (DDS) Prediction for Reducing Extreme Tail Latency in Web Search", https://doi.org/10.1145/2684822.2685289
- "Prediction and Predictability for Search Query Acceleration", https://doi.org/10.1145/2943784 (with fast and slow cores)
- "Optimal Aggregation Policy for Reducing Tail Latency of Web Search", https://doi.org/10.1145/2766462.2767708
- "Characterization and analysis of a web search benchmark", https://doi.org/10.1109/ispass.2015.7095818 (many small parts help weak processors)

**Here.** The page gives each region to one worker and shares them by number of tiles. Measured in Chromium, adding one place, six cities, two runs each (`trials/slowest-worker/`; no real phone, the computer was not slowed down):

| | Laptop, 3 workers | Phone view, 2 workers |
|---|---|---|
| Busiest worker compared with the mean, now | 1.32 times | 1.17 times |
| Same, if the cost of each region were known beforehand | 1.10 | 1.05 |
| Same, shared by tiles strictly in order | 1.20 | 1.11 |

The number of tiles explains the time only in part (correlation 0.86 and 0.62): the region of a big city takes longer than its tiles suggest.

**What it would bring.** On the laptop roughly 0.2 of 2.3 to 4.3 seconds, reckoned from the table, not tried in the page; on the phone view less than 0.1 of 2.4 to 4.8 seconds, because there the search takes most of the time. **Not recommended by itself.**

**Open.** On a real phone with unequal cores the slow one could hold up the picture: in a pure calculation with one core at 40% speed, sharing by tiles takes 1.6 to 1.8 times as long as the best sharing, "whoever is free takes the next region" 1.0 to 1.4 times. Whether a browser puts a worker on a slow core for long can only be measured on a phone.

## Showing what a choice will bring (web search: query previews; tried, no gain)

**There.** Shops and libraries write beside every filter how many results are left. Nobody clicks into emptiness. Sliders got small bar charts for the same reason. Read, abstracts only:
- "Faceted metadata for image search and browsing", https://doi.org/10.1145/642611.642681 (32 students; 90% preferred the version with filters and previews)
- "Facilitating data exploration with query previews", https://doi.org/10.1080/014492900750052651 (12 people; 1.6 to 2.1 times faster)
- "Query previews in networked information systems", https://doi.org/10.1109/adl.1996.502522
- "Data visualization sliders", https://doi.org/10.1145/192426.192472
- "Scented Widgets: Improving Navigation Cues with Embedded Visualizations", https://doi.org/10.1109/tvcg.2007.70589 (up to twice as many discoveries in unfamiliar data, with traces of other visitors; the lead goes with familiarity)

**Here.** Earlier test readers had not understood "Show tiles". So the slider got bars: how much land in view takes how long (`trials/skyline/`). A third version changed only the words, to "Show only what I reach … in any time (up to 10 h)".

**Seen.** Six fresh helpers (computer helpers, no people), two per version, looked at one phone picture with Kassel as the place:

| | As now | With bars | Other words |
|---|---|---|---|
| Expect that a shorter time hides the far tiles | 2 of 2 | 2 of 2, one unsure | 2 of 2, both somewhat unsure |
| Land within 1 hour (true: 1.3%) | 3 and 10% | 3 and 5–10% | 2–3 and 10–15% |
| Land within 2 hours (true: 14.6%) | 20 and 30% | 20 and 25–35% | 20 and 35–45% |

**Not recommended.** The slider was understood without any help, the bars brought no better estimate, and both helpers who saw them counted them among the confusing things. The other words read "like a broken sentence". Six helpers are few, but nothing points towards a gain.

**Found on the way.** All six stumbled over the same thing in the legend: the small numbers under the colours (15, 40, 50, 1.5, 3, 4, 5, 8, 12, 18) have no unit and change from minutes to hours. Two of them took the numbers for counts of something.

**Tried at once: a unit behind the last number of each group** ("40 50 min", "3 4 5 h"). No gain. Two further helpers saw it on the phone picture (in an unfinished setting, unit in italics and close to the number): one still called the numbers unclear, the other cramped, and unclear which border they mark. On a laptop there is no room: "40 50 min" ran together to "4050min". So the missing unit is probably not the whole trouble; that the numbers mark the borders between two shades is not seen either. No change suggested.

## Trams to the match (genetics: variants seen in one person only; a small real find)

**There.** A DNA sample can hold a little of somebody else's DNA. It then shows variants that are not its own. According to PubMed, contamination from about 1% on can be detected and estimated: "Detecting and estimating contamination of human DNA samples in sequencing and array-based genotype data", https://doi.org/10.1016/j.ajhg.2012.09.004 (abstract read). A variant that no other sample has deserves a second look; that part is general knowledge, no paper read for it.

**Here.** One Wednesday stands for all days from Monday to Thursday. Which of its trips run on that Wednesday only? A trip is the same if all stops and minutes are the same.

- **Our Wednesday is very ordinary.** Of 749,154 different trips without trains, 787 (0.1%) run on it alone and not on the four other working days from 11 to 18 January. 97.5% run on all five. 818 trips (0.1%) are missing on it alone, mostly shopping and citizens' buses that really pause on Wednesdays.
- **Saturday and Sunday:** 0.9 and 1.0% do not run on the same day a week before.
- **But among the few are whole lines for one event** (`trials/event-lines/`): 74 stadium trams in Freiburg on our Mon-Thu, and on our Saturday 278 buses to a match in Paderborn, a trade fair in Karlsruhe and a show in Hamburg. At the Karlsruhe fair 45 direct buses leave on the map's Saturday; on an ordinary one there would be 14 departures.

**What follows.** Leave the seven lines out. Patch and check are ready, tried on the whole step. The map changes only near these places, in Freiburg only in the evening. How many minutes was not calculated. Whenever new dates are chosen, run the check once and read its list, about 20 lines for Germany.

**Seen on the way, nothing done:** Berlin's tram M17 is in our weekends, but not in our Mon-Thu. The trams there run differently until about 1 March 2027 because of track works (search summary of the operator's page). At weekends the M17 is filled in from 19 and 20 December, together with the replacement bus of those two days. Our Sunday also gets a replacement bus 27 (229 trips) beside the tram 27, whose own works were over by 4 January.

## Train stations on the right side of the fence (genetics: reads that fit in several places; a real find)

**There.** A short piece of DNA that has been read often fits in several places of the genome. Many programs pick one at random. A better way lets the neighbourhood decide: the place where many unambiguous pieces already lie is the likelier one. In simulated data it was right in at least 75% of such cases for the ambiguous pieces; the simple ways never got above 50%. According to PubMed: "Improved Placement of Multi-mapping Small RNAs", https://doi.org/10.1534/g3.116.030452 (full text read), and the overview "Handling multi-mapped reads in RNA-seq", https://doi.org/10.1016/j.csbj.2020.06.014 (abstract read).

**Here.** Every station hangs on the one path nearest to its point. For a train station that is guesswork: the point lies on the tracks, and several paths are near, some behind a fence. The neighbourhood that should decide is the platforms.

- **How it was found:** by a side road. Looking for train and bus stops of the same name side by side: 45 of 3,839 such pairs have a long detour between them, 49 no way on foot at all (some of them abroad).
- **How bad:** 838,000 residents have a walk to their nearest train station that is over 2 minutes too long, 163,000 over 5 minutes. For 1.4 million it is over 2 minutes too short.
- **Remedy, ready and tried on Germany:** platforms count as paths, and each train station moves to the point that suits all its platforms. The average difference falls from 49 to 8 seconds. Numbers, limits and programs: `trials/station-points/`.
- **All live countries (24 December, asked for):** the same mistake everywhere. Of 69 million residents near a judged train station 8.9 million have a walk that is over 2 minutes off, 0.8 million over 5 minutes; after the remedy 0.23 million and 15,000. A third step had to be added: stairs that end on a platform without touching its outline are joined to it.
- **Berlin from start to end:** 3.2% of the tiles get another colour, seen from an average home; 68% from Südkreuz. Bus and tram stops have the mistake too, but rarely (1.2% over 2 minutes).

**Tried first, no gain:** stops that only some trips of a line skip (genetics: exons left out). 9,467 cases where the trip is not faster without the stop. The most frequent ones are mostly schools, a stadium and the like, so nothing is wrong there. One was a stop entered twice (Berlin, Zehlendorf Eiche), and that led to the find above.

## Walks start where the houses are (genetics: the read shows only the end of the piece; a real find)

**There.** When looking for the places where a protein sits on the DNA, one reads only the ends of the pieces, so the reads pile up beside the true place. A well-known program first measures by how much they are shifted and moves them there. According to PubMed: "Model-based Analysis of ChIP-Seq (MACS)", https://doi.org/10.1186/gb-2008-9-9-r137 (abstract read). Health geography knows the same from distances: walks from the middle of a district instead of from its blocks are badly wrong for 5 to 10% of the districts, mostly in suburbs. According to PubMed: "Comparing alternative approaches to measuring the geographical accessibility of urban health services", https://doi.org/10.1186/1476-072X-7-7 (full text read).

**Here.** We record where a tile is, but people set out from its houses. The walk of every tile starts at its middle. Judged by addresses, 8% of the residents in 24 areas of Germany have a walk to the nearest stop that is over 2 minutes off, in Luxembourg 17%. Starting at the building nearest to the average of all buildings halves that, and cuts the errors over 5 minutes by 60 to 80% (Germany 0.94 to 0.36%, Luxembourg 4.7 to 0.8%). In Berlin 7% of the tiles get another colour. Ready as a patch: `trials/tile-starts/`.

**Looked at before it, dropped without a trial:** learned indexes (the engine searches by halving only a few times per calculation, nothing to gain); sequence logos to show which lines a trip uses (the map shows no routes on purpose).
