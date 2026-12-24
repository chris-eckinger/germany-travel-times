# Ideas from earthquakes, weather and climate

23 December 2026. Five ideas and one combination with another session's idea, each tried on the published German data, the two best also with several countries. Two work well (1 and 1d), one a little, two failed. Programs: `ideas/earth-weather/`. `SPEC.md` ranks above this note.

**How the field thinks.** Never calculate everything at full effort. Calculate a few well-chosen cases, measure at a few points how wrong that is, and correct with the measurement. A quick estimate counts only if it beats simply showing the old picture.

## 1. A few places stand for many, checked at control tiles (works for long lists)

**Principle.** Weather services run their expensive regional model for a few representatives of a large group of forecasts, each weighted by how many it stands for. Earthquake researchers calculate with a changing part of their sources and keep a control group to see whether that is good enough.

**Sources**
- [Accelerated full-waveform inversion using dynamic mini-batches](https://doi.org/10.1093/gji/ggaa079) (2020), abstract only: sources chosen spread out, control group, about 20% of the computing for a comparable result in its examples.
- [Validation of COSMO-LEPS](https://npg.copernicus.org/articles/12/527/2005/) (2005), passages on the method only: representative members, weighted by the size of their group.
- Source and receiver can be swapped, used for corrections of travel times: search summaries only, no paper read.

**Here (a literal method, joined from three of the field's tricks).** One search in the *opposite* direction from a map tile gives the value of all 49 places at that tile. So:
1. Search from 16 control tiles spread over the map, in the opposite direction. These need no step from stations to tiles.
2. From these numbers alone, choose 12 or 16 of the 49 places and fit their weights (0.2 s in Python).
3. Calculate only those places, as a shorter list with uneven weights. Nothing else in the calculation changes.

Swapping the ends was checked on 27,648 hourly values: one differs, by 1 minute.

**Result, ESN list of 49, all 1,619,098 tiles, default parts of the day**

| View | Places | Same colour as exact | Two or more steps off | Mean error | 99% within | Largest |
|---|---|---|---|---|---|---|
| Mon-Thu, to | 12 | 96.7% | 0.000% | 3.4 min | 12 min | 27 min |
| Mon-Thu, to | 16 | 97.2% | 0.000% | 2.6 min | 11 min | 24 min |
| Saturday, from | 12 | 96.7% | 0.000% | 3.7 min | 15 min | 48 min |
| Saturday, from | 16 | 97.7% | 0.000% | 2.6 min | 11 min | 48 min |

In all four the best tile of the map was the right one, and 94 to 96% of the best 1,000 tiles were the same.
For scale: painting the whole map in its commonest colour gets 55% (Mon-Thu) and 49% (Saturday). These two used slightly different hours (6 to 24).

**Computing time**, native, all processes added up, one run each on a noisy machine, control searches included:

| View | All 49 | 12 places | 16 places |
|---|---|---|---|
| Mon-Thu, to | 103 s | 28 s | 34 s |
| Saturday, from | 55 s | 18 s | 22 s |

Two of the 49 places share a tile with another one, and the trial calculated them twice. The page would need 47 searches, so take 4% off the first column.

**Other draws** (every 81st tile, 8 random sets of control tiles each, hours 6 to 24, both views):

| List | 8 places, 8 control | 12 places, 16 control | 16 places, 16 control |
|---|---|---|---|
| ESN 49 | 94.3 to 94.7% (worst 91.3) | 96.9 to 97.5% (worst 96.0) | 98.0 to 98.1% (worst 97.6) |
| 47 random tiles | 96.1 to 96.9% (worst 95.3) | 98.0 to 98.1% (worst 97.4) | 98.4 to 98.6% (worst 98.0) |

D-Ticket only (Mon-Thu, from), 12 places and 16 control: 98.7% (ESN) and 98.8% (random), worst 98.4.

**The number needed hardly grows with the list.** 12 places and 8 control tiles: 97.8 to 98.1% for 25 and for 30 random tiles, 96.0 to 96.1% (worst 94.4) for the first 30 of the ESN list. So the gain begins at about 25 places and grows from there.

For comparison, the plain mean of the first 16 places in today's order: about 80% for both lists.

**Error known beforehand, roughly.** The control tiles say how large the mean error will be, but too kindly, because the places were chosen with them: the real one was 1.0 to 1.9 times as large in the draws with 16 control tiles, 1.3 to 2.2 times in the full runs. Multiply by 2.5 before showing it (with only 8 control tiles up to 3.7 times, so use 16). Taking the places by map position alone gives an honest figure (0.7 to 1.3 times with 16 control tiles) and about 1 to 3 points fewer equal colours.

**Where it ends**
- **Short lists: no.** With 8 to 14 places, 4 places and 4 control tiles gave 91 to 95%; calculating 8 places outright is as good or better in most.
- **"No connection"** cannot be estimated. A tile is brown when any one place is out of reach; 12 places miss that on 0.03 to 0.5% of the tiles, and with D-Ticket only on 1.5% (ESN) to 7.5% (random tiles). There this has to be found out separately before it can be used.
- **Times per place** (the card of a tile) do not exist for the places left out. One search from the tapped tile gives them all.
- **Gain with regions.** Eight places go into one search there, so 49 are 7 bundles, and 16 + 16 are still 4. The step to tiles falls from 49 to 16. Measured in 1c.
- **Not tested** here (other countries: 1c): Friday and Sunday, very uneven weights in this final form (weights of 1 to 5 were fine in an earlier one), the page, a phone.

**The comparison breaks down** where waves are smooth and our times jump. It still works because the mean over many places and hours smooths the jumps. For one place it would not.

## 1b. Together with the station sums (works)

The session on genetics and web search adds up the times of all places *per station* and does the step to the tiles only once. Its sum can be made from the 12 chosen places as well. ESN 49, Mon-Thu, to, 20,000 tiles in 10 stretches, same colour as exact:

| | From all 49 places | From 12 chosen places |
|---|---|---|
| Station sum, one step to the tiles | 93.7% | 93.2% |
| ... corrected with every 64th tile exact | 95.5% | 95.5% |
| ... corrected with every 16th tile exact | 96.8% | 96.9% |

"Exact" was the mean of all 49 in both columns, and these two rows count only the tiles that were not exact.

**The whole chain** (`chain.py`), where the corrected tiles too come only from the 12 places, all 20,000 tiles counted: 96.0% with every 16th tile worked out (mean error 4.0 min, 99% within 20, largest 79), 94.7% with every 64th. Working out every tile from the 12 places gives 97.5% on the same tiles (mean 2.5, largest 9). So the station sums save tile steps and cost 1.5 points and larger single errors. The time of the chain was not measured.

**How to spread a correction.** Weather models spread it along the flow, not by distance alone. Tried with every 16th tile exact, counting only the others: along the tile list 95.7%, from the 6 nearest tiles 96.7%, the same with tiles of the same best station counting 8 times 96.8%. So the step from the list to the map brings most of it.

## 1c. The same with regions, several countries (works: a list of 49 is coloured in 35 to 60% of the time)

Tried with the region files of the 14 countries (trial page of `claude/always-on-tiles`, `bfde2e3` timetables, weekday, all connections). Lists: 49 cities in Germany, the Netherlands, Belgium, Luxembourg, Czechia and Denmark, and every second one of them (25). Sweden and Norway are not joined with the others in these files and left out.

**The change that made it better:** control tiles *in the view* instead of over the whole map. Then 8 control tiles and 8 places are enough: two searches of eight places each, instead of seven for 49.

**Seconds until the times at all stations in view are there**, blank page, new worker each time, 4 cores, local server, direction "to". The step to the tiles is not in it: it comes on top once per place, so 8 times instead of 49 or 25 times. 2 and 4 engines: mean of two runs, which differed by 0.5 s at most. 1 engine: one run.

| List, view | 1 engine: exact / quick | 2 engines | 4 engines |
|---|---|---|---|
| 49, all countries | 36.7 / 12.7 | 19.0 / 7.2 | 11.9 / 4.8 |
| 49, Benelux | 21.2 / 8.6 | 11.0 / 5.2 | 7.3 / 3.8 |
| 49, 100 km around Berlin | 12.6 / 6.4 | 7.5 / 4.3 | 5.9 / 3.5 |
| 25, all countries | 19.8 / 11.8 | 10.5 / 6.8 | 6.5 / 4.7 |
| 25, 100 km around Berlin | 7.0 / 5.9 | 4.4 / 4.1 | 3.4 / 3.4 |

"From", 2 engines, one run: 49 all countries 13.9 / 6.8, 25 all countries 7.9 / 6.5, 49 Berlin 5.5 / 4.6. "Exact" already does only the regions in view. Choosing the places and weights took 0.02 s (Python).

So: **use it from about 30 places on**, at 25 only for a wide view with one or two engines, never for a small list. The control searches are extra work: 3.6 to 5.1 s with one engine, about 2 s with four, added to the exact calculation that follows.

**Same colour as exact**, mean of 8 draws of control tiles (worst draw), every 41st tile, two of the eight places forced (see below):

| View | 49 from | 49 to | 25 from | 25 to |
|---|---|---|---|---|
| all countries | 95.9 (94.9) | 95.5 (94.1) | 95.2 (93.6) | 95.6 (92.4) |
| Germany | 96.2 (93.9) | 96.0 (94.5) | 96.2 (94.3) | 96.1 (93.6) |
| Benelux | 98.3 (97.3) | 98.1 (96.8) | 97.9 (96.2) | 98.4 (97.2) |
| Denmark | 97.1 (95.8) | 99.3 (98.2) | 99.8 (99.7) | 99.8 (99.6) |
| Czechia | 98.8 (98.4) | 98.9 (98.3) | 98.7 (98.3) | 99.0 (97.7) |
| 100 km around Berlin | 98.8 (97.8) | 98.5 (96.4) | 99.4 (99.0) | 99.0 (98.1) |

16 + 16 in the view gives 98.5 to 99.9%, for two more searches of eight. 4 + 4 falls to 86% for wide views.

**Can the first searches alone colour the view? No.** 16 exact values, spread smoothly over the view, give 74 to 91% for most views. The colours need the shape of the network, which only a search from a place brings.

**"No connection."** With 8 places chosen for the mean alone, up to 54% of the tiles in view (Denmark, one draw) were coloured though one remote place cannot be reached from there. The control searches show which places are remote: those with hours without connection at the control tiles, then those with the longest times. With the two most remote among the eight:

- missed: 0.00 to 0.38% of the tiles on average, 0.82% in one case, 1.3% in the worst draw (without them 0 to 25% on average);
- the rest can be recognised: take the longest daypart of a tile among the eight places, add how much longer the other places took at the control tiles, and treat the tile as open above 1,320 minutes. With two remote places **added** to eight, this left at most 0.04% of the tiles unrecognised on average and marked up to 10% needlessly; above 1,200 minutes none was left, but up to 54% were marked. Not repeated for two *among* the eight. Such tiles should keep the "still calculating" look until the exact values are there;
- control tiles that reach no place at all are useless and have to be replaced: take them from tiles with several stations, in countries joined with the list.

**The error said beforehand** was up to 2.1 times too small with 8 + 8 in the view, and was not measured with the two forced places. Do not show it.

**In the page:** quick picture first; then the exact places in bundles, kept back until all are there, and swapped in once per region. The eight places already calculated are not calculated again.

**Checked:** the ends can be swapped across these countries too: 2,940 means of parts of the day between 10 tiles and the 49 cities, none more than 0.02 minutes apart.
**Not tested:** the picture on the page itself, a phone, other kinds of day, D-Ticket, uneven weights. The accuracy comes from the native engine on the same timetables, the seconds from the region search; that both give the same values was checked by the session that built it, not here. The native trial walks straight across water, which the page does not.

## 1d. The whole country from a few patterns, without any search (works as a first picture)

**Principle.** Two habits of the field together:
- **Climate:** thousands of weather maps are nearly all mixtures of a few basic patterns. Keep the patterns and, for each map, how much of each.
- **Tsunami warning:** nobody calculates when the earth shakes. The expensive runs were made years before, one per measuring point and *backwards*, which works because source and receiver can be swapped. In the emergency they are only added up.

**Sources**
- [Empirical orthogonal functions, a review](https://doi.org/10.1002/joc.1499) (2007), abstract only.
- [A digital twin for tsunami early warning](https://arxiv.org/abs/2504.16344) (2025), passages on the method: one backwards run per sensor and per forecast place, 621 in all, 538 hours beforehand; then under 0.2 s in the emergency. Their waves could *not* be reduced to a few patterns; our travel times can.
- [Sparse sensors](https://arxiv.org/abs/1701.07569) (2017), most of the text: with patterns learnt from the subject's own data, few and well-chosen measuring points are enough.
- [Large earthquake simulations with compressed tables](https://doi.org/10.1016/j.procs.2011.04.158) (Japan, 2011), abstract only, and [HierX](https://arxiv.org/abs/2609.08676) (2026), most of the text: near things exactly, far things in summary. HierX does it for reachability on the British road network.
- [Scenario bank for tsunami floods](https://doi.org/10.24732/nied.00002206) (Japan, 2019), abstract only: prepared results are looked up, not calculated.

**Not new here:** living navigation tried 8 to 32 "broad patterns" (its idea 7: 78 to 81%, no better than its table of 256 stations). New are three additions: distance is taken out first, both directions are fitted separately with errors counted relative to the length of the trip, and every tile has a fixed correction to its cell (what climate people call downscaling).

**Here.** Estimated minutes from place p to tile q = a curve over the distance + an average for the cell of q + 16 or 32 numbers of p's cell times 16 or 32 numbers of q's cell + the corrections of both tiles. Cells are about 5 km². All of it comes from 800 ordinary searches beforehand (400 landmarks, both directions; minutes on 4 cores). One file serves "to the places" and "from the places". For a list, the rows of its places are first averaged into one row of 32 numbers; only the curve over the distance has to be added place by place.

**Trial 1, all methods on the same 207 places and 20,000 tiles, both drawn by residents** (Mon-Thu, default parts of the day, numbers not rounded; 160 single places, 60 lists of 8, the ESN list)

| Estimate | One place: right colour | Worst place | Middle error | List of 8 | ESN 47 |
|---|---|---|---|---|---|
| table of 256 stations (living navigation, its published file) | 81% | 52% | 15 min | 90% | 87% |
| the same with my corrections per tile | 80% | 66% | 15 min | 87% | 84% |
| 32 patterns, my reading of its idea 7 | 80% | 23% | 16 min | 89% | 85% |
| 16 patterns, this note, without corrections per tile | 82% | 58% | 14 min | 89% | 78% |
| **16 patterns, this note** | **88%** | 80% | 9 min | **95%** | **95%** |
| **32 patterns, this note** | **91%** | 86% | 6 min | **97%** | **97%** |

At most one step off: 99% or more in every row. The table is smaller (0.2 MB) and its places are known only by their cell; that is part of the difference.

**Trial 2, as a real file:** everything rounded, one correction per tile for both directions

| Patterns, rounding | File, estimated | One place (worst) | List of 8 (worst) | ESN 47 |
|---|---|---|---|---|
| 16, 3 min | 1.2 MB | 85% (68) | 94% (86) | 95% |
| 16, 2 min | 1.4 MB | 86% (74) | 94% (91) | 95% |
| 32, 2 min | 1.7 MB | 88% (68) | 95% (88) | 96% |
| 32, 1 min | 2.2 MB | 90% (69) | 95% (93) | 96% |

0.7 MB of it are the corrections of all 1.6 million tiles. A place's own row is needed only for its cell, so that third or so could be fetched in pieces. It is one kind of day.

**The weak spot: near the place.** 32 patterns, one place, by true time:

| under 1 h | 1 to 2 h | 2 to 4 h | 4 to 6 h | over 6 h |
|---|---|---|---|---|
| 21% | 66% | 88% | 87% | 95% |

So on its own it must never colour the surroundings of a place; the cure is below (nesting). The table of stations is no better there (26% and 59%).

**Together with finished places** (cells, not rounded): replace the estimate by the exact values place by place. ESN list 97.4% with none finished, 97.8% with 8, 98.5% with 24. Shifting the rest by the average error of the finished ones makes it *worse* (96.5% with 8); leave that out.

**Trial 3, several countries.** The connected part of the 14 countries around Germany: 121,072 cells, 1.9 million tiles, 320 landmarks in both directions (640 searches, about 6 minutes on 4 cores). Judged on 20,000 tiles with at least 6 stations, evenly drawn; 100 such tiles as places and the 49 cities of 1c. Corrections rounded to 4 minutes, patterns not rounded.

| Patterns | One place (worst) | List of 8 (worst) | 49 cities | Under 1 h | 1 to 2 h | 2 to 4 h |
|---|---|---|---|---|---|---|
| 32 | 91% (84) | 97% (96) | 98% | 8% | 33% | 72% |
| 64 | 92% (85) | 98% (97) | 98% | 11% | 40% | 76% |

The commonest colour alone gets 49% here for one place. Trips are longer, so the wide colour steps help; near the place it is weaker than in Germany. Set against 1c, which needs 16 searches for the same 49 cities and gets 95 to 96%, this needs none.

**Small improvement from seismology:** multiply the base time by the correction instead of adding it. 32 patterns: 91.1 to 91.8% for one place, 96.6 to 97.1% for 8, under one hour 18 to 27%. Costs nothing for one place, more time for lists (see computing time); not in the tables above.

**The cure for the weak spot: nesting.** Weather services set a fine regional model into a coarse one for the whole world and take from the coarse one only what lies outside ([regional climate models](https://doi.org/10.1029/98jd02072), 1999, abstract only). Here: exact values around the place, patterns beyond. Germany, one place, 32 patterns with the multiplied correction, not rounded:

| Exact up to | Tiles inside | Whole map right (worst place) | Under 1 h | 1 to 2 h | 2 to 4 h |
|---|---|---|---|---|---|
| nowhere | 0% | 92% (86) | 27% | 69% | 88% |
| 30 km | 2% | 93% (87) | 100% | 86% | 89% |
| **50 km** | 4% | **93%** (87) | 100% | 95% | 91% |
| 100 km | 10% | 94% (88) | 100% | 100% | 95% |
| 150 km | 19% | 95% (91) | 100% | 100% | 98% |

With one rounded correction per tile about 0.7 points less, worst place 72 to 78%. The search in a place's own region would supply the exact part: 16 places took 2.5 s there against 25.7 s in all regions (measured by the faster-search session, one engine, native). In this trial the exact part was cut out of the full result; the own-region search and the two together in the page are **not tested**.

**Tried without gain: local patterns on top.** Reduced models of large systems often use a coarse set for everything and a small set per part ([2026](https://arxiv.org/abs/2612.18708), abstract only). Here: 32 patterns for the country, then 2 to 8 more per zone of places (12 or 30 zones) for the cells up to 150 km around. One place 91.3 becomes 91.3 to 91.6%, within 150 km 80.2 becomes 80.4 to 81.8%, 1 to 2 h 66 becomes 67 to 69%, lists the same, for the data of 11 to 74 more patterns. 64 patterns for the country: 91.4%, nearer than 2 h worse than 32. So with 400 landmarks more patterns of either kind hardly help, and nesting is the better cure.

**Another day.** Saturday, same places and tiles, only 200 landmarks instead of 400, not rounded:

| Saturday estimated from | One place (worst) | List of 8 (worst) | ESN 47 |
|---|---|---|---|
| its own patterns | 89% (80) | 96% (94) | 95% |
| tile side of Mon-Thu, own place side and averages | 87% (82) | 95% (93) | 95% |
| both sides of Mon-Thu, 1,024 numbers to convert them, own averages | 84% (45) | 94% (83) | 95% |
| the Mon-Thu file unchanged | 81% (18) | 87% (78) | 87% |
| for comparison: the *exact* Mon-Thu result shown for Saturday | 83% (18) | 88% (78) | 89% |

So the method carries over, and a second kind of day can reuse the tile side at a cost of about 2 points for one place and 1 for lists. The corrections per tile can probably be reused as well (tried only in the third row: 0 to 1 point lost).

**D-Ticket only**, Mon-Thu, otherwise as for Saturday (200 landmarks, not rounded):

| D-Ticket estimated from | One place (worst) | List of 8 (worst) | ESN 47 |
|---|---|---|---|
| its own patterns | 91% (82) | 98% (94) | 98% |
| tile side of all trains, own place side and averages | 85% (77) | 94% (90) | 95% |
| both sides of all trains, 1,024 numbers to convert them, own averages | 79% (65) | 92% (83) | 96% |

By true time, own patterns: under 1 h 9% right, 1 to 2 h 48%, 2 to 4 h 78%, 4 to 6 h 80%, 6 to 12 h 94%, longer 97%. The good total comes partly from the long times: 78% of the tiles are more than 6 h away and the colour steps there are wide. Sharing costs 3 to 6 points here, so D-Ticket deserves its own file. Tiles without a connection (0.2%) are left out of the count.

**Computing time** (one thread, native JavaScript, made-up numbers of the right size, middle of 25): all 1.6 million tiles of Germany in minutes and colour steps take 8 ms for one place, 8 ms for 8 and 20 ms for 49. With the multiplied correction 6, 32 and 178 ms, because the rows can no longer be averaged first. Painting, a browser and a phone are not in it.

**Parts of the day from the same file** (tried after the tide tables: few constants per harbour, one shared clock): one extra correction per tile and per place for each part gives 76% in the morning, 78% midday, 73% in the evening, 80% at night for one place; ESN list 83 to 93%. Even the *exact* day value with the same corrections gets no further, so other hours need their own patterns.

**What it would mean.** The whole map in its nearly final colours before the first search has finished, for any list, and while a pin is dragged. The exact values then replace it. For lists it would make the quick searches of 1c unnecessary as a first picture; 1c stays better where the numbers must be close.

**Where it breaks down**
- Near the place, unless the surroundings are calculated exactly first.
- It is an estimate: no minutes in the tile card, no ranking, no "best place" from it. Hurricane maps show how easily a picture of something uncertain is misread ([2004 season](https://doi.org/10.1175/bams-88-5-651), abstract only).
- "No connection" is not in it. Tiles without connection in a counted hour were left out of the comparison and need a small list of their own.
- Every kind of day needs its own place side at least; the parts of the day are fixed at the default. **Not tested:** Friday, Sunday, how to show "no connection", the browser, a phone.

**In the page** (switch "estimate", off by default; `estimate/` in this folder, a patch on 89b5fed). 14 countries, 32 patterns, Monday to Thursday. The estimate colours everything further than 100 km from the place; the area around the place stays without a colour until the search is there. For a list the exact sum of the finished places is joined with the estimate for the missing ones. Chromium on this machine, data from the same machine (no real network), laptop size 1440 x 900, phone size slowed four times. Seconds from the choice; one to three runs each:

| | Coloured (90%) without | with | First colours already final | Everything exact without | with |
|---|---|---|---|---|---|
| One place, laptop | 2.2-2.9 | 0.8 | 90% | 2.3-2.9 | 2.8 |
| One place, phone | 3.7 | 1.5 | 89% | 3.7-4.5 | 4.3 |
| List of 49, laptop | 3.0-3.2 | 1.5-2.3 | 95% | 58 | 58-60 |
| List of 49, phone | 5.1 | 5.8 | 95% | 103 | 96 |

- All first colours are within one step of the final ones. The gain for the list is less the time than what is seen: without the estimate the first picture is one single place, 35 to 63% right on the laptop, and 90% right only after about 27 s (phone 18 s, but it falls below again until about 80 s).
- For the list on the phone the first colours do **not** come sooner.
- The area around one place appears no sooner than today; searching its regions first did not help, because nothing is final before the shared table is done.
- **A correction per tile** (from 16 searches in each direction; 4 do as well) is needed: places are often main stations, and without it the list of 49 came out 11 minutes too slow everywhere (92% instead of 95%). Offline with it: one place 91%, lists of 8, 25, 49 random places 97.2, 98.2, 98.4%.
- Zoomed in (list, between Kassel and Goettingen, 320,000 tiles): 92 to 94% right in all sizes of tiles.
- Both columns contain a faster handing over of the station times to the tile workers, which alone saved about 1.5 s on the phone (5.3 to 3.8 s, same picture to the pixel). Another session has its own solution for that.
- Not tested: real networks, real phones, Friday to Sunday, D-Ticket, other browsers, joined with the few places of 1c.

## 2. The night later (works a little)

**Principle.** A forecast is run only as far as somebody needs it. The night has weight 0 at first, yet the search looks 24 hours into tomorrow to get it right.

Ten places, 19,989 tiles, hours 6 to 19 with their default weights; search time from one run each, so rough:

| Rides of tomorrow used | Another colour, to / from | Worst place | Search time, to / from |
|---|---|---|---|
| all | - | - | 0.89 / 0.68 s |
| until 12:00 | 0.26 / 0.22% | 2.0% | 0.76 / 0.55 s |
| until 8:00 | 4.7 / 5.7% | 25% | 0.52 / 0.51 s |
| until 6:00 | 21 / 25% | 45% | 0.46 / 0.45 s |

Noon is the sensible limit: 15 to 20% of the search saved, no value too fast. The night then has to be calculated when somebody asks for it. A small gain for one more special case.

## 3. Yesterday's forecast: show a finished view for another one (failed)

**Principle.** Meteorologists measure every forecast against the laziest one: tomorrow will be like today. Here: until Saturday is calculated, show Monday-Thursday.

Same colour as the exact picture, every 81st tile, 6 to 22 h, "from" on Mon-Thu standing for:

| | One place, middle (worst) of 96 | ESN 49 | 47 random tiles |
|---|---|---|---|
| Friday | 91% (89) | 92.5% | 94.6% |
| Mon-Thu, other direction | 85% (74) | 89.4% | 93.3% |
| Saturday | 84% (61) | 86.8% | 88.3% |

Eight control tiles did not repair it, except for one list on Saturday (92%). So below 95% almost everywhere, and wrong by a mean of 10 to 29 minutes. What remains is the measuring stick: a quick estimate of another view must beat these numbers.

## 4. Store only the difference to a similar result (failed)

**Principle.** Many runs that resemble each other are stored as one run plus small differences.

24 places, 20,000 tiles in 10 stretches, steps of 3 minutes, estimated bits per value with a simple predictor like the page's: 2.33 alone, 2.49 as the difference to the *best* of the 23 others. It helped 5 of 24 places, and 2% in all. Neighbouring hours and tiles already say more than another place does. The size itself cannot be compared with the page's own format, which predicts better and allows more loss.

## 5. Quicker or slower than usual for the distance? (works as a picture; a suggestion)

**From earthquake research.** How hard the ground shakes depends mostly on the distance. So each measurement is compared with what is usual at that distance, and what is left over is split into three parts: the quake, the ground under the
station, and the path between them. The parts that repeat can be used elsewhere: in a Californian data set the scatter fell from 0.97 to 0.44 ([Baltay and others 2017](https://doi.org/10.1785/0120160164), abstract only). Japanese work
splits the same way.

**Carried over.** Quake = the place chosen, ground = the tile, path = this one connection. Tried with 48 places (8 named ones, 40 drawn by residents) and 103,717 coarse tiles in and around Germany; weekday, from the places, mean of 6 to 22 h,
only pairs more than 15 km apart.

Usual door-to-door time at a distance: 10 km 54 min, 50 km 2:34 h, 100 km 4 h, 200 km 5:45 h, 400 km 8:26 h (middle value, tiles weighted by residents).

**Found**
- **How well a place is connected is almost a fixed property of the place.** The tile's own part from 24 places and from the 24 others: correlation 0.99. Five places are enough for 0.975.
- It explains most of the leftover: for seven of the eight named places the correlation with it is 0.75 to 0.93, for Flensburg 0.66.
- The spread around the usual time falls from 24% to 12% once place and tile are known.
- What is left shows the special connections: from Frankfurt the fast lines to Cologne and to the south-west, from Görlitz the line to Dresden and the closed corner towards Czechia and Bavaria.

![Four maps for Frankfurt](earth-weather/leftover/frankfurt.jpg)
![Four maps for Görlitz](earth-weather/leftover/goerlitz.jpg)

**What it could give a visitor (suggestions for the owner)**
1. In the card of a tile: "4:50 h. That is a quarter quicker than usual for 250 km." A number alone does not tell whether it is good.
2. A switch "compared with the distance": map 2. It shows pockets that are badly connected although they are near, which the ordinary map hides.
3. For "where to live" before any place is chosen: map 3, one number per tile, the same for every visitor, from few searches.

**Limits.** All 48 places lie in Germany, so tiles abroad look slower than they are for their own country (border effect); for all countries the places have to be drawn from all of them. Polish timetables are not in the data, which hurts Görlitz.
"Usual" means public transport in this data, not a car. Map 3 is not the ranking of SPEC.md: it leaves out how many people live near. Only one direction, one kind of day, coarse tiles. Nobody was asked whether the wording is understood.

## 6. One average, two kinds of trip (works; a suggestion)

**From weather forecasting.** A forecast is run many times with slightly different beginnings. If the runs fall into two groups, storm or no storm, the average of all shows a weather that nobody expects. So forecasters sort the runs into
scenarios and show those ([Lamberson and others 2023](https://doi.org/10.1175/waf-d-22-0154.1), [Zheng and others 2017](https://doi.org/10.1175/waf-d-16-0112.1), both abstract only).

**The question at first** was a range: "how sure is this time?" In forecasts a range helps people decide better ([Joslyn and LeClerc 2012](https://doi.org/10.1037/a0025185), abstract). Tried with 24 places, 103,717 coarse tiles in and around
Germany, four kinds of day, every hour of leaving from 6 to 21. **The range is a poor answer here:** 70% of it follows from the length of the trip alone, and for long trips it is hours wide, for a reason a range hides.

**The reason: two scenarios.** Whoever leaves too late waits somewhere for the night. Frankfurt to Görlitz, by hour of leaving: 6:54 to 7:41 h from 6 to 18 o'clock, then 9:34 to 10:24 h. The average is 7:38 h.

Weekdays, shares by residents:

| Average trip | Have both kinds of hours | Average of all hours above that of the hours without a night (middle, one in ten above) | Width of the range, all hours / without a night (middle) | No single hour is near the average |
|---|---|---|---|---|
| 1 to 2 h | 0% | 0 | 8 / 8 min | not calculated |
| 2 to 4 h | 20% | 0, 15 min | 22 / 20 min | 5% |
| 4 to 6 h | 93% | 20, 39 min | 105 / 31 min | 23% |
| 6 to 8 h | 100% | 40, 64 min | 203 / 33 min | 41% |
| over 8 h | 100% | 77, 135 min | 251 / 50 min | 36% |

"With a night" = arriving after 3 in the morning. "Near" = within 5%, at least 10 minutes.

- **Without the night the range is small,** about half an hour even for trips of 6 to 8 h.
- **It is a clean edge:** once an hour is too late, all later ones are, practically without exception. So one number says it.

![Until when to leave Frankfurt](earth-weather/two-scenarios/frankfurt-last-hour.jpg)

**What it could give a visitor (suggestions for the owner)**
1. In the card of a tile, for trips over about 4 h: "about 7 h if you leave before 19:00, later you arrive the next morning", instead of 7:38 h alone. The hourly values are already in the page once a place is calculated.
2. The map above: until when can I leave and still arrive tonight?
3. Hours that need a night could be left out of the average. **Not proposed:** the average with waiting included is fixed in SPEC.md, and visitors can already choose their hours.

**Limits.** The values are averages over each hour, so an hour in which only the last trains are missed counts by its average. Another limit than 3 o'clock moves the edge little: on average by about 0.3 h for 2 or 4 o'clock, 0.8 h for 5.
Tiles without a way in some hour are left out (1%). Timetable times only, no delays (the packing session has those). The wording was shown to nobody.

## 7. Fronts: where the time jumps between neighbours (a picture, no use proven)

**From weather maps.** A front is drawn where the temperature jumps over a short distance. **Here:** the difference between neighbouring coarse tiles (310,000 pairs, 48 places, weekday).
Two kinds: one side is always worse, or the better side changes with the starting place, like a wall between two valleys.

- **Walls are weak.** In 99% of the pairs the turning part is at most 11 minutes. They hardly form lines: 15% lie in chains of five or more.
- **"Always worse" forms closed rings:** 47% lie in chains of five or more, against 2% when as many pairs are drawn at random. Areas in the countryside, 74 to 156 minutes worse at the edge than their neighbours: around Kölleda, south of Ansbach, south of Krumbach, on Fehmarn.

![Fronts](earth-weather/fronts/fronts.jpg)

**Does a ring mean missing timetables? Not shown.** That was my guess, and the towns speak against it: from Frankfurt, Burg auf Fehmarn is reached at an even 7:38 to 7:54 h in every hour from 6 to 17, Dinkelsbühl at 4:21 to 5:07 h from 6 to 16.
The rings lie around such towns, where few buses run or none in the evening. Small local services could still be missing; that was not checked. Around Sömmerda the measure by residents (`medical-imaging.md`) names a gap as possible too.

**Verdict:** no visitor would miss it. Section 5, map 3 shows the same pockets more plainly.

## 8. The surroundings of a place, looked up instead of calculated (works, tried in the page in six countries)

**From tsunami and earthquake warning.** In the emergency nobody calculates. Japan's weather service had about 100,000 cases simulated beforehand, looks up the nearest one, warns after about three minutes and corrects the warning when
waves are measured ([its paper of 2006](https://www.jma.go.jp/jma/en/News/lists/tsunamisystem2006mar.pdf), search summary only; today's numbers may differ). Fixed corrections per measuring station make a first estimate from a single sensor
up to 10% better ([Böse and others 2012](https://doi.org/10.1785/0120110152), abstract only). Warning early and often a little wrong serves people better than warning late, for those who accept false alarms
([Minson and others 2019](https://doi.org/10.1038/s41598-019-39384-y), abstract only).

**Why here.** The patterns of 1d colour the wide map at once, but are wrong near the place (21% right under one hour), and that is what a visitor sees first after choosing a place. On a slow line this part waits for megabytes.

**The idea.** For one starting place per area of about 36 km² (H3 size 6) the minutes to the coarse tiles around are prepared, rounded to 5 minutes. A visitor's place takes the packet of its area **plus one stored number: how much
longer it typically takes from this very tile** than from the prepared one. The exact values then replace it.

**Trial.** 16 areas in Germany drawn by residents, in each a true start and prepared starts 0.8, 2.5 and 5 km away. Weekday, from the place, mean of 6 to 22 h. Judged by the page's colour steps on the coarse tiles, all the same weight.
The stored number comes from 16 control tiles (searches in the other direction, which reach all starting tiles at once); drawn ten times.

| Within 100 km | Right colour (worst) | At most one step off |
|---|---|---|
| Prepared start 0.8 km away, without the number | 82% (12) | 99% |
| **with the number** | **94%** (72) | 99.9% |
| 2.5 km away, without | 81% (65) | 99.9% |
| **with the number** | **92%** (77) | 99.9% |
| 5 km away, without | 64% (26) | 99% |
| with the number | 84% (28) | 99% |

- Within 50 km: 92, 88 and 77% with the number.
- 4 control tiles do nearly as well as 16, but the worst start is worse. All tiles together bring no more than 16.
- **Weakest under one hour:** 63% right from 0.8 km, 48% from 2.5 km (within 50 km, number from all tiles), nearly always one step off at most. The steps are 10 to 15 minutes there.
- For comparison, distance and the tile's own factor (section 5) alone: 49%.

**Size.** One packet 4.2 KB within 100 km, 1.1 KB within 50 km; that is one request. Written as the difference to a neighbour's packet it is about half (tried within 50 km). Germany, calculated: about 10,000 packets, 42 MB or 11 MB, for
one direction, one kind of day and one ticket. The page only ever loads one.

**What it could bring (calculated, not measured):** colours around the place after one short request, some tenths of a second on any line, instead of 2.7 s (8 Mbit/s, 1b) or about 7 s (4 Mbit/s, measured by the waiting session).
On a fast line the gain is small.

**Open**
- (The page, the price for all countries and the time for the searches: see the second trial below.)
- All 16 variants of day, direction and ticket would be about 670 MB for Germany alone, too much for the site (limit 1 GB). So only the usual one, or only 50 km, or only where many people live.
- It is an estimate: colours only, no minutes in the card.
- "No connection" does not occur in the trial areas.
- 16 areas are few; the worst cases can be worse.

### Second trial: in the page, six countries, the price for all

One area of about 1,800 km² (H3 size 4) each around Frankfurt, Prague, Leeds, Toulouse, Göteborg and Tartu, on the launch state 527a2ae. 14 starting places per area drawn by residents, none of them a prepared one, 84 in all.
Weekday, from the place, all connections.

![Prague on a phone: left the first estimate after a quarter of a second, right the exact times after 22 seconds](earth-weather/prepared-surroundings/prague-phone.jpg)

**Time until the first colours** after a click on "Add", browser with a slowed line (50 ms delay), map of the area already loaded, one run per cell (Frankfurt two):

| | with the file | launch state | exact and complete, both |
|---|---|---|---|
| phone size, 4 Mbit/s | **0.2 to 0.3 s** | 15 to 30 s | 18 to 35 s |
| laptop, 8 Mbit/s | **0.4 s** | 8.5 to 15.5 s | 10 to 20 s |

The exact values come as early as before (differences up to 0.4 s in both directions). The finished picture is the same to the last pixel (compared for Prague on a laptop and Tartu on a phone). A place without a file works as before.
The comparison with the waiting session's quicker first colours is further down.

**How right** (within 50 km, coarse tiles, read by the page's own code from the files): 85% have the final colour, 99% are at most one step off. By country 79% (Toulouse) to 90% (Leeds). The worst tenth of places has 76% or less, the worst place 47%.

What changed from the first trial:
- **Never slower than walking.** Right around the place the estimate was poor. Capped by the walking time, the inner 3 km rose from 30 to 70% right (three cities, 42 places). It costs no data.
- **Similar small areas share a start:** 14 instead of 49 per area. Which ones are alike is seen from the control places alone, so only the 14 need a search.
- Minutes up to an hour in fives, beyond that in steps of 8%.

| Starts per area | Right | File | All countries, at most |
|---|---|---|---|
| 49 | 87% | 45 KB | 120 MB |
| 20 | 86% | 24 KB | 58 MB |
| **14 (built)** | **85%** | **21 KB** | **51 MB** |
| 7 | 83% | 14 KB | 29 MB |

(The line of 14 comes from the real files, which cover a little more ground; the others were calculated, for 14 that gave 44 MB.)

**The price for all countries** (20 countries and Germany, from the tiles of the launch state): 2,921 files, at most 51 MB, one loaded per place. At most 41,000 searches from the prepared starts and 35,000 in the other direction (12 control places per area; with 8 or fewer the estimate gets worse).
Time: **about 12 hours** on four cores, see the build step below.
The other direction ("to the place") would cost the same again.

**How it shows that it is an estimate.** Tried both ways:
- *Same colours and a line of text:* 70 to 83% of the picture does not change afterwards. But it looks finished, and it is not.
- ***Paler colours* (recommended):** 35% towards white, coarse hexagons, "First estimate · exact times follow". Then it turns full and fine once. It looks like coming into focus. No minutes are shown for these tiles.
- No flicker: each spot changes 1.0 to 1.2 times on average, and next to nothing turns grey again (at most 2 of 4,900 points, as without the files).
- The other estimate, for long lists, uses pale stripes. Both should look alike; the patch only needs other colours in one list for that.

**In the code** ([surroundings.patch](earth-weather/prepared-surroundings/surroundings.patch), for 527a2ae): one new file `web/surroundings.js`, about 25 lines in `regionmap.js`, a few in `main.js`, one setting. It only acts for a single place with the usual settings.

**Still open**
- They belong to one timetable. Old files with new timetables would show old colours for some seconds; the folder's name holds the mark of the region files for that reason.
- No real phone, no Safari, no real slow line. The site has 1 GB in all, and the launch state already uses 837 MB of it.
- The test places are few in thinly populated country, and there it is weakest.

### The build step

[`build.js`](earth-weather/prepared-surroundings/build.js) takes a finished site and makes the files with the site's own page and engine in a browser without a window. So the values are always those of the page, and there is no second program to keep in step.

- **Only what changed.** Each area has a key made of the names of all timetable and tile files around it. The same key: nothing to do. It can be stopped and started again.
- **By country** (`--country estonia`), by area, or everything.
- **Tried on Estonia:** 31 areas, about 5.5 minutes, 0.5 MB. A second run made nothing. With the one timetable region of Estonia marked as changed, all 31 were due.
- **As good as the trial's files:** 85% right for the same 84 places, worst tenth 72% or less (trial 76%).

| Time, two browsers on four cores | |
|---|---|
| All 2,921 areas | about 12 hours (from 24 drawn areas: 14.5 s each; a thin one 21 s, a dense one 60 to 80 s, two at a time) |
| One of the 47 timetable regions changed | 212 areas in the middle case, about 50 minutes; 842 at most, about 3.5 hours |

The size from the 24 drawn areas would be 44 MB, a little below the 51 MB above.

**Not in the key:** the small table all regions share, which changes with every update. It matters here only for journeys that pass through a region farther away. A new cut of the regions makes everything due.

**No by-product of other calculations** (asked): the nightly calculation of the regions works backwards from rides at the cuts and keeps no minutes; its checks search from about 16 places. So nothing is calculated twice, and nothing can be taken over.

### Together with the waiting session's quicker first colours

Its patch (`first-colours.patch`, af298024) and this one apply one after the other without conflict. Phone size, 4 Mbit/s, around Frankfurt, two runs each, the same to 0.1 s:

| First colours after choosing a place | its patch alone | both |
|---|---|---|
| map of the area loaded | 14.5 s | **0.2 s** |
| first visit, place chosen 8 s after opening | 14.6 s | **0.6 s** |
| first visit, place chosen 3 s after opening | 19.6 s | **3.1 s** |

Prague, one run each: 13.7 to 0.2 s, and on a laptop at 8 Mbit/s 8.9 to 0.4 s. The first exact values and the complete map come at the same time with and without (within 0.3 s), and the finished picture is the same to the last pixel.
"To the places" gets nothing from this trial, since the files hold only "from the places"; it is not slower either (9.9 s both).

### Knowing beforehand which estimate is poor

**From weather forecasting.** A forecast is run many times with slightly different beginnings. Where the runs agree, it can be trusted; where they spread, not. Here the 12 control places are the runs: each one says how many minutes more a tile needs than its prepared start.
(General knowledge of the field, no paper read for it.)

**Trial,** the same 84 places, 14 starts, 12 controls. Spread: how far the controls lie from their middle, on average.

| The controls differ by | Places | Right colour | Worst place |
|---|---|---|---|
| under 2 min | 24 | 95% | 89% |
| 2 to 4 | 25 | 91% | 80% |
| 4 to 6 | 10 | 87% | 81% |
| 6 to 10 | 13 | 83% | 74% |
| over 10 | 12 | 66% | 50% |

So the build knows the poor ones before anyone sees them (correlation -0.89). **If only estimates up to 10 minutes are shown, 90% are right instead of 85%, and the worst place has 74% instead of 50%.** The other 14% of the places wait as today.
By residents of the areas that is 0 to 3% around Leeds, Göteborg and Frankfurt, 11% Prague, 26% Toulouse, 48% Tartu: thin timetables lose most. The next part makes that share smaller.
The limit of 10 was chosen on these same places. (`spread.py`)

### Better placed starts, at the same price (built in)

So far a start was the tile with most residents of a small cell, and every tile of that cell had to use the same one. Now the spread decides: the build places the 14 starts where they bring most residents a small spread, and **every tile names the start that fits it best**.
Tried first with new searches from 30 such starts per area, on the same 84 places, all estimates shown (`better.py`, `free.js`, `better_test.py`):

| Starts per area | as before | better placed |
|---|---|---|
| 14 | 85% | **88%** |
| 20 | 86% | 90% |
| 30 | 87% | 91% |

Then built into `build.js`, `surroundings.js` and the patch, with 14 starts and without the estimates over 10 minutes. The six files, read with the page's own code:

| | before | now |
|---|---|---|
| Right colour, places with an estimate | 85% | **87%** |
| Worst tenth of places | 72% | 81% |
| Worst place | 47% | **76%** |
| Places left without an estimate | 0 of 84 | 7 of 84 |
| Six files together | 131 KB | 127 KB |

- By country 85% (Tartu) to 90% (Göteborg); before 80 to 90%.
- Residents without an estimate: about 1% around Leeds, Göteborg, Frankfurt and Prague, 12% Toulouse, 31% Tartu (before, with the same limit, 48%). For them the page waits as today. Thinly served areas still lose most; more starts there would help (30 starts: 21% around Tartu).
- In the page: a place near Toulouse has colours after 0.3 s at 4 Mbit/s; a place near Tartu that is left out behaves as in the launch state. The finished picture is the same to the last pixel (Tartu, Prague).
- The number of searches is the same. The tables further up on time and size belong to the version before.

### More starts where few buses and trains run (built in)

Aim: in every area at most about one in ten residents without an estimate. The build now gives every area 14 starts, and further ones, up to 70, as long as more than 10% are missing. Each further start goes where it helps most of those missing.

- **Tartu:** 54 starts, 10% missing instead of 31%. **Toulouse:** 17 starts, 9% instead of 12%. Of their 28 test places 3 instead of 5 are left out, and the colours are as right as before (86%, worst 78%).
- **24 areas drawn from all countries:** half need no more than 17. In 20 the aim is reached. **Four miss it: 11, 19, 22 and 40% missing** with 70 starts, all with 3,000 to 14,000 residents. Over all 24, 6% of the residents are missing.
- **Is the limit of 10 minutes too strict for long trips?** Tried as a share of the trip (`relative.py`): it is the poorer sign, and would mostly let worse estimates in. The limit stays.

| All countries, from the 24 areas | Size | Time on four cores |
|---|---|---|
| 14 starts everywhere | 44 MB | about 12 hours |
| up to 40 | about 62 MB | about 20 hours |
| **up to 70 (built)** | **about 79 MB** (give or take 14) | **about 21 hours** |

With at most 40, seven of the 24 miss the aim, the worst with 53%. A visitor loads one file, up to about 90 KB instead of 20 in thin areas.

## 9. Wind roses: how far one gets in each direction (dropped)

A weather station's wind rose shows at a glance where the wind comes from. The same for "how far in an hour", in 12 directions, at the places of section 8.

- In the middle of a city the rose is nearly round: the longest direction is usually 1.5 to 2 times the shortest. It says little.
- At the edge it leans clearly, always towards the nearest hub. Drawn at 49 places per area, all arrows point there, as one would expect.
- The coloured map already shows both, with more detail. Not worth a place in the page.

## 10. The length of the season: until when does anything still come here? (works as a picture; a suggestion)

**Principle.** A yearly mean of the temperature says little about what grows somewhere. Climate maps therefore also use the course of the year, and farmers the length of the frost-free season. Carried over: a place to live has not only a travel time but also a "season": from the first bus of the day to the last, and on Sundays perhaps none at all.

**Here.** For every tile in Germany: when does the last bus or train arrive within 15 minutes' walk? It belongs to the place itself, whatever the visitor has entered.

![The last arrival, Monday to Thursday and Sunday](earth-weather/service-season/germany.jpg)

![Around Göttingen and Kassel](earth-weather/service-season/goettingen.jpg)

| Last arrival, share of residents | Mon-Thu | Saturday | Sunday |
|---|---|---|---|
| nothing all day | 2% | 7% | **12%** |
| before 20:00 | **11%** | 9% | 8% |
| 20 or 21 h | 9% | 5% | 8% |
| 22 or 23 h | 19% | 10% | 16% |
| after midnight | 59% | 68% | 56% |

- **The bus by day does not tell it.** With 40 to 80 arrivals between 8 and 18 h, the last one comes before 20:00 for 25% of the residents, at 20 or 21 h for 25%, at 22 or 23 h for 29%, after midnight for 20%.
- **The map's travel time does not tell it either.** Two homes at most 15 km apart and equally far from a place (within 5 minutes, usual average, 24 places, 36,000 pairs) are two or more of the five classes apart in 8% of the cases on a weekday and 13% on Sunday. In 7% one has nothing on Sunday and the other does.
- **Difference to "The lean season"** (living-navigation, 24, dropped). That one compared travel times from 8:00 to 20:00 and found weekday and Sunday alike. It left out the evening and homes without a connection, which are the subject here.

**Would a visitor notice it, and miss it?** Someone looking for a home probably would: "the last bus comes at 18 h, none on Sunday" decides more than ten minutes of average. Nobody was asked.

**What it could be:** one line in the card of a tapped tile, "Last arrival near here: Mon-Thu 18 h, Sunday none". The five classes for all four kinds of day take 350 KB for Germany, loaded in parts with the tiles. A second map view would be possible, but is one more thing to understand.

**Reservations, the first one before any use:**
- **On-call buses.** Those without a fixed timetable are not in timetable data. Some districts replace evening and Sunday buses with them, so "none" can be wrong. The sharp borders on the map (northern Hesse against Thuringia, Lower Bavaria on Sunday) may be real or a gap in the data. A search found no answer for these districts. The line would have to say "in the timetable".
- The Saturday and Sunday tables come partly from the Christmas holidays.
- An arrival counts wherever it comes from. After midnight it counts for the evening before, until 4 h.
- Germany only.

**Read:** a [quality study of all German districts 2025](https://greenpeace.de/publikationen/Abgeha%CC%88ngt_OEPNV-Qualitaet.pdf) (searched for this question, method part read) counts all departures of a Tuesday from 0:00 to 23:59, so it does not show the end of the day; on-call buses count there only with a fixed timetable. [Longer hours of service](https://doi.org/10.3141/2539-06) (39 lines in the western United States, abstract): on lines that ran longer, ridership also rose in the hours that had not changed, by 3.4% after correction.

Programs: `ideas/earth-weather/service-season/` (`season.py` for each kind of day, then `zones.py`, `adds.py`, `draw.py`).

## 11. One line per person, like the lines of a weather ensemble (dropped)

**Principle.** Forecasters draw the same line, for instance one air pressure, from every run of a forecast into one map ("spaghetti"). Here: one line per person, "up to here within 5 hours", and where all areas overlap everybody can come.

**Trial.** Hamburg, Cologne and Leipzig, usual average, Germany.

![Lines smoothed over 2 and 8 km](earth-weather/person-lines/lines.jpg)

| Lines smoothed over | Pieces of one person's area | Of the residents really within reach of all three, found | Wrongly shown as within reach of all |
|---|---|---|---|
| 2 km | 43 to 52, with 45 to 67 holes | 91% | 9% |
| 8 km | 4 to 6, with 3 to 6 holes | 82% | 17% |

**Why it fails.** Air pressure changes smoothly, travel times by train do not: fast stations lie like islands in slow land. Exact lines are a tangle, readable ones are wrong just where the areas meet. Three people are already too many. Forecasters know the clutter as well ([2018](https://doi.org/10.1109/tvcg.2018.2864815), [2025](https://doi.org/10.1016/j.visinf.2025.02.001), abstracts). "How many can manage it?" (fair division, 27) counts per tile and does not have this problem.

Program: `ideas/earth-weather/person-lines/lines.py`.

## 12. The blind zone, and the bicycle to the station (works; a suggestion)

**Principle.** An earthquake warning always comes too late near the epicentre: the waves are there before the message. This "blind zone" is part of every honest warning map. Carried over: around every place there is a zone where public transport always comes too late, because a bicycle is there first. How large is it? The page knows only walking so far.

**Trial.** 60 places in Germany drawn by residents, the page's usual weekday average (6 to 20 h, with waiting for the departure). Bicycle: distance as the crow flies x 1.3, 15 km/h, 3 minutes extra. No real cycle paths, no hills.

| Distance | 4 to 6 km | 8 to 10 | 10 to 15 | 15 to 20 | 20 to 30 |
|---|---|---|---|---|---|
| Residents reached quicker by bicycle | 99% | 90% | 78% | 60% | 34% |
| the same at 12 km/h, longer detours | 92% | 69% | 48% | 32% | 14% |

So for most trips of up to about 10 km the map shows a time that a bicycle beats. Of everything it shows as 30 to 40 minutes, two thirds are quicker by bicycle, typically by 16 minutes. Part of that is waiting: whoever plans for one departure waits less than the average says.

**The useful step: by bicycle to the station.** Only the way from the chosen place changes: stations with trains or underground/suburban rail (at least 10 calls a day) within 5 km, ride plus 4 minutes for parking. From there everything is as before, at the far end on foot.

![Near Magdeburg: on foot and by bicycle to the station](earth-weather/bicycle/bike.jpg)

| Trips of 15 to 200 km | Slow: 12 km/h, 3 km | **Usual: 15 km/h, 5 km** | Electric: 20 km/h, 8 km |
|---|---|---|---|
| Saved on the middle trip, middle place | 2 min | **7 min** | 9 min |
| best quarter / tenth of the places | 7 / 11 min | **12 / 20 min** | 21 / 40 min |
| Places that save at least 10 min | 15% | **35%** | 47% |
| Residents within 2 hours | +9% | **+20%** | +31% |

With a ride all the way where that is quicker, 0.29 instead of 0.19 million residents are within one hour (usual bicycle).

**Would a visitor notice it, and miss it?** Whoever cycles to the station today sees times that are not theirs, in villages and suburbs by 20 to 35 minutes.

**What it would take:** one switch, "By bicycle to the station". No new data for the tiles: the page knows the stations and their positions, and only the few ways from the place change. The search itself stays the same. Not built, so the effort in the page is an estimate.

**Limits**
- It fits when the chosen places are the homes (meeting place). For "where to live" the bicycle stands at the tile, not at the place: that needs a second set of ways for all tiles, so much more data.
- Taking the bicycle on the train is not included. Prepared surroundings (section 8) would not fit this setting.
- Station positions are taken from the nearest tile (within 5 minutes' walk for 81% of the stations). In 9 of the 60 places no such station is within 5 km.
- Germany, weekday, "from the places" only. It is a new wish, not in `SPEC.md`: the owner's decision.

**Read (abstracts):** [Netherlands 2026](https://doi.org/10.1016/j.jcmr.2026.100124): with a bicycle at both ends up to 3.4% of car trips have a competitive public transport alternative, on foot 0.9%. [Vienna 2017](https://doi.org/10.1553/giscience2017_02_s137) compares hired bicycles with public transport by travel time ratio and sees them as a supplement.

Programs: `ideas/earth-weather/bicycle/` (`pick.py`, `blind.py`; `bikeaccess.py`, `bikefull.c`, `gain.py`, `bikedraw.py`).

## 13. What has changed since last year? (works as a check, weak as a feature)

**Principle.** Climate research asks whether a change is larger than the usual fluctuation, and whether it is real or only comes from a moved station or a new instrument ([Lindau and Venema 2018](https://ascmo.copernicus.org/articles/4/1/2018/), search extract). Carried over: what does a new timetable change for a place, and is that more than the difference between two ordinary days of the same kind?

**Method.** Calculate the old and the new edition from about 60 places, two dates each. A change counts only if both dates show it. List the places that are clearly better or worse; a person looks through the list, because lines that are merely missing from one edition look like real changes.

Tried with one country's data whose terms are not cleared.

**Repeated with Germany's own data.** The repository has no two yearly timetables, but it has the state before and after the repair of 23 December (`40827e6`, `856919c`), made from the same source file. So this shows what a repair changes, not a new year. 60 start stops, all stops with at least 10 calls a day, Monday to Thursday and Friday, leaving 6 to 20 h. A simple search between stops, not the page's engine; 3½ minutes for all four days on four cores.

| Better in both kinds of day | Stops | of these, calls within 10% of before |
|---|---|---|
| at least 10 min, average over the starts | 1,135 | 14% |
| at least 5 min, average over the starts | 7,197 | 85% (a ghost, see below) |
| **at least 10 min, middle value over the starts** | **1,005** | 7% |
| at least 5 min, middle value over the starts | 1,062 | 7% |

- **It finds the known repairs without being told:** Korbach (calls 12 to 586, 112 minutes better), Rhede and Ense (0 to 230 and 270). Also around Dülmen and Tirschenreuth. No stop became 5 minutes worse, so the repair took nothing away.
- **Take the middle value, not the average.** One start, Dülmen-Westhagen, had hardly any buses before. Its own improvement of over four hours made 6,000 unrelated stops look 5 to 10 minutes better.
- **Against counting:** here counting calls would have found nearly the same stops. What the travel times add is how much it matters, and the certainty that nothing got worse. Lost connections with all buses still there did not occur in this pair.
- **Weekday against Friday is no measure of the usual fluctuation:** 28% of the trips differ by 5 minutes or more. The reason was not looked into.

**As a check at every update:** a suggestion, together with the count per company (medical imaging, "delta check"): travel times can also show lost connections although all buses are still there. **As a feature for visitors:** no recommendation. Data errors would look like news.

**Used for the timetable update (23 December).** The live page against the common state `3ed59b9`, 21 countries, Monday to Thursday and Friday, inside each country. Seven have the same timetable files; 14 were compared.

- **Hardly anything was taken away.** In 9 of the 14 no stop is 10 minutes worse on both kinds of day; in Spain 42 are worse on one of them, and the ones looked at lost extra trips that only that day had. The rest is explained by written repairs, stops that were renamed or moved, coaches by the new rules, and the check-in for the Eurostar.
- **One real find: on-demand buses in two areas of Germany lost their corrected times.** Line 8406 (Regionalbus Ostbayern, around Oberviechtach and Neunburg) now covers about 100 km in a straight line with 71 stops in 68 minutes; before, it drove at 40 km/h. Around Barmstedt 33 stops take 10 minutes instead of 19. The number of calls at the stops around Neunburg is unchanged, so **counting calls does not show it.**
- **Germany after the repair (`e8a7de53`), all four kinds of day:** 36, 28, 63 and 52 stops are 10 minutes worse (Monday to Thursday, Friday, Saturday, Sunday), 400, 350, 307 and 57 are 10 minutes better. The losses that were traced are lists on demand that now get times that can be driven (their stops stand in the order of the alphabet, so they are no route), and coaches. The gains that were traced are lines added on purpose. The same check on the version before the repair found the lines that were too fast by itself.
- **A second simple check is the better one for this kind of error:** each bus trip against the same trip in the older edition, by its speed in straight lines. It takes seconds, the travel times take minutes.
- **Weak points of the method:** a second walk straight after a walk is not possible, which probably gave one false alarm (Lemgo), and moved or renamed stops look like losses.

Programs: `ideas/earth-weather/yearly-change/` (first trial: `prep.py`, `look.py`, `robust.py`; for the update: `run.sh` starts `two.py` and `csa.c`, `loss.py` lists the losses, `near.py` compares the trips around a place; `four_days.sh` and `four_days.py` do the same for one country and four kinds of day, with the check of speeds; `container.py` comes from `prep/`).

## 14. How far is the D-Ticket just as quick? (works as a picture; a suggestion)

**From the field:** near an earthquake the wave that runs straight through the upper rock arrives first. Farther away a wave overtakes it that first goes down into faster rock and runs along there. The distance where the lead changes is the *crossover distance*. With us the slow layer is local and regional transport, the fast layer is the ICE and IC, and the way down is the trip to their station.

**Question for a visitor:** "Is my D-Ticket enough, or is the ICE worth it?" Today one has to switch "D-Ticket only" on and off and compare by eye.

**Trial:** the live timetable of 23 December (`b231db81`), Monday to Thursday, 6:00 to 20:00, 60 starting places drawn by residents, all 1.6 million tiles, once with everything and once with the D-Ticket only.

| Distance as the crow flies | Extra time with the D-Ticket (middle resident, middle place) |
|---|---|
| up to 60 km | none |
| 80 to 100 km | 8 minutes |
| 100 to 120 km | 13 minutes |
| 140 to 160 km | 38 minutes |
| 200 to 220 km | about 1½ hours |
| 300 to 350 km | about 3½ hours |

- **The lead changes at about 100 km** (at least 10 minutes slower from there on; between 60 and 140 km for 8 in 10 places). An hour is lost from about 180 km on.
- **It is not a circle, and that is why the picture is worth having.** From Berlin the whole way to Rügen costs under 10 minutes; from Frankfurt it already costs more towards the south-west within 100 km.
- Residents within reach, average of the 60 places: 1.7 million against 1.6 in 2 hours, 5.4 against 4.5 in 3 hours, 12.1 against 8.5 in 4 hours.

![Extra time with the D-Ticket, from Frankfurt, Berlin and Cologne](earth-weather/d-ticket/ticket.jpg)

**Suggestion:** with "D-Ticket only" switched on, a line in the card of a place: "with all trains 1 h 10 min quicker", or "all trains are no quicker". It needs one more calculation of the same place, or none if both pictures are already kept. The whole map in these colours would be the larger form.

**Found on the way:** the difference picture shows errors at a glance. On this morning's timetable Schleswig-Holstein was as quick from Cologne with the D-Ticket as with the ICE: the stop "Kleve Feuerwehr" lay in the wrong Kleve, more than 300 km away. The live page no longer has this error.

**Limits:** one kind of day; no prices; distances in steps of 20 km. Of the seismology only search results were read, no paper.

Programs: `ideas/earth-weather/d-ticket/` (`cut.py` takes the uncovered trips out, `times.c` calculates, `cross.py` counts, `draw.py` draws).

## 15. "Feels like 2 h 40", as in the weather report (dropped)

**From the field:** weather reports give a second temperature, "feels like", because wind and damp change what 5 degrees mean. In 16 discussion groups in the United States people preferred this wording to "apparent temperature" ([report for the weather service](https://library.oarcloud.noaa.gov/noaa_documents.lib/NWS/Improving_Public_Understanding_of_Heat_Terminology.pdf), search excerpt). Travel time has the same: a minute of walking or waiting counts about 1.5 to 1.75 times as much as a minute on the train ([606 studies, 2026](https://eprints.whiterose.ac.uk/id/eprint/239301), search excerpt).

**Question:** would the map, or the best meeting place, be another one?

**Trial:** Germany's days after the repair (`e8a7de53`), Monday to Thursday, 60 starting stops, all stops, 21 departures from 6 to 20 h, the quickest trip split into riding, first wait, waits at changes, walks and changes. Walks and waits at changes count 1.75 times, each change 5 minutes more (my assumption).

- **Everything feels longer by about the same factor, 1.28.** Trips of 2 hours feel like 2 h 33 to 2 h 53 (8 in 10 of them), trips of 4 hours like 4 h 46 to 5 h 18.
- **So the picture stays the same.** With the factor taken out, 81% of the values keep their colour and none moves by two steps. With other weights (1.5; no minutes or 10 for a change; the first wait counted more) 76 to 87%.
- **The best meeting place stays, too.** Among groups of 2, 3, 5 and 8 it moves by more than 5 km in 25, 12, 16 and 9 of 100. Where it moves, 1.4 to 2.3 real minutes are lost and 0.14 to 0.29 changes are saved. Quick places are the comfortable ones already.

**Dropped:** a second number on the card would only make every trip look longer.

**Limits:** from stop to stop, without the walk from the door; averages over the day, so a single departure can differ more; only groups with a stop that all reach at every departure count, 269, 225, 135 and 55 of 400.

Programs: `ideas/earth-weather/feels-like/` (`felt.c` splits the trips, `look.py` compares the colours, `meet.py` the meeting places; they read the files that `yearly-change/four_days.sh` makes, with the `.con` files kept).

## 16. Everybody sets off at eight: a wind map of journeys (works as a film; a suggestion)

**From the field:** weather pages show the wind as small moving points, not as numbers. One sees at once where it blows and how fast.

**Here:** 4,000 people drawn by residents want to go from one place to somewhere in Germany and all set off at 8:00. Each is a black dot that follows the quickest real connection, stop by stop, at the speed of its train or bus. Whoever arrives stays there and takes the colour of the map. After 30 seconds the travel-time map has painted itself.

![Above from Frankfurt, below from Görlitz, at 9:00, 10:00, 12:00 and 16:00](earth-weather/eight-oclock/frames.jpg)

Film to open in a browser: `earth-weather/eight-oclock/frankfurt.html` (1.1 MB, works alone).

- **It explains the map without a word:** the dots run ahead along the fast lines, a town fills up, and the country between two towns comes later, by bus from the station.
- **It says what a figure cannot:** at noon 52 of 100 people from Frankfurt are there, from Görlitz 6.
- **It is light enough:** one picture takes 4 to 7 ms with the processor slowed four times (one in ten 12 to 43 ms, when many arrive at once). People who have arrived are painted only once; without that it was 80 ms.
- **The calculation is one search for one minute** that also remembers the way: 0.12 to 0.13 s in the native trial program for Germany. The page's engine does not remember the way today; that part would have to be built.

**Relatives:** the time lapse of the session on games and film (section 18 there) lets the coloured area grow. Its note says that this is not a film of a journey; this is one. The veins of the session on living navigation (section 5) show the ways, standing still.

**Would a visitor notice and miss it?** Notice: very likely. Miss: hardly anybody would look for it. It is for the first impression, for "how do I read this map?", and for showing it to others. Not tested with people.

**Limits:** one single departure, Monday to Thursday, 8:00, so its colours differ from the map, which shows the average of the day. Straight lines between stops, 3 minutes for a change. Only for one place. Must not run by itself for people who asked their device for less movement.

Programs: `ideas/earth-weather/eight-oclock/` (`flow.c` search with the way, `film.py` draws the people and writes the ways, `film.html` the player, `shot.js` pictures and times).

## 17. What a time allows: 14 hours minus twice the trip (confirms another session's idea)

**From the field:** weather services now warn with the consequence ("trees may fall") and not only with the value ("90 km/h"). Whether that helps is disputed. In an online experiment people understood it better, above all with advice ([2018](https://doi.org/10.1175/wcas-d-18-0038.1), abstract). In a field test with 2,615 answers in an app it made no difference; what counted was how near and how strong the storm was ([2020](https://nhess.copernicus.org/articles/20/2811/2020/), first two thirds read, the end in summary).

**Already there:** the session on living navigation has the words for the colours (section 21: up to 1½ hours for an evening, up to 3 hours for a day out). My trial was made without knowing it and agrees. New are the other countries, the Sunday and a rule to do in one's head.

**The rule:** leaving at 8:00 and home by 22:00 leaves **14 hours minus twice the average time** at the place. Against the real connections:

| | Middle error | Half within | Nine in ten within |
|---|---|---|---|
| Germany, Monday to Thursday | 0 min | 24 min | 61 min |
| Germany, Saturday | 1 min | 24 min | 61 min |
| Germany, Sunday | 3 min | 25 min | 75 min |
| Sweden, Monday to Thursday | 0 min | 23 min | 67 min |
| France, Monday to Thursday | 25 min too much | 33 min | 110 min |

(The rule also takes off 10 minutes, fitted on the first row only. Trips up to 5 hours on average.) So "about 6 hours there" can stand beside any time up to 5 hours without another calculation.

**The day out holds everywhere, the evening does not.** Between 1 and 1½ hours, two hours in the evening (leaving 17:30, home by 23:00) work in 88% of the cases in Germany, 86% in Sweden, but only 52% in France. Words for the evening would need a limit per country.

Programs: `ideas/earth-weather/day-rule/` (`day.c`, `look2.py`, `rule.py`).

## 18. Fine only where something changes (dropped)

**From the field:** weather models refine their grid only where something happens, and one test ran 3.7 times as fast ([2024](https://arxiv.org/abs/2404.16648), main parts skimmed).

**Trial:** ten places in Germany, blocks of tiles in which all tiles end up with the same colour. Blocks of 1.8 km (14 tiles) are of one colour for 75% of the tiles, of 0.9 km for 89%, of 3.6 km for 54%.

**Dropped:** the tiles are not what takes the time. In the native program the search needs 8.3 of 10.5 seconds, the tiles about a fifth. Even if every block of one colour were known beforehand, about 15% would be saved. In a weather model every cell costs the same work; here the work is in the timetable.

## 19. The whole country from its border stops (works: a file of about 0.25 MB; for the regions session)

*Better way of choosing the patterns: 22. By hours and direction: 21. Which regions still to load: 20.*

**Principle.** A weather service never measures the whole sky. It has a few stations and knows from years of past weather how everything in between goes along with them. New readings come in, and at once there is a map of the whole country. The same is done for flows of water and air.

**Sources**
- [FlowReconBench](https://arxiv.org/abs/2611.06912) (2026), main pages: ten learnt networks against five old methods. Where a few patterns explain the field and the measuring points see them, plain regression with damping wins (error 0.043 against 0.073 for the best network). That is our case, so no network was tried.
- [Sensor-aware patterns](https://arxiv.org/abs/2612.16124) (2026), main pages: take the patterns from what the measuring points can see, not from the whole field. Done so here.
- [Sparse stations correct a forecast](https://arxiv.org/abs/2610.28327) (2026), more than half of the text, the rest as a summary: 20 to 36% less error in most cases; for temperature in Switzerland no certain gain; weak far from any station.

**Here (a literal method).** When the page has searched the home region and the shared table, it knows the exact arrival of every useful ride that crosses into any region. So far it then waits for the region files before it colours a region. But these border stops are the measuring stations. For every region, a small file made beforehand says how each tile goes along with the border stops: 16 to 80 patterns per region. The estimate is one small multiplication per tile. The exact values then replace it, region by region.

![Left: only the home region. Middle: estimate. Right: exact](earth-weather/border-stops/border.png)

*A place near Mainz, chosen as a middle case: 94% right colours.*

**Trial.** Germany, weekday, places drawn by departures, 24,000 tiles drawn at random (a net of about 4 km), average of 21 departures from 6 to 20 h, walk to the tile included. Learnt on 825 places, judged on 59 others that have a timetable all day. The place's own region is left out, because it is exact from the start. One colour for everything would get 45%.

| Weights | Right colour | Worst place | One place in ten below |
|---|---|---|---|
| nearest suitable border stop plus stored minutes (240 places, 180 to learn from) | 87% | 78% | |
| 80 patterns, not rounded | **95%** | 84% | 93% |
| 80 patterns, steps of 2 min: 0.40 MB | 94% | 84% | 92% |
| **32 patterns, steps of 2 min: 0.25 MB** | **94%** | 85% | 91% |
| 16 patterns, steps of 3 min: 0.14 MB | 93% | 84% | 90% |
| learnt on 180 places only (80 patterns, not rounded) | 94% | 84% | 91% |
| no place to learn from within 25 km / 50 km | 94% / 93% | 84% | 92% / 91% |

- Two steps off: about 1 in 10,000. Error in the middle 5 to 7 minutes.
- **Trips under 6 hours: 86% right** (32 patterns), the rest one step off. The high total comes partly from the wide steps beyond 6 hours, 79% of the tiles from an average place in Germany.
- **Sunday needs its own file.** Weekday weights fed with Sunday values: 69%. Learnt on 180 Sunday places: 92%, worst place 63%.
- Correcting the rest of the map by the error seen in the two nearest regions makes it slightly worse (96.0 to 95.5%).

**Beside the other quick pictures.** The numbers come from different samples, so only roughly:

| | Right colour | What must be loaded | Search |
|---|---|---|---|
| scout view (medical imaging 5v) | 92 to 93% | 1.24 MB of rides per kind of day (Europe), and two numbers per tile | a small one |
| 32 patterns (1d) | 88 to 91% | 1.7 to 2.2 MB for Germany, both directions, every tile | none |
| **border stops** | 93 to 95% | 0.14 to 0.40 MB for Germany, one direction, a net of 4 km | none beyond today's first two steps |

**What a visitor would notice.** On a phone at 4 Mbit/s the first colours over Germany came after 17 s and the whole view after 47 s (measured by the regions session). 0.25 MB take half a second on that line. The rough map could therefore stand as soon as the home region and the shared table are done, **if** the small file is loaded before the region files. This is a calculation, not a measurement in the page.

**Where it breaks down**
- Only right for tiles that have weights. With weights for every second or fourth tile of the net, the neighbours borrowing them, right colours fall to 86% and 81%. So a wide view only; zoomed in, the exact regions are needed anyway.
- One file per kind of day, ticket and direction. Only "from the place", weekday and Sunday, all tickets was tried.
- Germany only; places abroad and other countries were not tried.
- Average over the day only, not single hours.
- The border values come from my own simpler search between stops (3 minutes per change), not from the page's shared table. That table leaves out rides no best trip needs, so the weights must be learnt from its own values.
- New timetable, new weights: 900 searches took about 20 minutes on 4 cores.
- 16 of 900 places have no timetable all day and were left out; in a smaller run that kept them the worst place fell to 65%.
- An estimate must look like one, and must not name a best tile.

**A trap on the way.** The first trial gave 91 to 95% with the simplest method. It had left out every place from which a late trip arrives only the next morning. With those places it is 87%.

**Use:** for the regions session, as an alternative to the scout view: no second timetable file, no second search. The next step would be one trial with the page's own shared table.

Programs: `earth-weather/border-stops/` (`prep.py`, `obs.c`, `estimate.py`).

## 20. Fly only where the forecast is unsure: most region files need not be loaded (works, calculated; for the regions session)

**Principle.** A weather service that may send only a few planes over the ocean sends them where the forecast is least certain. It does not measure everywhere.

**Sources** (abstracts only)
- [Issues in targeted observing](https://doi.org/10.1256/qj.05.130) (2005): about 10% smaller errors on average over a region, up to 50% in single cases.
- [Adaptive sampling](https://doi.org/10.1175/1520-0493(2001)129%3C0420:ASWTET%3E2.0.CO;2) (2001): calculate beforehand which flight would shrink the uncertainty most.
- [Observation impact](https://doi.org/10.1175/2010MWR3393.1) (2010): only a small majority of all measurements improves the forecast at all.

**Here.** Once the rough map of idea 19 stands (32 patterns, steps of 2 minutes), which regions are worth loading, and in which order? Same places and tiles as in 19: 59 places, Germany, weekday, from the place. The far German regions weigh 5.75 MB together (as published, all four kinds of day, walks included).

**Order: hardly matters.** After one more region: nearest first 95.2%, most expected faults first 95.7%, perfect knowledge 95.8%. Today's order can stay.

**Stopping early: matters a lot.** The nearest far regions exact, the rest estimated:

| Regions loaded | MB | Right colour | One place in ten below | Worst | Trips under 6 h |
|---|---|---|---|---|---|
| none | 0 | 94% | 93% | 85% | 90% |
| 1 | 0.5 | 95% | 94% | 86% | 94% |
| 2 | 1.1 | 96% | 96% | 86% | 97% |
| **3** | **1.6** | **97%** | 96% | 88% | **98%** |
| 5 | 2.8 | 98% | 98% | 90% | 99% |
| all | 5.75 | 100% | | | |

So with three of the regions, 95 of 100 places reach the 95% that the owner set as the measure, for 28% of the data. (Here the place's own region counts too, as exact. In 19 it was left out, so the figures there are lower: 86% under 6 hours.) The worst place lies in a small strip in the east with its own small region; it would need a rule of its own, for example its larger neighbour first.

**Lists: even better, and here the searching shrinks too.** Every place is searched in its own region only; everywhere else it is estimated. Today every region is searched for every place.

| Places in the list, drawn from the 59 | Right colour | Worst list | 99% of tiles within | Best tile of the estimate is behind the true best by |
|---|---|---|---|---|
| 4 | 97% | 95% | 18 min | 0 min in the middle, 4 in one list of ten |
| 8 | 98% | 96% | 14 min | 0; 0.8 |
| 20 | 99% | 98% | 9 min | 0; 0 |
| 49 | 99% | 99% | 6 min | 0; 0 |

For comparison: idea 1 needs 12 of 49 places in full for 97%.

**What a visitor would notice.** Less waiting and less data on the phone, the more the longer the list. Not measured in the page.

**Where it breaks down**
- **It would leave estimates standing.** Zooming in and tapping a tile must still fetch the exact region. Whether a map may stay partly estimated is for the owner to decide.
- Everything under "Where it breaks down" in 19 holds here too: Germany only, one direction, own simple search, a net of 24,000 tiles. "Best tile" means the best of this net.
- The lists of 49 are ten draws from only 59 places, so they resemble each other. Long lists with all places in one corner were not tried.
- How much of the time of a list goes into the regions, and so how much would be saved, was not measured.

Program: `earth-weather/border-stops/target.py`.

## 21. One calibration per situation: border stops by hours, and in the other direction (works, calculated)

**Principle.** Weather services correct their models with rules learnt from past cases, and learn them separately for each season and hour. A rule learnt over everything fits no hour well.

**Here.** Do the weights of idea 19 hold for other hours of the day, and does the estimate also work "to the place"? 240 places (180 learnt from, up to 60 judged), 32 patterns, weekday, Germany, own region left out, weights not rounded.

| Shown | Weights learnt on the whole day | Own weights | One set learnt on the three parts together |
|---|---|---|---|
| Whole day | | 93% (worst place 85%) | 89% |
| 6 to 10 | 63% | 93% (88%) | 88% |
| 10 to 16 | 73% | 92% (78%) | 88% |
| 16 to 20 | 74% | 90% (81%) | 87% |
| To the place, whole day | | 93% (86%) | |

(Share of tiles in the right colour. For comparison: the picture "from" shown for "to" is right for 58%.)

**What follows**
- **The other direction works as well as the first**, with weights of its own.
- **Every combination of day, hours and direction needs its own small file.** The page would load only the one it shows. By idea 19 one such file is about 0.25 MB; the size was not measured again for these.
- One set for all hours costs 4 to 5 points. Working out the whole day as the mean of its three estimated parts does not help either (89%, with 80 patterns 90%).

**Where it breaks down**
- Few places were learnt from. In 19 more places brought about one point.
- The late afternoon is hardest: more trips arrive only the next morning.
- Sunday "to the place", the D-Ticket and other countries: not tried.

Programs: `earth-weather/border-stops/parts.c`, `turn.py`, `hours.py`.

## 22. Choose the patterns by the tiles, not by the stops (works: better at the same size; improves 19)

**Principle.** To forecast rain from air pressure one can use the main patterns of the pressure, or the patterns of the pressure that say most about the rain. The second needs fewer.

**Source.** [Sparse sensor placement](https://arxiv.org/abs/1701.07569) (2017, main parts read): with well chosen measuring points, far fewer are needed than at random; sea temperatures and faces as examples.

**Here.** Idea 19 took the main patterns of the arrival times at the border stops. Now the patterns are those that explain most of the tiles' times (reduced-rank regression). Same places and tiles, own region left out, steps of 2 minutes, packed:

| Stops used | Patterns | File | Right colour | Worst place | Under 6 h |
|---|---|---|---|---|---|
| own region, as in 19 | 32 | 0.25 MB | 93.6% | 85% | 86% |
| **own region, new** | 16 | **0.17 MB** | **94.2%** | 88% | 88% |
| **own region, new** | 32 | 0.25 MB | **94.6%** | 88% | 89% |
| all border stops of the country, new | 16 | 0.35 MB | 94.9% | 87% | 90% |
| **all border stops of the country, new** | 32 | 0.62 MB | **95.6%** | 87% | 91% |

- The first picture itself reaches the 95% if every region may use all border stops of the country, 1,134 of them.
- The table of stops needs one byte per number; with 5 bits the gain is gone (92 to 93%).

**How many stops are needed?** With a random choice of border stops (not packed): 10 give 84%, 20 give 88%, 80 give 93%, 320 give 95%, all 96.5%. Choosing them by the method of the paper was no better than chance here, and for 80 and more worse (91% with 80). Probably it picks odd stops with rare trains, whose times say little about the land around.

**Where it breaks down**
- Everything named in 19 and 21 holds: Germany, calculated, own simple search, one file per situation.
- The new and the old way use slightly different damping (30 and 50); it was not tuned for either.
- With "all stops of the country" the page must know the arrivals at all of them. It should after the shared table (so the comments in the code of the page's search say; not tried).

Program: `earth-weather/border-stops/few.py`.

## 23. How patient must one be? (exploration: a limit on waiting hardly changes the map)

**Principle.** Network research asks when a network falls apart if nobody waits long at a node, as with an infection that only lasts so long. There the reach breaks down suddenly below a certain waiting time.

**Source.** [Directed percolation in temporal networks](https://doi.org/10.1103/PhysRevResearch.4.L022047) (2022, abstract only; the full text could not be fetched).

**Here.** 40 random places, weekday, leaving with any departure from 8 to 9. A change needs 3 minutes. How far does one get if the wait on top of that may never be longer than a limit?

| Longest wait on top | Residents reached in 6 h | in 12 h | Trips up to 6 h that get longer |
|---|---|---|---|
| 0 min | 17% | 51% | |
| 1 | 26% | 77% | |
| 3 | 37% | 94% | |
| 5 | 43% | 97% | 36% |
| **10** | **49%** | 97% | **11%** |
| 15 | 49% | 97% | 6% |
| 20 | 50% | 97% | 2% |
| no limit | 50% | 100% | |

- **The edge is sharp and lies between 0 and 5 minutes.** From 10 minutes on the network behaves almost as if waiting were free.
- **For the page: nothing to build.** A switch "no long waits" would show nearly the same map. That is a good answer in itself: on a weekday by day, long waits are nearly always avoidable, by leaving at another time within the hour or by another way.

**Limits.** Morning of a weekday only. At one of the 40 places nothing leaves between 8 and 9, which explains nearly all of the last 3%. The search may ride one stop on and back instead of waiting; how often it does was not counted. The evening, when waits are long, was not tried.

Programs: `earth-weather/patience/wait.c`, `look.py`.

## 24. "It is snowing, trains are cancelled: is the map still right?" (a rule of thumb; one sentence is enough)

**Would a visitor notice?** Yes, on such days they doubt the map. **Would they miss it?** An extra map no, an answer perhaps.

**From weather services.** They do not forecast one storm for the public to calculate with; they say what it does to people. Such warnings are understood better, though people do not always act more ([New Zealand 2018](https://doi.org/10.1016/j.ijdrr.2018.03.031); [Switzerland 2018](https://doi.org/10.1175/WCAS-D-18-0038.1): best together with advice; both abstracts only).

**Here.** 40 random places, weekday, from the place, 6 to 20 h. A share of all trips in the timetable is taken out by chance, twice, and everything is searched again. Tiles drawn by residents. The traveller knows what is cancelled and takes the best way left. Trips that normally take up to 8 hours:

| Trips cancelled | Typical trip takes longer by | One trip in ten longer by (1 to 2 h trips) | Same shade | Best tenth of the tiles stays (up to 4 h) |
|---|---|---|---|---|
| every 20th | 1 to 2% | 4 min | 89 to 92% | not counted |
| **every 10th** | **3%** | 7 min | 79 to 85% | 97% |
| every 4th | 10% | 19 min | 46 to 61% | 95% |
| every 2nd | 30% | 56 min | 11 to 22% | 90% |

- **The rule is the same near and far:** a tenth missing costs a typical trip 3%, a quarter 10%, half 30%. For a trip of 2 hours: 4, 12 and 36 minutes.
- **What the map is for still holds:** which places are well connected changes little, even with half of all trips gone.

**Snow does not cancel single trips but lines.** The same with whole lines failing for the day (all trips between the same two end stops): the typical trip is much the same (3% and 10%), but **the unlucky ones are hit hard.** With every tenth line gone, one trip in ten of 2 to 4 hours takes at least 88 minutes longer, and 3 to 4% are not possible at every hour. With half of the lines gone the map no longer helps (best tenth: 66%). The figures for the unlucky ones rest on few draws and jump (they are not higher with a quarter gone).

**Friday?** The planned timetable of a Friday is almost that of Monday to Thursday: same shade for 97 to 100% of trips up to 4 hours. Late afternoon (16 to 20 h) against the usual average: 92% up to an hour, 82% from 2 to 4 hours, but only 54% from 4 to 8 hours, middle 34 minutes more, because the last trains no longer make it. It is the same on Monday to Thursday, so it is the hour, not the Friday.

**A strike** has been worked out already: "without Deutsche Bahn" by the genetics session (`ideas/genetics-search.md` on its branch).

**Proposal (for the owner):** no switch. One sentence where the page explains its times: *"The times follow the timetable. If every tenth trip is cancelled, a typical trip takes about 3% longer; if a whole line stops, it can be over an hour."*

**Where it breaks down**
- Real travellers do not know everything in advance. Late trains and slow running in snow are not in it (living navigation, 12, has delays).
- 0.02% of the values came out slightly quicker with lines missing than without, which cannot be. Probably legs of zero minutes in the wrong order; too few to matter.
- Fridays are fuller and later in reality. Only the plan was compared.

Programs: `earth-weather/snow/snow.c`, `look.py`, `friday.py`.

## 25. Three more visitor questions, answered from what is there

**"How sure is this time?"** The average hides the hour. How far apart are a good and a bad departure (3rd and 19th of 21) for tiles with the same average?

| Average | One in ten under | Middle | One in ten over |
|---|---|---|---|
| 25 to 30 min | 0 | 5 min | 10 min |
| 55 to 60 min | 1 | 10 | 20 |
| 85 to 90 min | 7 | 20 | 38 |
| 170 to 180 min | 20 | 40 | 58 |

- So two places in the same colour can differ a lot. **The bars by hour in the card already show it** for the tapped place (astrophysics 21). Nothing to build.
- If it is ever put in words: name **both ends** ("between 1:10 and 1:50"), never only the bad one. Told only the worst case, people expect too bad a result; with both ends they judge best ([Joslyn 2011](https://doi.org/10.1037/a0025901)). And people add a range of their own to a single number anyway ([Morss 2008](https://doi.org/10.1175/2008WAF2007088.1)). Percentages are often misread: part of the listeners take "30% rain" for a share of the time or the area ([Joslyn 2008](https://doi.org/10.1175/2008BAMS2509.1)). Abstracts only.

**"What will change when I add a third place?"** 300 random lists per row, average time, 20,484 tiles:

| Places | Another shade | Best tenth of the tiles kept | Best area moves by (middle; one in ten) |
|---|---|---|---|
| 1 to 2 | 50% | 53% | 140 km; 283 |
| **2 to 3** | 34% | 66% | **110 km; 234** |
| 4 to 5 | 20% | 78% | 61 km; 163 |
| 8 to 9 | 10% | 88% | 41 km; 87 |
| 12 to 13 | 7% | 91% | 28 km; 56 |

- **The simple guess is right for 8 of 10 tiles:** what lies nearer to the new place than to the others (by the average distance) gets quicker, the rest slower. People know that without help, and the page shows the result anyway. Nothing to build.
- Good to know: the first three places decide, later ones only correct. (Places here are random, all over Germany; friends in one region will move it less.)

**"Where does a small move make a big difference?"** Answered three times by others and here: only 1% of homes gain over 10 minutes within 500 m, 28% within 1 km (living navigation 22). A jump can never be larger than the walk across, unless the page's lists of stops end there or water lies between (`testing-rules`, rule 1). There are no hidden "walls" (idea 7). For looking for a flat: *look within a kilometre, not at the next street.*

Program: `earth-weather/snow/third.py`.

## 26. Catchments: every home drains through one station (works: a first picture of Germany from a small table, without any search)

**Would a visitor notice?** The speed yes: colours over all of Germany as soon as a place is chosen. **Would they miss it?** Only if nothing else gives a first picture as early. **Quicker than today?** By calculation yes; not measured in the page.

**Principle.** Rain falls anywhere in a valley, but leaves it at one point, the outlet. Who knows the flow at the outlet knows the valley. For rivers without a gauge, hydrologists borrow from "donor" gauges nearby, and the mean of several donors is the steadier choice ([Austria 2020](https://doi.org/10.5194/hess-24-5149-2020), abstract).

**Not new:** transit routing has long gone through a few important stations ([labels for public transport 2015](https://arxiv.org/abs/1505.01446), abstract). Living navigation has a table of 256 stations (its idea 7), and my own idea 1d gives a picture without a search from patterns. New is that station and minutes are *learnt* for every tile, by which station its times keep step with, not taken from the nearest one.

**Step 1: time to a tile = time to one station + fixed minutes.** Germany, Monday to Thursday, from the place, average of 21 departures from 6 to 20 h, 24,000 tiles drawn at random, judged on 59 places not used for learning, only tiles over 60 km away. Stations chosen one after the other by how much they help:

| Stations for all of Germany | Right colour | Worst place | Error in the middle |
|---|---|---|---|
| 50 | 88% | 83% | 8 min |
| 200 | 92% | 89% | 5 min |
| 400 | 94% | 92% | 3 min |
| **800** | **96%** | **94%** | 2 min |

- Steadier than the border stops of 19 (94%, worst place 85%), but the page does not know the times to these 800 stations. Limited to the border stops it does know, one station per tile gives only 90%.
- 20 learning searches give nearly what 645 give (89 and 90%, border stops).

**Step 2: a table instead of the search.** 800 searches beforehand, one from each station, give the minutes from every one to every other. The start is described by up to four of these stations with weights, and minutes. Then: start, its stations, table, station of the tile, minutes.

| Table | Size | One place (worst) | 3 places | 10 places | 20 places |
|---|---|---|---|---|---|
| 400 stations | 70 KB | 92% (88) | 95% | 97% | 98% |
| **800 stations** | **233 KB** | **93% (90)** | 96% | 98% | 98% |

*One place: only tiles over 60 km away. Lists: the 60 km around each place taken as exact. Everything from the table, surroundings too: one place 92%, 10 places 97%.*

![Left: from the table, without a search. Right: exact](earth-weather/catchment/table.png)

*A place in Berlin, a middle case: 92% right colours with the surroundings included.*

- Trips under 6 hours: 85% right, 99.8% at most one shade off.
- To this comes one station and its minutes per tile: about 37 KB for the net of 24,000 tiles, 1.7 MB for all 1.6 million tiles (measured on a piece of 16,236 tiles and scaled up). The start needs a few bytes for the chosen place only.
- Calculating takes under a millisecond for 24,000 tiles (here, not in a browser).
- Best tenth of the tiles for a list of 10: 96% found.

**Against 1d** (patterns): 1d has 88 to 90% (worst 68 to 69) for 1.7 to 2.2 MB in full detail and serves both directions; this has 93% (worst 90) for 1.9 MB in one direction. Other samples (1d by residents, here at random), so only roughly. The clear gain is the worst case.

**Where it breaks down**
- **Useless nearby:** 49% right within 30 km, 69% from 30 to 60 km. The surroundings must come from the exact search or be looked up (8).
- One table per kind of day, direction and ticket. Weekday minutes on a Sunday were clearly worse (84 instead of 90%, tried with border stops).
- My own search with 3 minutes per change, not the page's times.
- The mix at the start was fitted with exact times from the start to every second table station. That is preparation: 800 searches in the other direction would supply it for all starts; not done here.
- An estimate must look like one and must not name a best place.

**Not a German solution: Sweden, Norway and across their border.** Both are long and thin with few lines. Both timetables joined as in the page, with its 23 weekday trips that run through. 800 stations for both together (488 in Sweden), 53 places judged, 12,000 tiles per country, tiles over 60 km away:

| Table only, no search | 200 stations | 400 | **800** | Worst place (800) | One colour for everything |
|---|---|---|---|---|---|
| inside Sweden | 88% | 91% | **92%** | 75% | 27% |
| inside Norway | 86% | 87% | **88%** | 79% | 41% |
| across the border | 90% | 92% | **93%** | 56% | 32% |

- Table for both: 197 KB. At most one shade off: 99.8% in Sweden and across, 98.6% in Norway.
- **The border costs nothing**, and each country may choose its stations alone: 91.5% either way. So a country can be added without touching the others; only the times between their stations are new.
- Weaker than Germany in the worst places. Norway stays at 91% even with the exact times to the stations known, so there one station per tile is not enough; why was not looked into (boats and rare buses are my guess).
- **The big limit up there:** only 66% of the pairs in Sweden, 55% in Norway and 38% across have a trip within 24 hours at every departure. Only these were estimated and judged. The page counts an hour without a trip as 24 hours; that would have to be learnt as well.
- 7 of 60 places were left out, as hardly anything can be reached from them all day.
- One border, one kind of day. Three countries at once were not tried.

**The picture on the way: which main station does a home hang on?** (for the launch collection)

![Which main station does your home hang on?](earth-weather/catchment/which-main-station.png)

- All 1.6 million tiles, 109 stations called "Hbf" or "Hauptbahnhof" with trains, at least 15 km apart. Each tile goes to the one its times keep step with best, seen from 150 places all over Germany.
- **For 29 of 100 residents, and 43 of 100 tiles, it is not the nearest one.**
- For about a quarter of the tiles a second station is as good within a minute (counted in a first version with 140 stations), so the borders are soft. Patches under 40 km² are smoothed, 3% of the land.
- Limits stand in the picture: a town whose station has another name (Göttingen) has no field of its own.
- Data: only DELFI, Zensus 2022 and OpenStreetMap, named in the picture.
- No use for the map itself. Medical imaging 5e shows something related for one starting place.

**Proposal:** for the regions session, as one more candidate for the first picture: no search and no second timetable. The next step would be the page's own times.

Programs: `earth-weather/catchment/` (`basins.py`, `gate.py`, `table.py`, `lists.py`; two countries: `join.py`, `pick.py`, `tiles.py`, `north.py`; picture: `whose.py`, `whose_picture.py`), searches with `border-stops/obs.c`.

## 27. A first warning that says how sure it is (works per tile, fails per picture)

**Principle.** An early warning goes out after the first few seconds with its own margin of error, and is corrected as more stations report ([2008](https://doi.org/10.1785/0120060159), abstract; the full text was refused by a robot check).

**Here.** For each tile one stored number: how far the estimate of 19 is usually off, in percent. With the distance to the next change of colour this gives a promise: "this colour is right with 93%".

| Promised | Truly right | Share of the tiles |
|---|---|---|
| 50 to 70% | 61% | 7% |
| 70 to 80% | 76% | 4% |
| 80 to 90% | 85% | 6% |
| 90 to 95% | 91% | 5% |
| 95 to 99% | 95% | 10% |
| over 99% | 99% | 67% |

- **The promise is kept, tile by tile.** Eight tiles in ten are over 90% sure, and right in 98% of cases. The doubt sits in the rest, mostly near a change of colour.
- **It does not know its bad days:** for whole pictures, promise and truth have nothing to do with each other (correlation -0.1). The worst place promised 94% and had 85%.

**Use: load the least sure regions first, and stop when the promise is good enough.** Files besides the place's own region:

| Goal | Least sure first | Nearest first | Truly right (worst place) |
|---|---|---|---|
| 95% | **2 files** | 3 files | 96% (88%) |
| 97% | **4** | 5 to 6 | 98% (91%) |
| 98% | **5** | 7 | 98 to 99% (94%) |

**Would a visitor notice?** Not the promise. They would notice that a finished-looking map needs 2 to 5 files instead of all. Since everything becomes exact in the end anyway, this only decides the order. In 20 the order hardly mattered; with a goal it saves 1 to 2 files. **Would they miss it?** No. Kept for the regions session.

Program: `earth-weather/catchment/sure.py`.

## 28. How lay people read maps of danger (reading, supports what is there)

**Read:** recommendations from the European project on flood maps ([2012](https://doi.org/10.5194/nhess-12-1701-2012), the chapters on drawing; 20 maps tested with eye tracking), the Bavarian flood map ([2009](https://doi.org/10.5194/nhess-9-563-2009), parts on use), avalanche warnings in Norway ([2018](https://doi.org/10.5194/nhess-18-2537-2018), a third, rest as a summary), an overview ([2020](https://doi.org/10.3389/fcomp.2020.00027), a quarter, rest as a summary).

| Finding | For the travel-time map |
|---|---|
| Lay people look at the middle of the map; the legend matters more to experts | Words in the map or on the tapped tile reach more people than a better legend. The card does that |
| The general public: at most 3 classes, and words or signs in the map itself so that nobody needs the legend; planners 4 to 5 | Our 15 shades are five hues for the reader. Living navigation came to the same (its 38) |
| Residents often cannot find their own home on such maps (no figure given) | Supports the first step "choose a place" instead of an empty map |
| Forecast cone of a storm: many read "outside the line = safe" | Do not draw a hard edge around "good" areas; the shades fade, which is right |
| Avalanche warning: 11 of 95 who named a misunderstood element meant the small round diagram, and could not tell whether dark or light is the dangerous side | Say which end of the scale is quick. Worth one look at the legend on a phone |
| Private users used the functions half as often as professionals (Bavaria) | Few visitors will find extra switches; what matters must be there without a press |

**Would a visitor notice?** Nothing new to notice. Nothing to build. These are maps of danger, not of travel; the transfer is mine.

**Moving the last picture on (nowcasting): already done or not needed.** Rain radar moves the last picture on for the next hour ([2019](https://doi.org/10.5194/gmd-12-1387-2019), half read).
- Another hour: the page keeps 24 values per tile, so a change of hours needs no search. Nothing to gain.
- Place moved a little: medical imaging 5 and astrophysics 1 (98% at 1 km, 96 to 98% at 3 km).
- Another day or direction: astrophysics 14.

## 29. Do the catchments hold on Sundays, when the small lines dry up? (works: the stations stay, only the table is new)

**Principle.** In dry weather a network of streams shrinks. In a small Swiss valley the water then needs 6.5 days instead of 1 to get out, nearly all of it on the slope down to the next stream and almost nothing in the stream itself ([2019](https://hess.copernicus.org/articles/23/4825/2019/), most of the text). On Sundays many small bus lines are missing. Do homes then drain through other stations, and where does the Sunday loss arise?

**Trial** (`catchment/dry.py`). The 800 stations of section 26 with a table of their own for Sunday (Monday behind it); 59 places never used, 24,000 tiles, over 60 km away, 6 to 20 h, my own search.

| First picture of a Sunday, no search | Right colour | Worst place |
|---|---|---|
| the weekday's true times shown as Sunday's | 74% | 3% |
| stations and minutes of the week, only the table from Sunday | 89% | 82% |
| stations of the week, minutes and table from Sunday | 92% | 83% |
| everything learnt anew | 93% | 84% |
| for comparison: a weekday with the weekday's table | 93% | 91% |

- **The list "tile → station" is needed only once.** For three quarters of the tiles the station of the week is as good on Sunday, within a minute. A further kind of day costs one table (for the week that was about 230 KB with 800 stations) and, if wanted, the minutes.
- **Where the Sunday loss arises:** mostly at the ends of the trip, as with the streams.

| Station to station, over 60 km | Sunday takes longer by |
|---|---|
| between the 60 busiest | 7 min |
| from any of the 800 to the 60 busiest | 13 min |
| from the 60 busiest to any of the 800 | 18 min |
| between any two of the 800 | 24 min |

- It simply adds up: 7 on the main lines, 6 for leaving a small place, 11 for getting to one, together 24.
- From a village it can be much more: from the judged places to the busiest stations 17 minutes in the middle, 41 for a quarter of them.

**Limits.**
- 7 of the 59 places have hours on Sunday from which nothing is reached within 24 hours. They were left out, and they are the driest ones, so the true loss is larger.
- Saturday, Friday and the other direction were not tried. Germany only.

**Proposal:** if the regions session takes the table of section 26, let all kinds of day share one list of stations.

**Found on the way, not tried**
- **A forecast corrected once is expected to move on in the same direction** ([five studies, 2015](https://doi.org/10.1017/s1930297500005568), abstract). For us: when estimates turn into exact times, they should not all move the same way, or people will add something to every time in their head.
- **Two forecasts that differ do not cost trust, a wrong one does** ([2020](https://doi.org/10.1175/wcas-d-19-0089.1), abstract). Speaks for showing an estimate early, as long as it is close.
- **A few watched points give the whole network, also in another situation, if they are chosen well** ([2026](https://arxiv.org/abs/2609.27968), abstract, introduction and part of the results). The same finding as here, from epidemics and food webs; chance choices were clearly worse there too.
- **Let all river cells calculate at once with slightly old values and repeat** ([2026](https://arxiv.org/abs/2612.27261), abstract, introduction, extracts). Fast on graphics cards. Not for our search: an old arrival time that is too early never corrects itself.
- **The town whose climate today is yours tomorrow** ([2019](https://doi.org/10.1371/journal.pone.0217592), abstract). Exists as "Connected like ..." in living navigation, section 10.

## 30. Has Germany a fast direction, like rock? (works as a story; nothing for the map itself)

**From earthquake research.** Waves run a few percent quicker in one direction through the upper mantle than across it. It is found by taking distance, start and goal out of the travel times and looking at what is left by direction (the "time term" method; read as search extracts only: [Buehler and Shearer 2010](https://igppweb.ucsd.edu/~shearer/mahi/PDF/2010/Buehler_JGR_2010.pdf), about 3% under the western United States).

**Carried over.** 580 places, 573 stops spread evenly over the country and 109 main stations; weekday, mean of 6 to 20 h, 40 to 600 km, only pairs whose straight line stays inside Germany.

**Found: at the same distance, north to south is quicker than east to west.**

| Distance | Slowest direction against quickest | Quickest towards |
|---|---|---|
| 40 to 150 km | 1% | none to speak of |
| 150 to 300 km | 7% | north-south |
| 300 to 600 km | 10% | north-south, leaning to the north-west |

- At 300 km (usual time 8:30 h, small places included) an east-west trip takes about 28 minutes longer than a north-south one: 19 minutes more than usual against 9 less.
- The west carries it: 10% west of 10°E, 2% east of it. In the middle of the country alone, where its long shape matters less, 4%.
- Check: made-up times without a direction, on the same pairs, give 0.02%. So the method does not invent it.
- **Region by region the picture is different**: the quickest direction follows the nearest main line, and only 4 of the 20 regions drawn point north-south.

![The quickest direction by region](earth-weather/direction/fast-direction.png)

**Would a visitor notice?** Not on the map. It is a sentence for a story or a post: "300 km north to south takes half an hour less than 300 km east to west."

**Limits.** Straight-line distance, so hills and rivers are part of the result. The country is longer than wide; the middle alone gives a smaller figure, and that is the careful one. Bars at the edge of the picture rest on few pairs and are uncertain by up to 30°. One kind of day. The cause (the old lines, the former border, the Rhine valley) was not looked into.

**Files:** `earth-weather/direction/fast.py`, `regions.py`.

## 31. A first estimate that is corrected later: rather too slow than too quick? (cheap, small effect; only if estimates are ever shown)

**From tsunami warnings.** In 2011 Japan's first message, after three minutes, was far too low, and measured waves were announced while still small; some people took it for a minor wave. Since 2013 the first message for a very large quake uses words instead of metres ([weather agency, 2013](https://www.data.jma.go.jp/eqev/data/en/tsunami/LessonsLearned_Improvements_brochure.pdf), first pages read). The German weather service asked visitors on two open days: a forecast that was too weak got the worst marks, worse than a false alarm ([Sauter and Wapler 2026](https://doi.org/10.5194/asr-23-1-2026), read). Changing a forecast costs some trust, a wrong value costs more ([Burgeno and Joslyn 2020](https://doi.org/10.1175/wcas-d-19-0074.1), abstract).

**Carried over.** For a trip, "too quick" is the bad side. So the estimate gets a small addition. Tried on the estimates across the border (`border-stops/`), 1.28 million pairs:

| Added | Right colour | Shown too quick | Shown too slow | Tiles that change later: to a quicker colour |
|---|---|---|---|---|
| nothing | 94.6% | 2.7% | 2.7% | 50 of 100 |
| 1% | 93.8% | 1.5% | 4.7% | 76 of 100 |
| 2% | 91.9% | 0.9% | 7.2% | 89 of 100 |

- With 1% more, promises that are too good nearly halve, for 0.8 points of accuracy, and three of four later corrections are good news.
- With trips under 6 hours it costs more: 89.1% becomes 86.5%.

**Would a visitor notice?** Hardly: 1 or 2 tiles in 100, for a moment. Worth one line of code if estimates are shown anyway, not worth a change of plan. **In words:** as long as a value is an estimate, the card could say "about 5 hours", and the minutes only once they are exact. That is a suggestion, not tried on people.

**Also read, nothing to build**

| Finding | For the travel-time map |
|---|---|
| Chance of rain: most people know the number and not what it refers to. Only one in five of 1,004 Germans knew it ([survey 2020](https://www.mpg.de/14847266/), summary); naming what it refers to helps ([2015](https://doi.org/10.1080/13669877.2014.983945), abstract), and so does saying the opposite too ([2008](https://doi.org/10.1175/2008bams2509.1), abstract) | "On average" needs its "of what" beside it. The page says it: "over the departures within an hour, waiting included" |
| Showing uncertainty on a map lowers trust in it; little uncertainty changes nothing (161 people, [2026](https://arxiv.org/abs/2602.00248), main parts read) | No hatching or blur for estimated tiles when 95 of 100 are right |
| Mountain forecast: coloured signs beside the text made people see the danger, and they read the text no less (128 people, [2026](https://arxiv.org/abs/2604.25818), read) | Supports a short card with details below |
| Filling in between two radar pictures: moving along the flow beats plain blending by up to 20% ([2022](https://arxiv.org/abs/2203.01277), summary) | Not needed: every hour is calculated |

**Files:** `earth-weather/careful/careful.py`.

## 32. A place as stripes (works as a picture; a suggestion for a post or the card)

**From climate research.** The warming stripes show a century as a row of colours, without numbers, and everybody knows them.

**Carried over.** All residents of Germany stand in a row, the nearest in time first, each in the colour the map gives their home. The width of a colour is the share of residents. One stripe per place, in the colours the visitor has just learnt.

![Nineteen German cities as stripes](earth-weather/stripes/germany.png)

- Seen at a glance: Frankfurt and Hanover are in the middle of everything (half of all residents within 4:03 and 4:10 h), Berlin has most people within an hour (4.8%) and still needs 5:54 h for half of them, Görlitz 8:53 h.

**All 22 countries and regions of the page alike:** the capital's main station against the residents of its own country (South Tyrol and Trentino: Bolzano).

![The capitals of the live countries as stripes](earth-weather/stripes/lands.png)

- Half of the residents are reached from Amsterdam and Brussels after about 1:45 h, from Tallinn 2:28 h, London 2:55 h, Prague 3:03 h, Paris 4:50 h, Oslo 5:09 h, Berlin 5:54 h, Bucharest 9:23 h (trains only). The picture is sorted by the name of the country, so that nobody reads it as a ranking: small countries are quick largely because they are small.
- **Seven countries carry a star** (France, Iceland, Latvia, Romania, Slovakia, Slovenia, Spain): many or all buses are missing in their timetables, so the truth is quicker. Brown means that at least one of 21 departures finds no way within 24 hours: 23% of the residents in Iceland, 9% in Norway.
- **Before a post goes out:** the source lines of the second picture have to stay on it (they hold what the licences ask for; the full list is in `earth-weather/stripes/lands-sources.txt`), and the Slovenian timetable is under a share-alike licence (CC BY-SA 4.0). Whether that reaches a picture like this was not settled; without Slovenia the question is gone, or the picture itself is given out under that licence.
- **Which edition:** the lists of the live page (`docs/page/`) and the files they name. A first version used the older page at the root, with older timetables and residents that were an estimate from one source. That moved Tallinn most: 0:36 h then, 2:28 h with the census. A picture like this stands or falls with the residents.
- **With words, not without.** A test with 315 people found that bare stripes added no knowledge; with years and temperatures beside them, 53 of 100 judged the past temperature rightly, against 26 without ([Dawson and others 2025](https://pmc.ncbi.nlm.nih.gov/articles/PMC12857600/), first third read, rest as a summary). So "a quarter, half, three quarters" stand below.

**Related:** the growth chart of medical imaging (5o there) shows the same numbers as a line between bands and is better for exact reading; its table agrees with mine within about 20 minutes for Frankfurt, Göttingen and Berlin. New here is only the form.

**Would a visitor notice?** As a picture to share, probably; on the map nobody would miss it. **In the page** it needs no search, only the residents per tile, which the card already uses. Not built.

**Limits.** Weekday, mean of 6 to 20 h, from one platform or stop of each main station, each country with its own timetable alone, so no shortcuts through a neighbour. Residents outside Germany are an estimate. The dark red and the pale violet next to each other look like a break in quality; that is the map's own scale.

**Dropped:** finding a home from a few travel times, as an earthquake is found from arrival times. The session on epidemics (4 there) has it.

**Files:** `earth-weather/stripes/lands.py` (calculates, with `border-stops/obs.c`, 75 seconds), `draw_lands.py`, `look.py`.

## 33. When does Germany hang together? (works as a picture and a story; nothing for the map itself)

**From network physics.** Percolation asks at which point many small pieces suddenly become one: grains of sand that let water through, or streets. For Britain, joining street corners that lie close together first gives cities, then regions, and Scotland comes last ([Arcaute and others 2016](https://arxiv.org/abs/1504.08318), most pages read; for Europe by distance, [Raimbault 2019](https://arxiv.org/abs/1903.07141), most pages read).

**Carried over.** Two places are joined when the trip between them by public transport takes no longer than so many minutes. Then the limit goes up, minute by minute.

![Germany in pieces at 30, 40 and 46 minutes](earth-weather/islands/islands.png)

- **30 minutes:** islands around the cities. **40:** the west and south are one piece. **46: two large pieces are left, 58.5 million people in the west and 11.3 million in the east.** At 48 they join.
- **The calculation knows no states.** Still, only 1.1% of the western piece live in the east (mostly around Magdeburg), and nobody in the eastern piece lives in the west.
- **Another grid says the same** (areas of 8 km instead of 6, moved by 3 km): 60.6 million (0.5% from the east) and 12.1 million (all from the east), joined at 50.5 minutes by the railway over the Franconian Forest. So the split holds; the exact minute depends on the grid.
- **It is not only empty land.** Joined by straight distance instead, with thinly settled areas left out step by step, the last large piece to join is Berlin with its surroundings alone (six of seven steps; in the seventh, with all areas, a western piece). The rest of the east belongs to the west before that.
- **On Sundays the split is another one:** Hamburg joins Berlin at 46 minutes, and this northeast joins the rest at 53. Fewer places take part at all: 14% of the residents live in pieces under 10,000 people at 55 minutes, against 5% on weekdays.

**Do building works make the split? Checked on 24 December 2026: no, but they lie right on it.**

| Stretch | January 2027 | Before or normally | With the normal trains put in |
|---|---|---|---|
| Stendal to Rathenow (line Berlin to Hanover) | buses, 40 or 66 minutes. Oebisfelde to Wustermark has no trains [until 15 October 2027](https://lehrte-berlin.deutschebahn.com/verkehrskonzept/regionalverkehr.html) | [one train an hour, small stations every two hours](https://www.vbb.de/fahrinformation/zug-um-zug-mehr-schiene/rb34), until 30 May 2025; planned later: every hour | 50.4 minutes. That is later than the 47.4 at which the pieces join anyway; the same with trains that stop everywhere every hour |
| Güsen to Wusterwitz (Magdeburg to Berlin) | a train every hour, 48.5 minutes | [every hour](https://www.vbb.de/fahrinformation/zug-um-zug-mehr-schiene/re1/) | nothing to change |
| Halle to Sangerhausen (towards Göttingen) | closed from Angersdorf to Blankenheim [until 29 January 2027](https://www.deutschebahn.com/de/presse/presse-regional/pr-leipzig-de/aktuell/presseinformationen/DB-passt-Bauablauf-auf-der-Strecke-Halle-Eichenberg-an-14049890) | one train an hour (search result only) | not put in. The next stretch, Sangerhausen to Leinefelde, has its trains and needs 48.9 minutes, so the pieces cannot join there earlier |

- **The last links** at 6 km: Gnetsch to Zörbig 47.4 minutes (bus, once an hour; trains between Köthen and Halle run beside it), Güsen to Wusterwitz 48.5, Leinefelde to Mühlhausen 51.5, Aken to Dessau 52.5, Büchen to Schwanheide 54.1. One search each for works around Köthen and in northern Thuringia found nothing else for January; that is no proof.
- **So the split at 46 minutes stays, but by a small margin.** Several links wait only 1 to 5 minutes above it. In the grid of 8 km the join could move from 50.5 to 48.9 minutes with normal trains at Halle, and then Hamburg (49.5) would join last, not the east.
- **What a post may say:** at 46 minutes there are two pieces, west and east. **Not:** the exact minute, nor that the border is the very last seam in every calculation.
- Long-distance trains were not put in: Berlin to Stendal alone takes over half an hour, and with the wait it is above these minutes.

**Already known here:** trips across the former border take about 9 minutes longer than like ones beside it (living navigation 35), and 20% longer than the distance explains (hidden borders). New is that the border appears by itself, without being asked for.

**Would a visitor notice?** On the map nobody would miss it. As a picture for a post or a newspaper it may be the strongest one of this branch: one sentence, three maps. A suggestion for the owner. The subject is delicate; the picture says how long trips take, not why.

**Limits.** From the busiest stop of one area to that of another, so no way from the front door. Mean of 21 departures from 6 to 20 h and of both directions; a trip of more than 4 hours counts as 4 hours. One quick link is enough to join two pieces. 0.3% of the residents have no stop in their area. Germany only, trains and buses through neighbouring countries included. One timetable, January 2027; ferries missing in it (see missing ferries) leave gaps at the lower Elbe and Weser.

**Files:** `earth-weather/islands/`: `nodes.py`, `near.c` with `run.sh` (35 minutes on four cores), `join.py`, `draw.py`; checks `state.py`, `share.py`, `distance.py`; building works `seam.py` (the last links) and `works.py` (puts trains in; search only the nodes near them).

## 34. How many vehicles apart are two people in Germany? (works as a story and picture; one hint for the map)

**From network physics.** "Six degrees of separation": in many networks a few steps lead from anyone to anyone. For public transport it has been counted between stops within cities: 3.1 on average in Berlin, 4.8 in Hamburg, without a timetable ([von Ferber and others 2006](https://arxiv.org/abs/physics/0608125), read in full; review of [2026](https://arxiv.org/abs/2603.21130), parts). I found no count for the residents of a whole country with a real timetable, after a short search only.

**Trial.** 240 random residents set out on a weekday at 8:00 to 3,000 other random residents, from the stops around the one home to those around the other.

![Pairs of residents by number of vehicles](earth-weather/separation/separation.png)

- **3 or 4 vehicles for three pairs out of four; 5 are enough for 96%.** The mean is 3.6. Only 1 pair in 100 has a direct ride.
- **The quickest trip uses more: 4.8 vehicles on average.**
- **One change fewer is often cheap.** Whoever accepts a trip up to 10% longer needs 4.3 vehicles and loses 6 minutes on average (360 to 366). Up to 25% longer: 3.9 vehicles, 23 minutes. As few as possible at any price: 3.6 vehicles, 89 minutes.
- Other random residents (240 and 3,000) give the same means to 0.01 vehicles. Setting out at 14:00: 3.7 and 4.6, but only 89% arrive within the day.

**Dropped:** a map of the mean number of vehicles by place. With three residents per square of 16 km it shows chance more than places.

**Would a visitor notice?** The sentence "5 vehicles are enough for almost everybody" is a story for a post. For the map: its quickest trips have more changes than people may like, but trips with fewer changes are, on average, only a little longer. So the colours would hardly change for people who avoid changes. That is a guess from the means; the colours were not counted.

**Limits.** One departure for each pair, so the wait for the first ride counts. 3 minutes for each change, a missed connection is not counted. Up to 30 minutes on foot at each end, or to the nearest stop. 1% of the pairs do not arrive within 24 hours and are left out of the means. A train that goes on under a new number counts as one vehicle where the timetable says so. Stops in Germany only.

**Files:** `earth-weather/separation/`: `pick.py`, `rides.c` (one minute on four cores), `count.py`, `draw.py`.

## 35. When does the evening end? Germany seen at night (works as a picture and a story; a suggestion for a post)

**From climate maps.** Köppen did not draw his zones by the yearly mean but by its course and by what can still grow with it ([history of climate classification 1991](https://doi.org/10.1080/02723646.1991.10642430), abstract). For public transport the course of the day is what counts: a home can be well connected at noon and cut off at ten in the evening.

**Question.** You leave the nearest city in the evening. Up to which hour is the way home at most 30 minutes longer than by day?

![Germany by the hour at which the way home gets long](earth-weather/evening/evening.png)

| Still quick, Mon-Thu | Share of residents |
|---|---|
| until midnight | 58% |
| until 23:00 | 16% |
| until 22:00 | 9% |
| until 21:00 | 6% |
| until 20:00 at most, or over 3 hours by day | 11% |

- **Four in ten residents lose the evening before midnight, one in ten by 20:00.** The bright lines are the railways: beside them the evening is long, between them it is dark.
- **Distance does not explain it all.** Of the homes 60 to 90 minutes from the city by day, 39% stay quick until midnight, while for 13% the way gets long from 21:00 or earlier. That is what someone looking for a home does not see in an average.
- **Sundays are hardly different** (61% until midnight).
- **The line of 30 minutes matters a little:** with 20 minutes 52% stay quick until midnight, with 60 minutes 66%.

**Checked** with a second program that shares no code with the map's engine (plain search, another edition of the timetable, own estimate of the walks), 4,000 homes drawn by residents: by day 1 minute apart in the middle; the same hour for 81%, at most one hour apart for 92%; 56% against 58% until midnight.

**A trap on the way:** some islands shone brightly, because their way takes so long by day that the evening is no longer. Therefore homes over 3 hours away by day count as dark (2.5% of the residents).

**Limits.** On-call buses without a fixed timetable are missing, so some dark villages may have a ride. Cities abroad are left out (Basel, Strasbourg, Salzburg). January 2027 with its building works. The city is the quickest in each hour, so it can change during the evening. The list of cities: [105 with at least 80,000 residents](https://de.wikipedia.org/wiki/Liste_der_Gro%C3%9F-_und_Mittelst%C3%A4dte_in_Deutschland), end of 2025.

**Difference to what exists:** section 10 asks when the last bus arrives nearby, wherever it comes from. Medical imaging has the sentence "Home late in the evening takes over 5 hours longer" for one place in the card. New here is the whole country in one picture.

**Would a visitor notice it, and miss it?** As a picture, yes: everybody looks for their own village. On the map the parts of the day already show it for a chosen place.

**Files:** `earth-weather/evening/`: `cities.py`, `nearest_city.c` (with the map's engine, 3 seconds per city), `night.py`, `draw.py`; check `second.c`, `compare.py`.

**Also looked at in this round, nothing new for the map:**

| Direction | Read | What came of it |
|---|---|---|
| Finding a quake from few stations | 24 titles, about 15 abstracts, among them [criteria for accuracy 2004](https://doi.org/10.1111/j.1365-246X.2004.02070.x) | Three times to the minute leave about 450 residents. The epidemics note (4) has the same figure; calculated again here with another program and another draw, it holds. Three cities far apart around the country locate best, neighbours worst, as with seismic stations |
| How forecasters speak about uncertainty, and when they say nothing | about 20 abstracts, among them [a survey in the USA 2008](https://doi.org/10.1175/2008WAF2007088.1), [Italy 2014](https://doi.org/10.1002/met.1480), [Norway 2014](https://doi.org/10.1175/WCAS-D-12-00054.1), [weather apps 2016](https://doi.org/10.1002/met.1589) | People add a margin of their own to a single number, without being told. Supports the plain average on the map; rounding and spread are treated in the notes on reading and perception |

## More transfers from this round, not tried

- **Few answers are enough, if they are about what people noticed.** The American page "Did you feel it?" turns simple questions into a strength; ten answers from one spot scatter by only a quarter of a step ([2011](https://www.annalsofgeophysics.eu/index.php/annals/article/view/5354), parts read). For us: "does this match your trip?" for known trips. It would need a place to collect answers, which the site does not have.
- **Large shapes last longer than small ones.** Rain forecasts for the next hours split the picture by size and trust each size for a different time ([2019](https://gmd.copernicus.org/articles/12/4185/2019/), first part read). For us: when the start moves a little, the far map stays and only the near one changes; the prepared surroundings (8) already use that.
- **Novices look at their home town first, experts at the legend** ([eye tracking on five weather maps, 34 people, 2019](https://doi.org/10.3390/ijgi8060256), first third read, rest in summary). Hidden legends and menus were missed. Speaks for a legend that is always open.
- **The seven-day forecast** was understood better with fewer days and with times instead of chances ([2020](https://doi.org/10.1175/wcas-d-20-0086.1), abstract, 885 people). For us: fewer figures on the card.
- **Are fronts needed at all?** A British article doubts it, now that everybody gets the values for the own place ([2016](https://doi.org/10.1002/wea.2741), abstract). Fits section 7: no use proven for lines where the time jumps.

**Rough map first, warnings, packing**
- **Which border stop matters most?** As in choosing weather stations: keep only the few stops the estimate leans on. Could make the file smaller still.
- **Say how sure the estimate is, region by region:** from how badly the border stops of this place fit the patterns learnt.
- **Exact where it counts, rough elsewhere:** a guaranteed largest error by storing the few tiles that miss it separately (from [EBCC](https://arxiv.org/abs/2510.22265), about half of the text read). Fits the weights above.
- **A small average error hides a flat map:** judge every packed file also by its worst place and by the differences between neighbours (warning from the same field).
- **Shortest message first:** a survey with 2,000 people in Switzerland ([2021](https://doi.org/10.5194/ems2021-102), abstract, results not in it) tests which part of a warning acts within seconds: number, consequence, advice or level. The page's short lines could be tested like that with a handful of people.

## Searched

English, Chinese and Japanese: travel-time tables and their compression, swapping source and station, choosing representatives, correcting a cheap model with few expensive runs, coarse inner loops in weather analysis, how many bits of a weather field are real. In Chinese, a summary of a paper on packing travel-time tables with a guaranteed error was found, but its page did not open. In Japanese, nothing usable on these questions.

## Map of the reading (second round, continued)

"Text" = the parts on the method were read in the paper itself; "abstract" = only that; "list" = seen in search results only.

| Branch | Looked at | What it gave |
|---|---|---|
| Patterns in climate data | review 2007 (abstract), sparse sensors 2017 (text), cheap and expensive runs mixed when learning patterns [2026](https://arxiv.org/abs/2605.29213) (text) | **1d.** The last one saves on the preparing runs; ours take minutes, so not needed |
| Tsunami and earthquake warning | digital twin 2025 (text), Japanese scenario bank 2019 (abstract), adding up prepared backward runs in a Japanese thesis [2019](https://doi.org/10.15083/0002003021) (abstract), Loomis 1979 (list) | **1d**, the swap of ends |
| Travel times inside the earth | factored eikonal equation [2016](https://arxiv.org/abs/1607.00973) (abstract) and later ones (list) | Multiply a simple base time instead of adding to it: a small gain in 1d |
| Compressed big tables | Japan 2011 (abstract), HierX 2026 (text), tables in blocks [2025](https://doi.org/10.1093/gji/ggaf230) (abstract) | Near exactly, far in summary. Open: a table in blocks by distance instead of one set of patterns |
| Updating a forecast without a new run | [2026](https://arxiv.org/abs/2609.12274), [2025](https://arxiv.org/abs/2511.12620) (abstracts) | Tried as "shift the estimate by the finished places": worse |
| Fine maps from coarse ones | overview by search (list) | The fixed correction per tile in 1d |
| Fine models inside coarse ones | overview 1999, Europe 1995 (abstracts), "Big Brother" experiment 2002 (list) | Nesting in 1d: exact near, patterns far |
| Finer grid only where needed | the classic of 1989 (abstract), 1984 (list) | Same thought as nesting; the page already has regions |
| Seismic noise | 14 titles (list) | Two stations that hear the same noise give the travel time between them. We can calculate it directly; nothing to carry over |
| Backwards runs (adjoints) | 9 titles (list) | Known here as the search in the opposite direction |
| Few members for many | 15 titles (list), a representative choice of climate years [2026](https://arxiv.org/abs/2605.15958) (list) | Already in 1 |
| Reading large climate archives | 12 titles (list) | Compression with a guaranteed error; belongs to the storage session |
| Tides | regularised harmonics 2022 (list) | Few constants per place and one shared clock: tried for the parts of the day, weak |
| Earthquake early warning, Japan | locating quakes [2007](https://doi.org/10.3124/segj.60.399) (abstract) | A station that has *not* felt anything yet is information too. For us: a tile not reached yet has a lower limit. No use found |
| Drifting buoys: travel times over the sea | [2021](https://arxiv.org/abs/2002.07774) (main pages) | Repeats the calculation on turned hexagon grids and averages, because the grid itself shifts the times. We have a correction per tile for that; not tried |
| Sea provinces cut by the currents | [2014](https://arxiv.org/abs/1407.6920) (main pages) | Regions cut where little flows across. The regions session already cuts the timetable that way, with regions of similar size, which this method does not promise |
| Coarse and local bases together | 13 titles, one abstract | Tested in 1d, no gain |
| Tables of seismic travel times | 12 titles (list) | Neural networks in place of tables; the thought behind them (start time times a correction) is already in 1d |
| Ice models | 15 titles (list) | Learned substitutes and few-basis models as in 1d; nothing new |
| Fire, lava, landslides | 15 titles (list) | Learned substitutes for slow models; nothing beyond 1d |
| Chinese and Japanese, patterns for fast estimates | 10 titles and abstracts | Off the subject; the index covers these journals badly |
| Similar past weather (analogues) | 13 titles (list) | Same as 3 (yesterday's forecast), which failed |
| One set of patterns for several climates | 14 titles (list) | Sharing the tile side between days in 1d |
| Extra measurements where they matter | review [2016](https://doi.org/10.1175/bams-d-14-00259.1) (abstract): gain on average below 10% | A warning not to expect much from placing control tiles cleverly |
| Cheap model corrected by few expensive runs | review [2016](https://arxiv.org/abs/1609.07196) and new ones (list) | Already in 1 |
| Rivers | fast routing 2026, two papers (list) | Nothing yet |
| Wording of warnings, reading weather maps, finer grids, felt reports, moving points | 8 papers, see 16 to 18 and the list after them | **16** (film), a rule for the day out (17), finer grids dropped (18) |
| Filling a field from a few measuring points | 17 titles (list), three papers of 2026 read, see 19 | **19**, the border stops |
| Packing with a guaranteed error | [EBCC](https://arxiv.org/abs/2510.22265) (about half of the text), 5 titles (list) | Rounding and packing the weights of 19; one transfer not tried |
| Wording of warnings, second look | two abstracts; two papers could not be opened | Nothing to test without people |
| Where to measure next | 169 titles counted, 8 read as abstracts | **20**: most region files need not be loaded |
| Climate twins, climate velocity | 28 titles, abstracts | Both exist already in living navigation (10 and 22); nothing new |
| Constant delay of a measuring station | 8 abstracts | "Which street is quicker, whatever the goal": the same question was dropped in living navigation 22; not tried |
| Networks that change with time (buses, flights) | 22 titles, 10 abstracts; the Helsinki paper refused the full text | Nothing new for the page: best, mean and worst time per pair are known measures |
| Where to put few measuring stations | 1 paper (main parts), 53 titles counted, 23 seen as abstracts | **22**: patterns chosen by the tiles; well placed stops were no better than random ones |
| Reach with limited waiting | 1 abstract | **23**: the edge lies below 5 minutes; nothing to build |
| How forecasts and their doubt are understood | 64 titles counted, 5 read as abstracts; one full text refused by a robot check | **25**: both ends or nothing |
| Warnings that name the effect | 114 titles counted, 5 abstracts | **24**: one sentence instead of a switch |
| Networks with cancelled trips, snow, strikes | 119 titles counted, 10 seen | **24**: 3, 10 and 30% |
| Sharp borders (fronts, house prices at a border) | 309 titles counted, 10 seen | No new trial; answered in 25 |
| River basins, rivers without a gauge | 76 titles counted, 14 seen, 3 abstracts | **26**: a home drains through one station |
| Flood and avalanche maps for lay people | 73 titles counted, 10 seen, 4 read in part | **28**: supports what is there |
| Early warning from the first seconds | 38 titles counted, 8 seen, 1 abstract; full text refused by a robot check | **27** |
| Moving the last radar picture on | 247 titles counted, 8 seen, 2 read in part | **28**: done by others or not needed |
| Rivers in dry and wet times, flood waves meeting | stream network 2019 (most of the text), German confluences [2020](https://hess.copernicus.org/articles/24/1633/2020/), Thames width function [1992](https://doi.org/10.1080/02626669209492561) (abstracts) | **29** |
| Climate networks, watched points | 6 titles and abstracts, 2026 (part of the text) | 29, supports 26 |
| Climate twins shown to lay people | 8 titles and abstracts | Already in living navigation 10 |
| Epicentre from the order of arrival | [1981](https://doi.org/10.1785/bssa0710020541) (title only), 7 abstracts | Nothing for the map |
| Uncertainty in words, corrected warnings | 12 (4 read, rest abstracts or summaries) | Sections 30 and 31; one good story, one small rule |
| Percolation: when pieces become one | 14 titles, 2 read for the most part (2016, 2019), time scales of networks [2026](https://arxiv.org/abs/2606.21696) (parts) | **33** |
| Several forecasts in one picture | [2026](https://osf.io/preprints/psyarxiv/w6q7u) (parts; two tests with 500 people each) | Many average in their heads, but many simply pick one, above all when the forecasts differ much. Two times side by side need a word on which one counts |
| Quicker programs in weather and seismic models | 14 titles (list) | Shorter numbers and order in memory: both tried by other sessions |
| Few steps between any two points of a network | 24 titles, 1 read in full, 1 in parts | **34** |
| The few links that carry all shortest ways | 13 titles (list) | Leaving out what nobody needs: exact twins are 0.06% of the rides, and other sessions had already found covered trips to be too few |
| How far a quake is felt; rock that is quicker in one direction | 38 titles (lists) | Nothing beyond sections 9 and 30 |
| Climate zones, few stations, words for uncertainty | about 60 titles, 40 abstracts | Section 35: one picture; the other two were there already |
| Rain in the next hours | 17 titles (list) | Nearly all learnt networks; nothing to carry over yet |
| Showing uncertainty | hurricane cone 2007, 2015, 2020 (abstracts) | An estimate is easily misread; see 1d |
| Chinese | travel-time tables (OpenAlex, titles and abstracts) | One hit, an unrelated warning program |

**Open:** patterns that move (extended and rotated), Chinese and Japanese journals beyond OpenAlex.

## Running it

Needs the folder written by `trials/search/export_inputs.mjs` (branch `claude/research-search`) as `in/`, `places.txt` with the tile numbers of the list, and the three C programs compiled from the project folder with `trials/search/inputs.h` on the include path. `run.sh KIND DIRECTION` makes the full comparison (kind 0 to 3; 0 to, 1 from); `plan.py` holds the method; `many_draws.py` reads the output of `sample.c`; `combo.c` and `combo.py` belong to 1b, `night_later.py` to 2. `inputs2.h` is the search session's `inputs.h` with switches for D-Ticket only (`DT`) and the limit into tomorrow (`TOM`). `prepared-surroundings/` belongs to 8 (first trial: `clusters.js` for the times, then `packet.py`, `packet2.py`; the latter needs the files of section 5. Second: `collect.js` for the times of an area, `judge.py`, `share.py` (fewer starts), `coarse_counts.py` and `price.py` (all countries), `check.js` (reads them with the page's code), `see.js` (times and pictures in the browser); `build.js` is the build step, which also replaces the first version's packing program). `wind-roses/` belongs to 9 and uses the times of `collect.js`. `fronts/` belongs to 7. `two-scenarios/` belongs to 6: `hours.js` (times by hour from the trial page), `range.py`, `scenarios.py`, `lastday.py`. `leftover/` belongs to 5: `get.js` (times from the trial page), `leftover.py`, `picture.py`. `regions/` belongs to 1c: `places.py`, `bands.c` (every place once per direction), `plan.py` (choice, colours, and `plan.json` for the browser), `timing.js` (seconds, on the trial page's folder), `few_controls.py`, `no_connection.py`, `swap.py`; `WORK` names the work folder, `TRIAL` the trial page's folder. The scripts are trial code, as they were run. `patterns/` belongs to 1d: `cells.mjs`, `pop.mjs` (cells, residents), `rows.c` and `searches.sh` (the searches), `fit.py` (the method), `same_test.py` (trial 1; needs the published file of living navigation as `hub.bin`), `file_size.py` (trial 2), `offsets.py`, `mixed.py`, `multiplied.py`, `parts_of_day.py`, `nested.py`, `two_levels.py`, `other_day.py` with `searches_day.sh` (for D-Ticket after `ticket.py`, with the folders changed), `speed.mjs`, `countries.py` (trial 3). The draws of places and tiles were typed by hand and are not in a file.
