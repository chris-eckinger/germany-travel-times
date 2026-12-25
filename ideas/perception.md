# Ideas from what people notice: waiting, stage magic, kitchens, sound compression

Working note, 23 December 2026. `SPEC.md` ranks above it. Nothing here is on the published page; three ideas are trials in the page's code on this branch, off by default. Programs: `perception/`.

## In short

| | Idea | Kind | Trial | State |
|---|---|---|---|---|
| 1 | **The kitchen starts before the order:** calculate while the visitor is still choosing | method | first colours after 0.8 s instead of 3.9 s; in the new page 0.1 to 0.2 s instead of 2.6 to 2.9 s | works, trial in the page's code on this branch (section 6) |
| 2 | **Serve the whole table at once:** calculate a list together and show a region only when all its places are in | inspiration, became a method | whole view after 2.2 to 2.9 s instead of 4.6 to 5.6 s, same travel times. In the new page, 3 places a search: 12 places 15.8 instead of 22.6 s | works, trial in the page's code on this branch (section 6b) |
| 6 | **Switch without a blank:** the other direction is ready before it is asked for and appears in one picture | method | 0.06 to 0.09 s instead of 2.9 to 3.3 s, three places 0.12 s, same values | decided for everyone by the owner; patches/other-direction.patch for 30e45236 |
| 8 | **Wait only for what the dish needs:** a region of the map waits only for the stations its tiles walk to (section 6b) | method | Frankfurt, first colours 1.2 to 1.3 s instead of 1.5 to 1.6 s; same values | in the page's code on this branch, always on |
| 9 | **Laid out before the guests come:** the station list and the kept searches are opened while nobody waits (section 6b) | method | first colours 1.1 to 1.4 s instead of 1.5 to 1.8 s | in the page's code on this branch, always on |
| 3 | **An estimate looks like an estimate, and is corrected once** | rule from the sources | not tried with people | trial "Estimate first" built: 49 places striped after 2 to 3 s, exact after 15 to 16 s; 95% already in the final colour |
| 4 | **Colour only what is already certain** (sound compression) | method | almost nothing is certain early | failed |
| 7 | **Start with the region already on the workbench** (workshops: avoid refitting) | method | about 4%, near the noise | too little |
| 10 | **The bar, not the metronome:** say whether a journey repeats every hour (section 8) | inspiration, became a measure | stops with the same average time and number of journeys differ widely: "always at :52" or no pattern | suggestion for the owner |
| 11 | **Tuning:** judge differences as ratios (section 9) | inspiration, became a measure | the colour scale already fits; "Where is it quicker than here?" is too coarse within 30 minutes of the place | small patch ready |
| 12 | **The spectator completes the picture:** with the filter on, an unfinished map looked finished (section 10) | inspiration, found a fault | two greys nearly alike, about 11 s on a slow line | small patch ready |
| 13 | **The same for lists:** the heading says how many places the map already counts (section 11) | inspiration, found a gap | at phone size nothing says that the map shows 2 of 6 places; it is then about an hour off | small patch ready |
| 14 | **A dish sent back:** a list nobody wants any more is no longer prepared (section 12) | inspiration, found a waste | one place after a long list that was broken off: first colours after 4 to 5 s instead of 16 to 29 | patch ready |
| 15 | **"Too perfect":** is a single minute worth showing? (section 13) | inspiration, became a measure | next-door tiles differ by about 3 minutes, so rounding would hide what matters | leave as it is; one small wording suggestion |
| 16 | **The upbeat:** a press shows at once (section 14) | inspiration, found a fault | taps were lost when the map finished under the finger; a pressed look answers after about 0.02 s instead of 0.4 to 1.1 s in 46 of 64 presses | two small patches ready |
| 17 | **The false solution:** "let's meet in the middle" (section 15) | inspiration, became a measure | even the best tile around the middle costs 41 to 54 minutes more per person than the best place | nothing to build; an example of what the map is for |
| 18 | **The false cadence:** the page says "finished" too early after the map was moved (section 16) | inspiration, found a fault | up to 6.8 s "at rest" with unfinished tiles; with one more call 0 s in 12 moves | patch ready |
| 19 | **The filled pause:** the map is ready, the page goes on calculating out of view (section 17) | inspiration, found a waste | on a phone 22 of 54 MB are loaded after the view is finished; the page says "Calculating" for 6 to 34 s more | wording ready as a patch; loading less is a suggestion |
| 20 | **A true reason:** the page says "Calculating" while it is loading (section 18) | inspiration, found a fault | on a slow line 38 of 42 s before the first colours are loading, the bar stands at 50% | "Loading timetables · 12 MB so far" ready as a patch |
| 21 | **Back at the same bar:** after a reload the view and the open card are gone (section 19) | inspiration, found a gap | from zoom 11.5 with a card back to the overview at 7.1; with the patch the same view and card | ready as a patch, visible, needs a yes |
| 22 | **The force:** does the preset "Mon-Thu" choose for the visitor? (section 20) | inspiration, became a measure | up to two hours away Sunday takes 2 to 5 minutes longer in the middle; over 30 minutes for 4% or fewer | nothing to build |
| 23 | **The exchanged card:** another place of the same name (section 21) | inspiration, found a fault | without the address search 30 stations and 98,787 stops are hidden behind a namesake; Lens in France could not be found | ready as a patch, rare case |
| 24 | **Playing together without a conductor:** do the parallel helpers finish together? (section 22) | inspiration, became a measure | the last helper ends 0.02 to 0.22 s after the first, in 8 maps | nothing to build |
| 25 | **The queue:** is the first place served first? (section 23) | inspiration, found a fault | nobody is overtaken; but the legend says "To your places" 0.8 to 2.4 s before every region holds all places | ready as a patch, 3 lines |
| 26 | **Did anything change?** What a press on "Sunday" leaves to be seen (section 24) | inspiration, became a measure | 22 to 42% of the tiles get another shade, nearly all slower | nothing to build; supports the outline from before |
| 27 | **The long rest:** the bar stands still at 0% while a long list is prepared (section 25) | inspiration, found a fault | still for 27 of 58 s (46 places, laptop), 40 of 73 s (phone) | moving bar ready as a patch, one line |
| 28 | **The silence in the middle of the phrase:** with one place the bar stands at 50% (section 26) | inspiration, found a fault | on a slow line 31 of 37 s, while the map fills steadily | moving bar ready as a patch, one line; a true share was dropped |
| 29 | **The own area first:** with one place, the region around it comes before the middle of the view (section 27) | method | own area after 1.4 to 2.4 instead of 2.7 to 4.3 s, on a slow line 8 to 14 instead of 15 to 19 s; same values, same end | ready as a patch, three lines |
| 30 | **The exchanged choice:** a copied link silently drops changed parts of the day (section 28) | inspiration, found a fault | the receiver sees times that differ by an hour or more on half of the tiles, and nobody is told | two notes ready as a patch |
| 31 | **Two tables, one order book:** a list saved in one tab vanishes when anything is pressed in another (section 29) | inspiration, found a fault | list lost for good, without a word; with the repair it stays | ready as a patch |
| 32 | **The changed programme:** who comes back after an update is told once that times have changed (section 30) | inspiration | with the next update 24 to 31% of points in Germany change by ten minutes or more, without a word; the note is right in 12 of 12 cases | suggestion for the owner, built as a trial |
| 33 | **A steady beat:** does the same press always take equally long (section 31) | inspiration, a check | laptop 3.6 to 4.4 s after the first place; coming back is quick, on a phone for up to nine places | nothing to build |
| 34 | **The note nobody plays:** does the map show times no trip takes (section 32) | inspiration, a check | up to 8 h at most 4% of points have hardly any departure near the time shown; over 8 h 12 to 17% | nothing to build |
| 35 | **The walk nobody sees:** the card says when a trip ends with hours on foot (section 33) | asked for by the lead | the walks found give the map's times in 1,440 of 1,440 hours; no new data; with the limit chosen, 1½ h, the line shows at 31% of spots by area | built as a trial |
| 36 | **The card answers at once:** "about 2 h 05" from the large tile, then the exact time (section 34) | method, from what draws the eye | first number after 0.03 s instead of 0.6 to 1.2 s; "Add as place" slides 18 instead of 73 pixels | built as a trial |
| 37 | **The view first for every place,** then the rest (section 35) | method, found through the pace of the bar | with several places the view is finished a quarter to two fifths sooner (2 places on phone size 12.0 instead of 20.4 s); more memory on phones | built as a trial |
| 38 | **A bar that counts what is coloured** (section 35) | method, from research on waiting | with the row above it stands still for about 1 s at most instead of 9 to 11 s | built as a trial |
| 39 | **An uneven beat:** does the map stutter while the page calculates? (section 36) | inspiration, a check | no; the map also fills while it is dragged, 95% after 3.5 instead of 2.4 s | nothing to build |
| 40 | **How much faster is noticeably faster?** (section 37) | method, from hearing tempo | under about a fifth hardly anybody notices; most trials here are far above | rule of thumb for choosing |
| 41 | **Hear the map** (section 38) | built, trial `hear`, three versions | the travel time is counted: plucks for 6 hours, hours, quarters; a program tells every time from the sound alone; no person has tried it | the owner chooses a version |
| 5 | **Fewer, larger beats** (conductor) | inspiration | no difference | dropped |

All times: cloud computer with 4 cores, browser without a window, files from the same computer. So no real network, no phone, no visitors. How something *feels* was not measured anywhere here.

## 1. The kitchen starts before the order

**Principle.** A good kitchen puts the water on when the guests sit down, not when they order. A magician does the trick before the audience starts watching for it.

**Sources**
- [ForeCache](https://datavis.cs.columbia.edu/files/papers/forecache.pdf) (2016, relevant parts read): map-like browsing of large data, 18 people. 82% of the next requests were guessed; 19.5 ms when guessed, 984 ms when not.
- [Kuhn and Martinez 2012](https://pmc.ncbi.nlm.nih.gov/articles/PMC3252563), excerpt only: magicians separate the method in time from the effect.
- [Guide to the keystroke-level model](https://www.cs.umd.edu/~golbeck/INST631/KSM.pdf), read in part: pointing takes about 1.1 s, a click 0.2 s, a thought 0.6 to 1.35 s. My 2.65 s for reading the result and pressing ＋ is the sum of the upper values, not a measurement.

**Here.** With no places kept, the page starts no engine before the first place is added. In the trial it starts when the search field is touched, and calculates the first search result while the visitor reads it. Nothing is shown before ＋ is pressed. A right guess is taken over, a wrong one dropped.

**Trial,** published page, Germany only, 3 runs each. Seconds from pressing ＋ to the first colours, which here were also the finished ones:

| | First place (Kassel) | Second place (Leipzig) |
|---|---|---|
| as now | 3.86 to 3.91 | 2.51 to 2.68 |
| early start, pressed at once | 2.24 to 2.43 | 2.50 to 2.63 |
| pressed after 1 s | 1.29 to 1.34 | 1.37 to 1.45 |
| pressed after 2.65 s | 0.79 to 0.83 | 0.97 to 1.08 |

- The checksum over all tile values was the same with and without.
- Wrong guess (second result taken after 1 s): 3.59, 3.72 and 4.43 s, against 4.02 to 4.11 s now.
- In the new search by region (14 countries), a wrong guess stopped after 0.1 to 1 s made the next search at most about 0.15 s slower.

**The same from a tap on the map** was measured by another session ([living things, section 4](https://github.com/chris-eckinger/germany-travel-times/blob/claude/ideas-living-navigation/ideas/living-navigation.md)): first place 5.0 instead of 6.3 s, later ones 2.9 instead of 4.3 s, when "Add" is pressed 1.5 s after the tap.

**Where the comparison breaks down.** A kitchen knows its menu; we guess one place of many. How often the first result is the right one is unknown. A guess also costs battery and data, so the trial does not guess on phones.

## 2. Serve the whole table at once

**Principle.** A kitchen times its dishes so that a table eats together. One plate after the other is quicker for the first guest and worse for the table.

**Sources**
- [Dining study with 1,907 people](https://www.bayes.citystgeorges.ac.uk/news-and-events/news/2025/june/research-reveals-why-receiving-food-before-others-is-a-source-of-discomfort-for-social-diners) (2025, summary of the university's report only): people are uneasy when served before the others.
- [Serving the dishes of a table together in a Japanese family restaurant](https://cir.nii.ac.jp/crid/1390282763022313600?lang=en), abstract only: the gain depended strongly on the orders.

**Here.** For a list, the average of the places that happen to be finished looks like a result but answers another question. Adding five places one by one on the published page (Kassel, Leipzig, Hamburg, Stuttgart, Cologne; 1,619,098 tiles):

| Places in | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|
| Tiles already in their final colour | 52% | 46% | 39% | 75% | 100% |

A tile changes its colour 1.8 times on average, and the third picture is worse than the first.

**Trial.** The new search can already take a list together (`places` in `regionsearch.js`), region by region. The page in `web/regionmap.js` of the branch `claude/always-on-tiles` still sends one search per place. The same five places, 14 countries, seconds until the search has handed over everything the view needs:

| View | Runs | One after the other | Together | Together: first region ready for all five |
|---|---|---|---|---|
| Germany | 4 | 5.0 to 5.6 | 2.5 to 2.9 | 1.0 to 1.2 (2 runs) |
| Hessen | 2 | 4.8 and 5.1 | 2.5 and 2.6 | 1.1 and 1.3 |
| Frankfurt | 2 | 4.6 and 4.7 | 2.2 and 2.5 | 0.8 and 1.1 |

**Same travel times:** compared for all 2,741,325 pairs of place and station, none differs. The joint search returns 0.3% more entries; they are never the best choice.

**Not measured:** the step from stations to tiles, painting, and memory with many places. The joint search works from 4 places up; below that the program searches them one by one.

**Where the comparison breaks down.** Whoever adds places one by one wants to see each at once. This is for lists that arrive as a whole: kept places on opening, a shared link, a changed day or direction.

## 3. An estimate looks like an estimate, and is corrected once

Two other sessions found quick estimates that are right for most tiles ([genetics and web search](https://github.com/chris-eckinger/germany-travel-times/blob/claude/ideas-genetics-search/ideas/genetics-search.md), [living things](https://github.com/chris-eckinger/germany-travel-times/blob/claude/ideas-living-navigation/ideas/living-navigation.md)) and asked how to replace them by the exact values.

**What the sources say**
- Slow, gradual changes often go unnoticed: [David and others 2006](https://orbi.uliege.be/bitstream/2268/18653/1/David%20et%20al.pdf), excerpt only, and Simons, Franconeri and Reimer 2000, excerpt only.
- Things that appear suddenly draw the eye, changes of colour less clearly: [Yantis 1993](https://doi.org/10.1037/0096-1523.19.3.676), abstract only.
- Early pictures can mislead: people take patterns for real that later vanish ([Badam and others](https://cs.au.dk/~elm/pdf/insightsfeed.pdf), excerpt only).
- Visible work makes waiting acceptable: [Buell and Norton 2011](https://doi.org/10.1287/mnsc.1110.1376), read in part. With the work shown, 62 to 63% preferred the service with a wait over an instant one; without it 42% and 23%.

**What I conclude (a proposal, not tested with people)**
1. The estimate is visibly unfinished, for instance paler or in coarser cells, and a short line says "Estimate, exact values follow". No minutes on tapping a tile before they are exact.
2. Exact values replace it region by region, once, never through half-finished averages.
3. The soft fade is there to keep the picture calm, not to hide the correction. The change from pale to full colour stays visible. A fade so slow that nobody notices would be the magician's use, and against the rule that the page never deceives.

**Built as a trial, "Estimate first" (off by default, lists above 12 places, 6 on phones).** The estimate comes from the [weather session](https://github.com/chris-eckinger/germany-travel-times/blob/claude/ideas-earth-weather/ideas/earth-weather.md) (idea 1d, `web/estimate.js`, 8 MB of files in `web/estimate/`, only loaded with the trial on). `web/estimatefirst.js` ties it to the map.
- Estimated tiles have the colour of their estimate under pale stripes. The legend says "striped: estimate, exact times follow", on phones too.
- The card says "about 3 h 30 (estimate)", rounded to 5 or 15 minutes, and that the exact time is being calculated. This departs from point 1 above: the task allows minutes on tapping if "about" stands with them.
- An estimate is held apart from the values. The filter, "Compare with here" and the places' own times cannot use it.
- A list that shares at least 80% of its weight with the one on the map keeps its picture. A choice of mine, not measured.
- Tiles without an estimate stay grey. So do regions outside the 14 countries of the estimate until they are exact. At first southern Sweden stood there in solid brown, an average over the first few places. Solid colours now always mean finished, and the card shows no such part average either.

Pictures of the built-in list "ESN Germany" (49 places): [stripes, laptop](perception/stripes-laptop.jpg), [half replaced, laptop](perception/half-laptop.jpg), [exact, laptop](perception/exact-laptop.jpg), [stripes, phone size](perception/stripes-phone.jpg).

**Figures.** One run each, exact times from the new long lists by regions. Seconds:

| | stripes everywhere | first regions exact | all exact | estimated tiles already in the final colour | memory |
|---|---|---|---|---|---|
| 25 places, Germany, laptop | 1.4 | 5.7 | 11.1 | 94.3% | 2.1 GB |
| the same, trial off | – | 5.7 | 11.1 | – | 1.9 GB |
| 25 places, Germany, phone size | 0.9 | 6.1 | 12.5 | 93.6% | 1.5 GB |
| the same, trial off | – | 6.0 | 12.2 | – | 1.4 GB |
| 49 places, Germany, laptop | 3.0 | 7.5 | 15.5 | 94.8% | 1.9 GB |
| the same, trial off | – | 7.4 | 15.2 | – | 2.0 GB |
| 49 places, Germany, phone size | 1.9 | 5.8 | 15.1 | 94.8% | 1.5 GB |
| the same, trial off | – | 5.5 | 14.9 | – | 1.5 GB |
| 25 places, Frankfurt close up, laptop | 1.1 | 7.4 | 9.8 | 90.8% | 2.1 GB |

- Every estimated tile was at most one colour step off. With 25 places the estimate is 2 to 3 minutes too fast in the middle.
- The exact values are the same with and without the trial (25 and 49 places).
- With 25 places every region changed once, from stripes to exact, and none went back. Not counted with 49.
- With the 49 places the page also moves the map, and this test browser redraws the street map without a graphics card. That costs about a second before the stripes.

**Slowed phone size** (Germany in view, one run each). Only the page itself was slowed four times. The browser does not slow the workers, which do the searching, so a slow phone will need longer than this:

| places | trial | stripes everywhere | first regions exact | all exact | memory |
|---|---|---|---|---|---|
| 1 | off / on | – (no estimate for short lists) | 1.3 / 1.4 | 2.9 / 3.1 | 1.1 / 1.2 GB |
| 12 | off | – | 4.3 | 8.6 | 1.4 GB |
| 12 | on | 2.1 | 4.4 | 8.9 | 1.5 GB |
| 49 | off | – | 7.5 | 19.4 | 1.4 GB |
| 49 | on | 3.9 | 8.0 | 20.5 | 1.4 GB |

**On a slow line.** All figures above are with files from the same computer. With the browser's network brake the first version lost its purpose: the ESN list needs 2.2 MB of estimate files, of each place's file (28 KB) about 70 bytes are used, and the street map loads 2.5 MB at the same time. Repacked by `perception/repack-estimate.py` without changing a number: small files for the places, asked for first (0.35 MB for the ESN list), and the rest in 16 bundles of neighbouring regions, the middle of the view first. Opening the menu of lists already loads the bundles. Seconds from picking the list to the first stripes / to stripes over the whole view, laptop size, two runs each:

| brake set to | before | repacked | repacked, menu open for 1.5 s |
|---|---|---|---|
| none (1,000 Mbit/s) | 2.6 to 2.8 / 3.0 to 3.3 | 3.6 / 3.9 to 4.1 | 2.8 to 3.5 / 3.3 to 3.9 |
| 10 Mbit/s | 7.9 to 8.0 / 8.2 to 8.3 | 4.6 to 4.7 / 7.7 | 3.6 / 3.8 |
| 3 Mbit/s | 27.8 / 28.2 | 10.6 to 10.7 / 19.2 to 20.3 | 16.4 / 16.5 |

- The brake let through only about a third of what it was set to, and it slows only the page, not the workers. So these are comparisons, not forecasts.
- One file per region instead of bundles: the whole view took longer (7.9 s without a brake). All regions in one file: no gain on a slow line (8.3 and 28.9 s).

**Long lists: which search?** The same 25 places on a laptop with the older joint search (section 6b): 29.3 s and 2.2 GB, against 11.8 s and 1.9 GB with the long lists by regions, same values. With 49 places 46.2 s against 15.5 to 16.2 s. So the joint search is not needed above 12 places.

**Not there or not tested.** The estimate knows only Monday to Thursday, all connections and the usual hours, and only lists whose places all lie in its 14 countries; otherwise the page is as without the trial. No file for D-Ticket yet. A tile without any connection can get a time until the exact one comes (0.01% of the tiles for one place, by the weather session's count). A real phone and people were not tried. The full site check (`checks/site/site_check.js`) does not run on the page by regions, with or without this trial: it calls a function the page no longer has.

## 4. Failed: colour only what is already certain

**Principle.** Sound compression leaves out what the ear cannot hear anyway ([Johnston 1988](https://ee.columbia.edu/%7Edpwe/papers/Johns88-audiocoding.pdf), excerpt only). Here: a tile may be painted as soon as its colour can no longer change, even if its minutes still can.

**Trial.** From the surroundings of the place alone, each tile got a slowest and a fastest possible value. Where both have the same colour, it is final.
- Berlin, whole country in view: 0.0% of the tiles certain. Berlin, close: 1.3% (11.5% of the residents). Frankfurt, close: 0.9% (6.0%).
- Close up they came only 0.03 s earlier.
- None of the 1,004 tiles painted early was wrong. But 178 tiles lay outside their bounds as I counted them, which I could not explain. The bounds are not proven.

**Where the comparison breaks down.** In sound, loud covers quiet everywhere. Here the first seconds know only the surroundings, and everything beyond stays open until the long-distance trains are in.

## 5. Dropped

- **Painting in fewer beats** (every 0.08, 0.3, 1 or 5 s): finished after 3.3 to 3.8 s without a clear order; there are only 2 to 4 coloured paints anyway.
- **A progress bar that feels shorter.** The studies contradict each other: speeding-up bars felt shortest in [one](https://jps.ecnu.edu.cn/CN/Y2014/V37/I2/289) (Chinese, abstract), steady ones as quick as speeding-up ones in [another](https://arxiv.org/abs/2211.13909). A bar that lies about its pace would also be against the rule.
- **Something to do while waiting.** Mixed evidence; the waits are becoming too short for it.

- **How evenly the departures lie over the day** (rhythms drawn on a circle). Uneven gaps make the average wait longer, and the map's average already contains the wait. Nothing new to show.
- **A map one can hear.** Already built as a trial page in `ideas/medical-imaging.md` (5k).
- **The coda: how does the day end?** The last good way home is already worked out, to the minute, in `ideas/fair-division.md`.

## 6. Switch without a blank

**Principle.** If two pictures follow each other without a gap, the eye jumps to what is different. Put a short blank between them, and even large differences go unnoticed.

**Sources**
- Rensink, O'Regan and Clark 1997 ([summary by the author](https://www.cs.ubc.ca/~rensink/flicker/), search excerpts only): with a blank of 0.08 s between two pictures, some changes took over 20 s to find. Without it "the change was immediately apparent", as [a later study](https://doi.org/10.3389/fpsyg.2015.01109) (PubMed, full text read; its own subjects were pigeons, with the same effect) sums it up.
- Josephs, Drew and Wolfe 2015, "Shuffling your way out of change blindness", excerpts only: switching between two photos in the same spot found differences about 6 s faster than side by side.
- Drew and others 2015, "Image toggling saves time in mammography", excerpts only: radiologists were much faster with switching, equally accurate, but only when the two pictures lined up well. Two views of our map line up exactly.
- Against: Fish, Goldsberry and Battersby 2011, abstract only: on animated maps, soft transitions helped more than hard cuts. That was a film of many steps, not a switch between two pictures.

**Here.** A change of direction, day or ticket clears all colours in the new page, so the visitor sees grey for seconds: the blank of the experiments. A view that is worked out already appears at once.

**Trial, now part of the page's code on this branch** (`web/ahead.js`, `prepare` in `web/regionmap.js`; `#trials=1&ahead=on`, off by default). One mechanism for this idea and for idea 1, in a fixed order: what the visitor asked for, then the tapped tile or first search suggestion, then the other direction of up to 3 places (first 5). A new wish or a drag of the map stops it. It is off on phones, with data saving, on mobile or slow connections and on a battery below a third. A prepared search that nobody asks for is not kept in the browser.

Published trial data, 14 countries, Mon-Thu, headless Chromium, 4 cores. "As now" is commit 89b5fed. "Add" is pressed 1.5 s after the tap or the suggestion. One to three runs each:

| from the click to | as now | worked ahead |
|---|---|---|
| tapped tile, "Add": first colours | 1.2 s | 0.1 s |
| the same: complete | 2.7 to 2.9 s | 1.1 to 1.5 s |
| the same after tapping a wrong tile first: complete | 2.6 s | 1.6 to 1.7 s |
| "Add" only 0.5 s after the tap: complete | 3.2 s | 3.2 s |
| first search suggestion, "+": first colours | 2.6 to 2.9 s | 0.1 to 0.2 s |
| the same: complete | 3.4 to 3.8 s | 2.3 to 2.9 s |
| other direction, 1 place: complete | 2.9 to 3.3 s | 0.06 to 0.09 s |
| other direction, 5 places: complete | 15.3 s | 0.16 s |

- Some of these runs were made on the commit before (1ca4d68), which searches the same way.
- As now, a switch of direction is grey first. Worked ahead, it is one picture.
- The checksum of all values in view after the switch was the same with and without, for 1 and 5 places. After a tap, five sample tiles were the same.
- Between the two directions 31 to 38% of the tiles fall into another full hour (18% near Kassel), so there is something to see.
- Adding a place while something was being prepared was not slower: 2.4 instead of 2.7 s with 5 places, one run each.
- **Cost: memory.** Peak with 1 place 0.1 to 0.3 GB more; with 5 places 3.1 instead of 2.5 GB, too much. Hence the limit of 3: 2.26 and 2.31 instead of 2.04 and 2.15 GB. What was prepared and never asked for goes first, only the latest three such places stay.
- The check of kept searches (`checks/site/kept_region_map_check.js`) passes with the trial's code in place, trial off. The full site check was not run.

**A fault found on the way.** A tile worker sends the tiles of a region once. When it needed them for a place's walks before the page had asked, the page threw them away, and that region stayed empty with the view never complete. It showed in the trial with a search suggestion; on the page without the trial I could not bring it about. The tiles are now kept (`receive` in `web/regionmap.js`).

**Where the comparison breaks down.** In the experiments people looked for one change in a photo; here a third of the map changes. That visitors understand more by it was not tested. Other days and D-Ticket are not covered: they need other timetable files, and the trial data has only Mon-Thu, all connections.

### For everyone (24 December)

`patches/other-direction.patch`, made for 4ddf1dd8, puts this into the page, not as a trial. The work begins 1 s after the map is complete, or 2.5 s after the last action. Any key, wheel or touch stops it at once, except the press on "from/to" itself. A computer prepares up to three places, a phone one.

**It does not begin** with data saving, on a mobile or slow line, with a battery below a third that is not charging, with 4 GB of memory or less, with more places than that, in a hidden tab, while two maps are compared, while a trial shows itself, or while the card has questions of its own (`aside.js`). A phone prepares only if the browser tells its memory, a wifi connection and its battery. iPhones do not tell, so nothing changes there.

Measured with the published trial data, the whole of Germany in view, Chromium, on 7eed0417 before and after. One run each:

| | before | after |
|---|---|---|
| laptop size, one place, press until complete | 7.1 s | 0.13 s |
| phone size, one place, press until complete | 6.2 s | 0.09 s |
| phone size, most memory while waiting | 879 MB | 910 MB |
| phone size, memory at rest | 669 MB | 704 MB |
| phone size, most memory overall | 904 MB | 917 MB |
| phone size, computing before the press | 11.3 s | 21.5 s |

Three runs each on b76d6155, on a calmer machine: laptop 4.5 to 4.9 s before, 0.10 to 0.12 s after; phone 4.2 to 4.5 s before, 0.04 to 0.05 s after. Three places at laptop size there, one run: 13.8 s before, 0.12 s after, with 1,726 instead of 1,607 MB at the peak.

**The price:** about 10 s more computing for every map somebody looks at long enough, also if they never press. A second place added in the very moment of the preparation took about 0.5 to 1 s longer than without it; another day took the same time.

**Checked** with the new `checks/site/ahead_check.js`: every brake, the stop by any action, every value in view the same as on a page that prepared nothing, 36 random changes on 30e45236 without a wrong value or an unfinished map, the four days of the trial "week" on the card. Late walks, kept searches and "week" pass as before. `stopped_search_check.js` has one failed line ("most clicks came while tiles were under way") without the patch as well; no value differs. `way_back_check.js` broke off at its first step on 7eed0417, with and without the patch; not run again. `two_tabs_check.js` did not finish here on 0db21335, with and without. Not tried: a real phone, Firefox, Safari.

**On 847d6d21, with the harp in the page:** every check passes, laptop 16 and phone 15, with 14 and 16 random changes. The page had gained longer change times and the week for lists meanwhile: what is prepared now has the change times of the map, and nothing is prepared while the card asks for the week. `way_back_check.js` (both sizes) and `week_list_check.js` (laptop, two spots, Friday) pass with it.

**On 4ddf1dd8:** the card now makes one more search with longer changes for the last trip. It goes together with what is prepared: the answer comes, and a press on "to" or "from", after it or in the middle of it, shows the same values as a page that prepared nothing. This and a map with longer change times are new in the check: laptop 19, phone 18, all pass. `last_trip_check.js` names the same last trips with and without the patch (three pairs, there and back), and `hear_check.js` passes too.

Two things in the check were wrong and are corrected. "Now" follows the clock, so two pages asked before and after a change of hour gave different values, and the check called that a wrong map. And the four days now stand behind "More", which the check has to press.

## 6b. The whole table in the page, and a waste found on the way

**A waste.** The page put a place's station times together about nine times over, once for each neighbouring region of tiles, and copied them each time, all on its own thread. Results of the search queued up behind that. Now each tile worker gets them once. Five places over Germany, one after the other: 14.2 and 14.6 s before, 8.8 to 10.8 s after. One place: 3.5 s before, 3.4 s after. No value differs. This is not a trial but a change of its own, commit "a place's station times go to each worker once".

**Laid out before the guests come.** After the first click of a visit, about 0.9 s passed before any search began. More than half of it went into two small files and the tables made from them: each step waited for the page's thread, which was painting the map. They are now fetched once the map stands (`readyForPlaces` in `web/regionmap.js`), about 33 KB and no engine. First place of a visit, Germany in view: first colours after 1.14 to 1.40 s (15 runs) instead of 1.53 to 1.83 s (3 runs), complete after 2.4 to 2.9 s instead of 2.8 to 3.1 s, same values. The check of kept searches passes. This browser paints without a graphics card, so on a real computer the gain is probably smaller. Not a trial but a change of its own. Asking for the place's walks at the same time as for its kept search gained nothing, and one run of three never finished; dropped.

**Wait only for what the dish needs.** Found while testing an order by gain per effort (section 7). A region of tiles waited until all stations of its own region and all neighbours were searched, 5 to 9 search regions on average, depending on the view. Its walks reach stations in only 2 to 4 of them. Now it waits for those alone, and the workers get the times of only the stations that are walked to, each once. A change of its own, not a trial; same values in every case, the check of kept searches passes, also in phone size and slowed four times.

| one place, 4 runs each | before | after |
|---|---|---|
| Hessen: a quarter of the view coloured | 2.2 to 2.6 s | 1.3 to 1.6 s |
| Frankfurt: first colours | 1.5 to 1.6 s | 1.2 to 1.3 s |
| Germany: a quarter / complete | 2.1 to 2.6 / 2.6 to 3.1 s | 2.2 to 2.6 / 2.6 to 2.9 s, no difference |
| Phone-sized window at Frankfurt, not slowed (2 runs): first colours / complete | 1.28, 1.30 / 1.8, 1.9 s | 0.92, 0.96 / 1.4, 1.5 s |
| station times sent to the workers, Germany | 239 MB | 59 MB |

- Peak memory: 1 place 1.35 to 1.38 instead of 1.46 to 1.56 GB; 5 places together 1.9 instead of 2.3 to 2.4 GB; 12 places together 2.1 to 2.2 instead of 2.6 to 2.7 GB.
- 12 places, 3 a search: 14.5 and 14.6 instead of 15.6 and 16.6 s. 5 places one after the other: no difference.
- The very first colours in the Germany view come about 0.15 s later, but then cover more: before, the first picture held under 1% of the tiles.

**Trial "together"** (`#trials=1&together=on`, off by default). Several places are searched in one go (idea 2), and a region shows once all of that search are in. From the click to the complete picture, headless Chromium, 4 cores:

| places, view | one after the other | together, up to 3 a search | peak memory |
|---|---|---|---|
| 2, Germany | 4.6, 4.8 s | 4.2, 4.2 s | 1.95 -> 1.97 GB |
| 5, Germany | 8.8, 8.9 s | 7.3, 7.5 s | 2.2 -> 2.35 GB |
| 5, Frankfurt | 9.7 s | 7.1 s | 2.0 -> 2.2 GB |
| 12, Germany | 22.6 s | 15.8, 16.0 s | 2.4 -> 2.5 GB |
| 5, phone-sized window | 10.4 s | 7.9 s | 1.5 -> 1.7 GB |

- The checksum of all values in view was the same in every case. A single place takes the same path as before.
- Each region changes its colours 1.3 times instead of 5 (5 places, Germany), and 1.8 instead of 12 (12 places).
- The first colours come later: after 2.0 to 2.2 s instead of 1.6 s (5 places). The early ones as now are those of one place alone, not of the list. With the change below: 2 places 1.5 to 1.7 s, 3 places 1.8 to 2.0 s, each region then shown at once with all of them.
- **Failed: a quicker first region.** Sharing the shared table's search among the helpers, and also the first region's places: no gain beyond the scatter (2 and 3 places, 3 runs each).
- **Larger searches are faster but take too much memory.** 12 places in one search: 11.2 s, but 4.3 GB. Six: 12.8 s, 3.8 GB. Four: 14.1 and 15.7 s, 3.3 GB. After the change above (one run each): twelve 9.2 s and 3.8 GB, six 12.6 s and 3.1 GB, four 13.7 s and 2.6 GB. So larger groups may become possible on computers with much memory; the setting stays at 3.
- **Long lists, whole Germany, laptop size:** 25 places complete after 29.8 and 33.3 s with 3 places a search, 39.7 and 42.6 s one by one (two runs each, same values); peak 2.3 instead of 2.0 to 2.1 GB; a region changes its colours about 6 times instead of 25. 40 places with 3 a search: 53 s and 2.6 GB (one run, no comparison). So joining saves about a quarter, but half a minute stays too long to look at nothing final: the marked estimate from a few places has to come first. That part is not built.
- **Failed: less memory for larger searches.** Tried with 12 places, one run each. Packing each region's times as soon as they are complete: 14.8 s and 6.7 GB, because the packing work waits behind the busy tile workers and holds copies. With a brake on top, so that the search waits while much is on its way: 18.3 s and 4.6 GB. The raw times of one region are needed until its neighbours are in, so little can be let go early. The search itself also grows, from about 240 to 670 MB.
- Not done: long lists (from about 25), where an estimate should come first; a real phone.

## 7. Too little: start with the region already on the workbench

**Principle.** Workshops order jobs so that machines are refitted as rarely as possible ([survey by Allahverdi and others 2008](https://datadriving.github.io/pdf/2008-EJOR-A%20survey%20of%20scheduling%20problems%20with%20setup%20times%20or%20costs.pdf), abstract only).

**Trial.** Each helper of the search starts with the region it still holds from the last place. 32 searches, 14 countries: 0.99 instead of 1.03 s on average, same results, scatter as large as the gain.

**Also too little: most map per second of work first.** Smith's rule for a single machine puts jobs in the order of weight per time ([Correa and Schulz 2005](https://doi.org/10.1287/moor.1050.0158) on jobs that depend on each other, abstract only). Worked out from measured times per search region for five views: between 5% sooner and 6% later for the average tile. With the shorter waits of section 6b: 13% sooner to 1% later, at most 0.07 s. Not built: that is less than one repaint of the map here.

## 8. The bar, not the metronome: does the journey repeat every hour?

**Where it comes from.** Music research measures rhythms drawn on a circle. In [Milne and Herff 2020](https://doi.org/10.1016/j.cognition.2020.104233) (first part of the full text read, 177 people, 1,252 rhythms), even spacing did **not** make a rhythm easier to recognise. Rail research found something similar by itself ([Wardman and others 2004](https://doi.org/10.1016/j.ijtm.2004.04.002), main parts of the full text read): passengers value departures at the same minutes every hour, and their forecasts give even gaps only a small extra effect. Their one estimate from real demand, about 12% more travel for a timetable that repeats perfectly, is weak (t = 1.8). So what counts is the bar that comes back, not the even beat.

**What the map leaves out.** It shows an average that includes waiting. Two places with the same average can be "always at :52" or "look it up every time".

**Trial.** All journeys worth taking from every stop to one place in Frankfurt, weekday, leaving from 6:00 to 20:00. The measure: the share of departures that have a partner at the same minute (give or take one) an hour earlier or later; the same with two hours; the better of the two. 1 = repeats perfectly. By chance: the same number of departures in each hour, at random minutes.

| average time | stops with 8 journeys or more: middle value | by chance |
|---|---|---|
| under 1 h | 0.88 | 0.25 |
| 1 to 2 h | 0.74 | 0.15 |
| 2 to 3 h | 0.74 | 0.12 |
| 3 to 5 h | 0.61 | 0.09 |
| 5 to 10 h | 0.40 | 0.08 |

- **It says something that time and number of journeys do not.** Among 278,250 stops, grouped by like time (10 minutes) and like number of journeys, the middle 80% of a group still spread over 0.47 (by chance 0.13).
- **Up to 3 hours away** (38,780 stops with 8 journeys or more): 18% repeat almost perfectly (0.9 or more), 14% hardly (under 0.5). Of the first, 17% do so only every second hour.
- **Two real stops, 14 journeys each.** One leaves at 6:52, 7:52, 8:52 and so on until 19:52. The other at 6:08, 7:28, 7:34, 8:37, 10:10, 11:23, 13:14, 13:41 and so on.

**What it could become (a suggestion for the owner, nothing built):** one line for a tapped tile, "every hour at :52" or "14 journeys, no fixed minutes". The numbers are already in the page once a place is calculated, so nothing more has to be loaded. As a colour of its own it would be a second map to understand; I would not start with that.

**Limits.** One place, one direction, a weekday. Counted at stops; for a tile the walk to the stop comes on top, and several stops may be in reach. Stops are not weighted by residents. That people would use the line has not been tried.

## 9. Tuning: are the colour steps intervals or minutes?

**Where it comes from.** The ear hears ratios: an octave is always a doubling, however high the note. In a route choice experiment on a computer ([González Ramírez and others 2020](https://doi.org/10.1016/j.tbs.2020.06.011), abstract, 496 people, 5,535 choices) travellers judged differences in time as shares, not in minutes; on average they were indifferent below 31%. Used in `fair-division.md` for meeting places, here for the colours.

**The map is well tuned already.** Each border of the scale is 1.2 to 1.5 times the one before (15 to 30 minutes: 2 times). Nothing to change.

**"Where is it quicker than here?" counts minutes.** Within 10 minutes is "about the same", wherever "here" is. Trial with real values, to one place in Frankfurt and one in Göttingen, only the tiles loaded for the view:

| "here" is away | share of the residents shown as "about the same" whose time differs by more than 31% (Frankfurt / Göttingen) |
|---|---|
| 15 min | 53% / 54% |
| 20 min | 36% / 36% |
| 30 min | 17% / 18% |
| 45 min or more | 0% |

**Repair** (`perception/patches/compare-near.patch`, for 527a2ae1; the numbers under the scale change with it, the words stay): while "here" is 30 minutes away or less, let "about the same" end at 5 minutes instead of 10. Further out leave it as it is: from a spot 3 hours away, 43 to 46% of the residents in coloured tiles (up to twice the time plus an hour) differ by less than 31%, but half an hour a day is still half an hour to someone choosing a home.

**Limits.** The 31% come from choosing a route on a screen, not from choosing a home. Whether 5 minutes read better has not been tried with people.

## 10. A half-finished map that looks finished

**Where it comes from.** Stage magic: whoever sees the beginning completes the rest in the mind ([Binet 1894](https://fr.wikisource.org/wiki/La_Psychologie_de_la_Prestidigitation)). So: can an unfinished map be taken for the whole?

**Yes, with the filter "within ..." on.** Tiles beyond the filter and tiles not calculated yet have almost the same grey: a colour difference of 1.5 (CIE 1976, at the map's opacity; about 2.3 is usually given as just noticeable). Frankfurt within 2 hours, phone size, 4 Mbit/s, state for the launch: for about 11 seconds the way towards Fulda is missing, and on the map nothing tells it from a finished one. Only the line at the bottom says "Calculating".

![Before, with the patch, finished](perception/filter-grey.png)

Left: today, unfinished. Middle: the same moment with the patch. Right: finished.

**Repair** (`perception/patches/filter-grey.patch`, for 527a2ae1, also on top of `first-colours.patch`): while a filter is on, tiles not calculated yet get a darker, bluish grey, and a line under the colour scale names it as long as any are in view: "▪ not calculated yet." It is the line that already says "not connected yet", because the note below it is hidden at phone size ([picture](perception/filter-grey-phone.png)). Without a filter the pale grey stays, as the owner wished it. The finished map is the same, pixel for pixel.

**Limits.** One place, one size, one run each; the shade is my choice; not looked at in other browsers. How long it lasts depends on the line: on a fast one it is short.

## 11. A list: "to your places", but only two of six count

**Same question as section 10, for a list.** Six places (Frankfurt, Hamburg, München, Berlin, Köln, Leipzig), phone size, 4 Mbit/s, one run. The first place coloured the whole view after 54 s; all six were in after 107 s. In between the map is fully coloured with the average of the places finished so far. How far that is from the final value (a grid of points in view: the middle value, and the middle 80%):

| places in | minutes against the final average |
|---|---|
| 1 | +21 (-15 to +47) |
| 2 | -64 (-83 to -47) |
| 3 | -16 (-44 to +7) |
| 4 | -9 (-22 to -4) |
| 5 | 0 (0 to +22) |

The page has a sentence for it, "So far 2 of 6 places are in.", but hides it at phone size. There the heading says "To your places" and only the bottom line says "Calculating 2 of 6: → Frankfurt", which names the place being worked on, not what the map shows. (A tapped point is honest: it said "calculating…".)

**Repair** (`perception/patches/title-count.patch`, for 527a2ae1, also on top of the other patches here): the heading says "To 2 of your 6 places so far" until all are in. Tried at 20 Mbit/s: it counted from 1 to 5 and said "To your places" once the values were final. [Picture](perception/title-count.png).

**Limits.** One list, one run, Chromium. At phone size the heading takes a second line while it counts. The wording also fits the other direction ("From 1 of your 2 places so far"), the longest trip ("Longest trip to 3 of your 4 places so far") and one place ("To your places"). Not tried: laptop size, a comparison with "here" (its heading stays as it is).

## 12. A dish sent back: whoever changes their mind waits for the old order

**Picture.** A kitchen that is told "not that, the soup please" stops cooking the first dish. **On the map** it did not: whoever loads a long list (13 places or more), changes their mind and picks one place, waits until the list has been prepared. The page stopped the passes over the tiles, but not the preparation of the list in the search worker; the new place stood in line behind it.

**Repair** (`perception/patches/give-up.patch`, for b27e2551, where the helpers do one job after the other): when no long list is wanted any more, its preparation is stopped and forgotten. The jobs of a list now wait at the search and not at the helper, so none is left in a helper's queue; only the job under way still finishes. Nothing visible changes but the wait.

**Measured** (30 places, then Frankfurt; 200 Mbit/s, Chromium at phone size, a computer with 4 cores; first colours in seconds, three runs each, taken in turn). First trial: only telling the search to stop; it still finished the round it was in.

| list had run | before | first trial | with the patch |
|---|---|---|---|
| 3 s | 26.4–29.3 | 4.5–4.8 | 4.1–4.8 |
| 9 s | 21.9–23.8 | 8.4–9.5 | 4.3–4.6 |
| 15 s | 15.9–18.0 | 8.0–10.3 | 4.3–4.5 |

One place without any list before it took 5.1 to 5.5 s (an earlier page version). Laptop size, list had run 9 s, one run: 10.2 before, 3.2 with the patch. A list left alone is not slower: 37.3 and 42.0 s before, 35.8 and 37.5 with the patch.

**Right values.** At 522 points the times are the same with and without the patch: the list, two places, and another list after six quick changes; with the first trial also one place and the way back to the list. No error, nothing stuck.

**The price is small.** Whoever goes back to the list within about a second waits for its preparation again (about 43 instead of 21 s, first trial). After 5 s the old page needs 44 s as well, because at phone size it lets go of the search worker after 1.5 s of rest. At laptop size it keeps it for three minutes, so there the way back is slower for longer (not measured). Letting the old list go on quietly in the background was therefore not built.

**Limits.** Phone size is a window, not a phone. Not tried: a change from one long list to another (the first is still prepared to the end), Safari and Firefox, a slow line. Program: `perception/measure/change_of_mind.mjs`.

## 13. "Too perfect": how much is one minute worth?

**Picture.** Magicians speak of the trick that is too perfect: what looks more exact than it can be makes people doubt. **On the map:** "24 min" and "1 min quicker" sound like a measurement, though they are an average for a whole tile over many departures. Should the page round?

**From the sources.** [Pena-Marin and Wu 2019](https://doi.org/10.1002/jcpy.1117), abstract, four studies: when an estimate turns out wrong, the source is trusted less if the number was exact (417) than if it was round (400), even where the round one was further off. [Tenney and others 2007](https://doi.org/10.1111/j.1467-9280.2007.01847.x), abstract: the same for witnesses who were sure and wrong. [Schindler and Yalch 2006](https://openalex.org/W2095729955), abstract: exact numbers are taken for facts, round ones for estimates. People themselves round: 85 to 95% of the times in the Dutch travel survey are round ([Rietveld 2001](https://www.econstor.eu/bitstream/10419/85888/1/01110.pdf), abstract); in Japan often to 10 minutes, in the Netherlands and the United States to 15 ([Sato and Maruyama 2020](https://doi.org/10.1177/0361198120935435), abstract).

**Measured** (one place each, to Frankfurt and to Göttingen, about 45 by 50 km around it, version b27e2551; tiles counted alike, not by residents). How far apart are two tiles next to each other?

| time to the place | middle difference, Frankfurt / Göttingen | less than 1 min apart |
|---|---|---|
| up to 30 min | 2.7 / 2.3 min | 17 / 22% |
| 30 to 60 | 3.0 / 3.3 | 16 / 15% |
| 60 to 120 | 3.4 / 4.1 | 15 / 12% |
| 120 to 300 | 4.8 / 5.1 | 11 / 10% |

The same tile on Friday instead of Monday to Thursday: the same to the minute for most tiles, at most 3 minutes apart for 95% of them.

**What follows.** Rounding to 5 minutes would hide the usual difference between neighbours, which is what people look for when they choose a home. So **no rounding up to two hours**; beyond, the last digit says little. The page's words "on average" already mark the number as no promise. One small thing remains: a difference of 1 or 2 minutes ("1 min quicker than here") is less than the step to the next tile, so "About as quick as here" would be truer there. A suggestion, nothing built.

**Limits.** Neighbours differ because they are different spots; how much the time varies inside one tile was not measured, only that it must be of the same order. Delays are not in it. The studies are about other numbers than travel times.

## 14. The upbeat: show that a press has been felt, before its work begins

**Picture.** A conductor's upbeat comes before the note, so that everybody knows it is about to sound. Musicians time their entry by it ([Bishop and Goebl 2017](https://doi.org/10.1177/0305735617702971), abstract). **On the map:** a button should answer the finger at once, even if its result takes a while.

**How quick is quick enough?** [Kaaresoja and others 2014](https://doi.org/10.1145/2611387), abstract: visible feedback within 30 to 85 ms of the touch feels simultaneous; between 100 and 150 ms the button is rated clearly worse. [Ng and others 2012](https://doi.org/10.1145/2380116.2380174), abstract: they propose a simple reaction at once and the full picture afterwards.

**Measured** (b27e2551, Chromium at phone size, processor slowed to a quarter; from the event to the next picture, three runs, ms):

| action | as is | not slowed (one run) |
|---|---|---|
| first tap on the map | 304–424 | 88 |
| other direction | 248–304 | 112 |
| other day | 152–272 | 112–136 |
| add as place | 176–280 | 96 |
| tap while calculating | 168–216 | 136 |

These numbers are too high for a real phone in one way: this computer draws the map without a graphics chip.

**Repair 1, a real fault** (`perception/patches/steady-buttons.patch`, main.js, nothing visible): the page replaced the buttons for direction, day and ticket with new ones whenever the map was finished. A finger that was down at that moment touched a button that no longer existed, and **the tap was lost**. Tried with the mouse held down on a day while the map finished: 2 of 3 presses did nothing before, 3 of 3 work with the patch. The buttons now stay and only change their look. Five ordinary clicks in a row and the keyboard focus work as before.

**Repair 2, visible** (`perception/patches/pressed-look.patch`, one line of style): a button darkens a little while it is pressed; today nothing shows this. Laptop size, slowed to a quarter, a press of 90 ms: the first visible reaction comes after 9 to 36 ms in 46 of 64 presses, instead of 0.4 to 1.1 s. Phone browsers mark a tapped button themselves, so the gain is mostly for the mouse.

**What it does not cure.** In 16 of 64 presses the reaction still came only after 0.5 to 1 s (2 more were not recorded), mostly the first time a direction or day was chosen. After every change the page goes on working for some seconds in pieces of 0.1 to 0.4 s (slowed processor): drawing, packing results, handing out work. A press that falls into such a piece has to wait.

**Cutting the pieces smaller: tried, dropped.** The largest one in the page's own code hands the times at the stations to the workers (`profileOf` in regionmap.js; up to 0.2 s in a row, slowed processor). It copies station by station, although the stations lie next to each other in long rows: about 250 copies would do instead of 16,500. Copying whole rows gave exactly the same data (some 1,400 calls compared) and took a third less time in total (1.7 to 1.8 instead of 2.6 to 2.7 s, spread over two changes), but the longest single call hardly got shorter (45 to 55 instead of 35 to 63 ms), and that is what a tap waits for. Much of the other work is drawing the map, which this computer does without a graphics chip; how long it takes on a real device cannot be judged here. What is left for the ✕ of a place (finding the colours, painting, the filter's range) was measured by the session on games and film.

**Limits.** Slowing the processor imitates a slow phone only roughly. Not tried: a real phone, Safari, Firefox. Programs: `measure/upbeat.mjs`, `press.mjs`, `hold.mjs`.

## 15. The false solution: "let's meet in the middle"

**Picture.** A magician lets the audience think of a wrong explanation, and it keeps them from finding the right one, even after it has been shown to be impossible ([Thomas, Didierjean and Kuhn 2018](https://doi.org/10.1177/1747021817743439), abstract). Chess players go on looking at what fits their first idea while they believe they are looking for others ([Bilalić, McLeod and Gobet 2010](https://doi.org/10.1177/0963721410363571), abstract). **On the map:** the first idea for a meeting is the middle. How wrong is it?

**Trial** (`measure/obvious.py`; times from the tools of the fair-division branch, average from Monday to Thursday): groups drawn from 18 cities, everybody starting at the main station; all 153 pairs, 200 groups each of 3 to 5. Extra minutes per person against the tile with the best average, middle case (8 of 10 groups lie between):

| people | exact middle | best tile around the middle | listed city nearest the middle | best of the homes |
|---|---|---|---|---|
| 2 | 139 (70 to 249) | 41 (10 to 96) | 11 (0 to 81) | 0 (0 to 15) |
| 3 | 145 (84 to 233) | 44 (14 to 93) | 17 (0 to 61) | 2 (0 to 36) |
| 4 | 153 (87 to 246) | 54 (11 to 97) | 12 (0 to 58) | 2 (0 to 24) |
| 5 | 150 (92 to 244) | 47 (11 to 82) | 12 (0 to 35) | 4 (0 to 34) |

"Around the middle" means within 25 km of it, or of the nearest inhabited tile if the middle lies abroad.

**Result.** The middle on the paper map is a false solution: even the best tile around it costs everybody about three quarters of an hour more, and the best place lies some 90 to 135 km away. "A big city near the middle" is much better, but still over 35 to 80 minutes worse in one group of ten.

**What follows for the page: nothing to build.** The map shows the answer itself, and a mark at the middle would only plant the false solution. It is a good example for explaining what the map is for.

**Limits.** Starting at main stations flatters the homes and the cities. Only the average counts here; by the longest trip, a home is a poor meeting place. That a second area is often nearly as good is not new: section 14 of the branch on living things has it, with "Short and fair".

## 16. The false cadence: "finished", and then it goes on

**Picture.** A cadence tells the listener that a phrase is over. Untrained listeners hear it too ([Boltz 1989](https://doi.org/10.1037/0096-1523.15.4.749), abstract). Composers play with it: an evaded cadence announces the end and does not bring it ([Sears, Caplin and McAdams 2012](https://doi.org/10.1525/mp.2014.31.5.397), abstract, on how strongly each kind closes). **On the map** the bar and the status line are the cadence. Do they ever announce the end too early?

**Measured** (b27e2551, Chromium; every 50 ms: does the page say it is at rest, and is every tile in view there in its final fineness?):
- **After choosing 1, 3 or 6 places: never.** Laptop on a quick line and phone size at 4 Mbit/s.
- **After moving the map: yes.** The page knows that the view is unfinished but does not tell the status line, which hears of it only when the next piece of work comes back. Until then it goes on saying "To 1 place, Mon–Thu", without the bar, while coarse or missing tiles are on the map: 0.7 to 1.5 s in two of three laptop runs, up to 6.8 s at phone size at 4 Mbit/s.

**Repair** (`perception/patches/true-ending.patch`, one call in main.js): the status line is told when the map has moved. Phone size, 4 Mbit/s, one place, two runs each; seconds unfinished, and of these "at rest":

| move | as is | with the repair |
|---|---|---|
| small steps, all tiles there | 0 / 0 | 0 / 0 |
| larger step | 1.8 to 2.5 / 0 to 0.4 | 1.8 / 0 |
| closer | 4.9 to 5.1 / 3.9 to 4.0 | 4.9 to 5.0 / 0 |
| far away | 4.0 / 3.7 | 4.0 to 4.1 / 0 |

The map is finished just as soon as before. The bar does not flash on small steps. What people see is an existing bar and an existing sentence ("Working out the tiles in view…"), only at the right time.

**Limits.** One browser, moves by the program instead of a finger, no real phone. Programs: `measure/cadence.mjs`, `measure/ending_after_moves.mjs`.

**Looked at beside it and dropped: should an estimate lean to the long side?** Waiting less than expected pleases more than waiting longer annoys, but not when the expectation comes from outside, such as an estimate by the shop ([Caruelle and others 2023](https://doi.org/10.1016/j.jretai.2023.03.003), abstract). Ours comes from outside, and leaning on purpose would be a wrong value. Shifting the estimate by its average error was already tried by the weather session and made it worse.

## 17. The filled pause: the map is ready, the page goes on

**Picture.** Whoever says "er…" in a pause is thought to signal: I have not finished. Whether listeners take it so was in dispute ([Cook and Lalljee 1970](https://doi.org/10.1111/j.2044-8260.1970.tb00988.x), abstract, which states the question and not the answer). Silence after a proper ending is recognised sooner and feels less tense ([Margulis 2007](https://doi.org/10.1525/mp.2007.24.5.485), abstract). **On the map** it is the reverse of section 16: the view is finished, and the page goes on saying "Calculating 1 of 1".

**Measured** (with the repair of section 16, Chromium at phone size, one place, first visit, the area around Frankfurt in view):

| line | view finished | page at rest |
|---|---|---|
| 4 Mbit/s, two runs | 51 s | 85 s |
| 25 Mbit/s, three runs | 9 to 10 s | 15 s |

It is on purpose: the page goes on to the regions out of view, so that moving the map is quick later. **It also costs data.** Each file counted once, a first visit with one place loads 54 MB, 22 MB of them only after the view is finished: about 11 MB timetables and walks of regions, 6 MB names of stations, 5 MB other files. (About 4 MB of the 54 are the street map.)

**Two ways**
1. **Say it** (`perception/patches/ready-here.patch`, one line in main.js, visible, needs a yes): as soon as the view is finished, "Ready here · still calculating farther away". It fits on a phone. With three places it stood for the last second only. In one of two runs it came 0.35 s before the last tiles were painted; not looked into.
2. **Do not do it unasked on phones** (not built): stop after the regions the view needs and search the others when the map is moved. The search already knows an order for only some regions (`onlyRegions`), long lists use it. Moving far would then take longer. That is a decision for those who build the search.

**Limits.** One browser, simulated lines, no real phone. Programs: `measure/after_the_view.mjs`, `measure/ready_here.mjs`.

## 18. A true reason: "Calculating" while the page is loading

**Picture.** Whoever has to wait wants to know why. An experiment read for section 3 found that a wait without any time shown feels longer, and that a countdown frustrates more than the time already gone ([425 people, 2026](https://arxiv.org/abs/2602.04138)). So: a reason, a figure that moves, and no promise of the end. The reason must be true.

**Measured** (b27e2551 with the patches of sections 16 and 17, Chromium at phone size, first visit, one place; seconds):

| line | first colours after | of that something was loading | the page said |
|---|---|---|---|
| 4 Mbit/s | 41.6 | 38.5 | "Calculating 1 of 1", bar standing still at 50% |
| 25 Mbit/s | 7.5 | 5.0 | the same |
| very quick | 4.8 | 0.8 | the same, and here it is true |

On a slow line the page names a wrong reason for nearly the whole wait, and a bar that stands at 50% looks stuck.

**Trial** (`perception/patches/say-loading.patch`, 24 lines in six files, visible): "Loading timetables · 12 MB so far", with the moving bar, as long as data comes in without a gap, for longer than 1.5 s, and nothing is coloured yet. Otherwise "Calculating" as before. "So far" and no total: how much is needed is not known beforehand, and a guess would be a promise.

![Phone size, slow line](perception/say-loading.png)

| line | loading (measured) | the page says "Loading" |
|---|---|---|
| 4 Mbit/s | 38.4 | 37.9 |
| 25 Mbit/s, two runs | 5.0, 4.9 | 5.3, 5.3 |
| very quick, two runs | 0.7, 0.9 | 1.4, 1.1 |

The first colours come no later (41.4 instead of 41.6 s; 8.0 to 8.1 instead of 7.5; 4.7 to 5.2 instead of 4.8; one or two runs, within the usual scatter). On a second visit it stands there only briefly, because the files are kept.

**A mistake on the way:** a first version also said "Loading" on a quick line while the page was really calculating. That would have been the opposite untruth; hence the rule "without a gap".

**Limits.** The megabytes also hold walks between stops and names, not only timetables. Not tried: lists, Safari, Firefox, a real phone, a real screen reader. The patch in the folder is the later version below. Program: `measure/loading_or_calculating.mjs`.

**Again on the next page (fa0cb389, on 23 December).** The patch now fits this state alone. A screen reader is told "Loading timetables" once, without the changing number; read from the page's element for it, not heard. That page loads less, so the waits are shorter. One place, first visit, seconds:

| line | first colours before / with | loading (measured) | the page says "Loading" |
|---|---|---|---|
| 4 Mbit/s | 18.7 / 18.6 | 18.0 | 17.2 |
| 25 Mbit/s, two runs | 4.6, 4.7 / 4.5, 4.6 | 3.9 | 4.3, 4.4 |
| very quick | 2.3 / 2.0 | 0.7 | never |

**Looked at beside it and dropped: waiting at changes of train.** Waiting there feels worse in steps: some unease from 2 to 5 minutes, sharp refusal over 10 ([Walther 1975](https://openalex.org/W192038581), German, abstract). Air passengers may even prefer a longer change to a hasty one ([Theis and others 2006](https://doi.org/10.1177/0361198106195100104), abstract). The page does not know the changes, and the session on living things has tried counting them and dropped it.

## 19. After the interruption: back at the same bar

**Picture.** When a rehearsal is interrupted, the musicians go on from the bar where they stopped, not from the overture.

**Where it comes from.** Research on interrupted work: people need about twice as long for the first step after an interruption as between two steps without one (3.8 against 1.9 seconds), and less when what they saw just before is there to lead them back ([Altmann and Trafton 2004](https://escholarship.org/uc/item/18b4r661), abstract). They find their way back above all by **where** things were: eyes return remarkably close to the spot they had left ([Ratwani and Trafton 2008](https://doi.org/10.1080/13506280802025791), abstract). For a map this is the view itself.

**What the page does** (fa0cb389, packed by hand, Chromium at phone size, one run). The places, the direction and the day come back after a reload. The view and the open card do not: from Wiesbaden at zoom 11.5 with its card open, a reload leads to the overview around Frankfurt at zoom 7.1, without the card. The same happens on the way back from the privacy page. Phones reload a page by themselves when they need its memory, for example after a look at another app; how often this happens to our visitors is not known.

**Trial** (`perception/patches/come-back.patch`, 21 lines added in `main.js` and `privacy.html`, visible): the open tab remembers the view and the open card.

| what happens | before | with the patch |
|---|---|---|
| reload | overview, card closed | same view, same card |
| to the privacy page and back | overview, card closed | same view, same card |
| two reloads in quick succession | overview | same view |
| another address (a link) in the same tab | overview | overview |
| new visit in a new tab | overview | overview |

The browser's storage for one tab is used (`sessionStorage`): it ends with the tab, and nothing is sent anywhere. The last line is on purpose: after days the overview is the better beginning. The privacy page gets half a sentence about it.

**Limits.** Not tried: Safari and Firefox, a real phone that throws the page out of memory (here only reloads), a list opened by a link. The open panel and its scroll position do not come back. The patch fits fa0cb389 alone and together with `say-loading.patch`. Program: `measure/come_back.mjs`.

## 20. The force: does the preset "Mon-Thu" choose for the visitor?

**Picture.** A magician lets you pick any card, and you take the one that was meant for you. In a study on stage, people whose card had been forced felt just as free as the others ([Shalom and others 2013](https://doi.org/10.1371/journal.pone.0058254), abstract). When four cards lie in a row, 52% take the one that is easiest to reach; told plainly that they are making a decision, fewer do ([Pailhes and Kuhn 2020](https://doi.org/10.1007/s00426-020-01350-z), abstract).

**Here.** A preset lies easiest to reach. The page starts with "Mon-Thu"; whoever looks for a home and never touches the switch does not learn how the same place does on a Sunday. Does that lead anybody wrong?

**Measured** (the published page's own values for 16 cities as the place, "from", average over the hours 6 to 19 weighted as on the page; Sunday is Sunday 20 December 2026). Residents of Germany by their way to the quickest of the 16 cities:

| way Mon-Thu, minutes | residents, million | longer on Sunday, middle (8 of 10) | over 30 min longer |
|---|---|---|---|
| under 30 | 5.9 | 2 (0 to 4) | 0.0% |
| 30 to 60 | 13.1 | 3 (1 to 10) | 0.5% |
| 60 to 120 | 31.8 | 5 (0 to 19) | 4.2% |
| 120 to 240 | 29.9 | 8 (0 to 37) | 14.3% |

Two homes that are equally good Mon-Thu (40 to 45 minutes) are more than 30 minutes apart on Sunday in 0% of the pairs around 13 of the 16 cities; Passau 19%, Rostock and Münster 4%.

**What follows: nothing to build.** Around large cities the preset is harmless, so a Sunday line in every card would cost one more search per place and mostly repeat the same number. Where it does matter is the country around small towns: around Passau, 29% of the residents 60 to 120 minutes away need over half an hour more. The switch for the day is there for them.

**Limits.** One Sunday, one direction, Germany, only ways to larger cities; the way to the next small town or a visit in the evening is not in it. That the evening and the night differ far more is in `ideas/living-navigation.md`, section 8. How many visitors never touch the switch is not known. Programs: `measure/other_day.py`, `measure/other_day_nearest.py`; the times come from `collect_times.js` of the session on fair division.

## 21. The exchanged card: another place of the same name

**Picture.** A magician lets somebody choose one of two photographs and hands over the other one. No more than a third of the exchanges are noticed, and people then explain why they chose what they never chose ([Johansson and others 2005](https://doi.org/10.1126/science.1111709), [2013](https://doi.org/10.1002/bdm.1807), abstracts). So a wrong card must be recognisable **while** choosing; afterwards hardly anybody looks.

**Here.** The exchange could happen in the search: another town of the same name.
- **The address search answers (the usual case): no trap.** Every entry names its state and country, mostly the town too.
- **It does not answer, and the page's own stop names step in: a trap.** Of several entries with exactly the same name only the first was kept, however far apart they are, and it said only "train station · Belgium". Lens in France and Dole in France did not appear at all; the Belgian and the Latvian one stood there instead.

**Counted** in the 940,788 stops of fa0cb389 (more than 20 km apart, same kind, exactly the same name): 27 names of train stations with 30 hidden stations; 35,068 names of stops with 98,787 hidden ones, mostly of the kind "Mairie", "Post Office" and "Village Hall".

**Trial** (`perception/patches/namesakes.patch`, 17 lines added in `search.js`, visible): entries of the same name count as one only within about 5 km, and where a name stands there more than once each says where it is.

| asked | before | with the patch |
|---|---|---|
| Lens | Lens (Belgium) | Lens near Jurbise; Lens near Sallaumines (France); Lens near Nanterre |
| Walheim | Walheim (Württemberg) | near Heilbronn Hbf; near Lörrach Hauptbahnhof (Alsace); near Bleiken stasjon (Norway) |
| Rathaus | one, in Stuttgart | near Stuttgart; near Berchtesgaden; near Hof |

Eleven questions take as long as before (21 to 64 instead of 39 to 69 ms); Frankfurt Hbf, Berlin, Neustadt and Oberursel Bahnhof give the same list. `checks/search_order.mjs` passes with the same output.

**Limits.** Rare: it needs the address search to be silent and two places of one name. For a name found everywhere ("Mairie") the seven entries are still seven of hundreds. "Near" names the closest main station within 40 km, across a border too, otherwise the closest train station. Fits fa0cb389 alone and with `say-loading.patch` and `come-back.patch`. Programs: `measure/namesakes_count.mjs`, `measure/namesakes.mjs`.

## 22. Playing together without a conductor: do the helpers finish together? (yes; nothing to build)

**In music.** A string quartet has no conductor. Its players still end together, because each one listens and adjusts.

**Here.** Two (phone) or three (laptop) helpers search for one map at the same time. If one of them had far more to do, the others would stand idle at the end and the map would be late.

**Measured** (`measure/together.mjs`): state fa0cb389, very quick line, Germany in view, Frankfurt, Hamburg, Leipzig and Munich, one run each, on a machine with four cores.

| | Helpers | Last helper after the first one | Map done after |
|---|---|---|---|
| Laptop size | 3 | 0.10 to 0.13 s | 5.0 to 6.0 s |
| Phone size | 2 | 0.02 to 0.22 s | 5.7 to 6.2 s |

- The page already does what a quartet does: whoever is free takes the next piece of work.
- So a better division could save about 0.2 s at most. Not worth building.
- **A warning for all timings on such a machine:** the page's main thread looked busy for about three quarters of the time or more. A second measurement (`measure/conductor.mjs`, Frankfurt) shows that the page's own code is only a small part of it. The largest part is work inside the browser, most likely drawing, because this machine has no graphics card. It takes a core away from the helpers. On a real device the times will differ; that was not measured.
- Not tested: more helpers (the page never starts more than three), slow lines, several places, real devices.

## 23. The queue: is the first place served first? (yes; found on the way: a legend that promises too much)

**Queues.** People mind being overtaken, often more than the wait itself: [Larson 1987](https://doi.org/10.1287/opre.35.6.895) (abstract; he calls his paper speculative). [Zhou and Soman 2008](https://doi.org/10.1002/mar.20208), abstract, three studies: the order of arrival counts first, equal waits only after that.

**Here.** Several places are worked out one after another. Does a later one push in?

**Measured** (`measure/queue.mjs`; state fa0cb389, laptop size, very quick line, one run each): no. Frankfurt alone 4.9 s, Hamburg alone 4.7 s. Hamburg added 1.5 or 3 s after Frankfurt: both done after 7.8 s. Added together: 8.1 s. The first map also stays in sight while the second place is worked out, under the words "To 1 of your 2 places so far". That is right as it is.

**The fault found on the way.** The second place reaches the regions one by one. As soon as the first region in view has it, the legend says "To your places", although other regions still show the times to the first place alone. Around Frankfurt the map then says about 1 hour, where the average to both places is above 2 hours.

![Frankfurt still in the colours of one place, with the new words](perception/honest-legend.png)

| Legend too early by | This machine | Four times slower |
|---|---|---|
| Frankfurt, then Hamburg | 1.7 s | 2.4 s |
| Munich, then Berlin | 0.8 s | 1.9 s |

(`measure/mixed.mjs`: colour beside the first place and legend at every picture, one run each.)

**The repair** (`patches/honest-legend.patch`, 3 lines): as long as any coloured region in view lacks a place, the legend says "To at least 1 of your 2 places so far". In all runs afterwards the words came before the first mixed picture and went after the last one.

**Longer lists** (`measure/longlegend.mjs`). In the first version "at least" appeared only while the regions differed. With 12 places on a laptop it came and went 22 times in half a minute. Now it stays until the map is done, which is always true: 13 wordings for 12 places, one for each place, and the number never goes back. The heading takes two lines meanwhile, as with today's words, at five screen widths. With 46 places on a laptop, or 12 on a phone, all places are worked out together. With 46, the pictures taken on the way showed only regions that seemed finished in colour, the rest grey, so "To your places" stays and nothing flickers.

**Checked** (`measure/stuck.mjs`): three places, longest trip, other direction, Sunday, zoomed in, moved to France, reloaded, laptop and phone size: the words never stay when the map is done, no script errors. Checked again on the newer state 1757ce92 (long lists) together with `say-loading`, `come-back` and `namesakes`: same result. `honest-legend.patch` and `say-loading.patch` are now made for 1757ce92; the other two fit both states.

**Not covered:** while comparing with a spot the legend has other words and does not say "so far" at all. Not tested: slow lines, Safari, Firefox, real devices. The words were not read by anybody yet.

**Would a visitor notice it, and miss it?** Seldom. But for a second or two the page says something wrong, and it can be avoided with three lines.

## 24. Did anything change? What a press on "Sunday" leaves to be seen (a finding; nothing to build)

**In magic.** Spectators miss large changes when nothing draws their eye there. Research calls it change blindness ([Simons and Ambinder 2005](https://doi.org/10.1111/j.0963-7214.2005.00332.x), abstract). It also happens without any interruption when the change comes gradually ([Simons and others 2000](https://doi.org/10.1068/p3104), abstract).

**Here.** A new day comes region by region, so gradually. If hardly a tile changed its colour, a visitor could think the press had failed.

**Measured** (`measure/step_change.py`, files of this repository): 16 cities, "from the place", average of 6 to 22 h, Mon-Thu against Sunday. Middle of the cities, share of the tiles:

| Time on Mon-Thu | Another shade | Another colour | Slower | Quicker |
|---|---|---|---|---|
| up to 1 h | 42% | 24% | 41% | 0% |
| 1 to 2 h | 34% | 23% | 34% | 0% |
| 2 to 3 h | 22% | 0% | 21% | 0% |
| 3 to 6 h | 26% | 10% | 23% | 1% |

- (All figures are shares of all tiles in the row.) Near the place it differs a lot: 19% in Berlin, 76% in Passau.
- **So something can be seen:** in every row a fifth or more of the tiles change, nearly all in the same direction. The press does not look as if it had failed.
- **What cannot be seen easily** is where and by how much; the changed tiles lie along the edges of the shades. The outline from before (`ideas/games-film.md`, section 25) and holding to see before (`ideas/astro-physics.md`, section 20) are made for that. This is one more reason for them, no idea of its own.

**Where it breaks down.** Small tiles count as much as large ones, so towns weigh more than on the screen. Only one direction, and no Friday or Saturday. Whether people notice it was not tested.

## 25. The long rest: a bar that stands still at 0% (a fault; one line repairs it)

**Waiting.** Reminding people of the time can make a long wait feel longer ([Hong and others 2013](https://doi.org/10.25300/misq/2013/37.2.04), abstract, two studies). But in a larger experiment (1,025 people) saying how long it takes made it feel shorter, because it lowered the uncertainty ([Lee and others 2017](https://doi.org/10.17705/1jais.00452), abstract). Waits at the beginning feel longer than later ones ([Dabholkar and Sheng 2008](https://doi.org/10.1080/02642060802120166), abstract).

**Question here.** Lists worked out one place after another say how long it still takes. Long lists worked out together do not, although they wait longest. Could the page say it?

**Measured** (`measure/left.mjs`, very quick line, one run each): not honestly from the bar. With 46 places on a laptop the bar shows 0% for about half of the time and then runs quickly. An estimate from it would say 113 s where 17 were left. Dropped.

**The fault found on the way.** While the page prepares the places, the bar stands still at 0%. It looks stuck, in the longest wait of the whole page.

**The repair** (`patches/moving-bar.patch`, one line in `main.js`): as long as nothing is counted, the page's own moving bar for "not known yet" runs. It claims nothing that is not true. With "reduced motion" switched on in the system it is a pale full bar instead, as elsewhere on the page.

| Longest time the bar stands still (`measure/stillbar.mjs`) | Before | After |
|---|---|---|
| 46 places, laptop size | 27.2 s of 58 | 3.7 s |
| 12 places, phone size | 11.4 s of 21 | 1.4 s |
| 46 places, phone size | 40.0 s of 73 | 5.0 s |

Before: state fa0cb389. After: 1757ce92 with the five patches of this folder; the total times differ by chance and by the state, the repair makes nothing quicker.

**A single place** has a bar standing at 50%: see section 26. The share of finished preparation would be better still than a moving bar, but the search does not report it today. Not tested on real devices or with people.

## 26. The silence in the middle of the phrase: one place, and the bar says 50% (a fault; one line repairs it)

**In music.** Listeners notice a silence sooner after a phrase has closed than in the middle of one, and they feel the silence in the middle as more tense ([Margulis 2007](https://doi.org/10.1525/mp.2007.24.5.485), abstract). A pause that nobody can explain is the uneasy one.

**Question here.** With a single place, the commonest use: how long does nothing change on the page while it calculates?

**Measured** (`measure/silence.mjs`, first visit, Frankfurt and Rostock, laptop and phone size, one run each, state 1757ce92 with the repairs of this folder):

| Line | Finished after | The map: longest time without a new colour | The bar stands at 50% for |
|---|---|---|---|
| very quick | 7 to 10 s | 2.6 to 3.0 s | 4.7 to 6.9 s |
| 8 Mbit/s | 36 to 38 s | 4.3 to 4.9 s | **30.5 to 32.4 s** |

- **The map is not silent.** It fills in small steps all the time; the longest pause is before the first colour or shortly after it.
- **The bar is.** With one place it is set to "half of one" and stays there to the end. It says "half done" from the first second to the last, which is wrong nearly always.

**Tried and dropped: a true share.** The bar could show how much of the view has colours. But the start is slow and the end quick: at half of the time it would stand at 4 to 28%, at nine tenths at 28 to 59%. True, but it would make people expect a wait several times too long.

**The repair** (`patches/single-bar.patch`, one condition in `main.js`): with a single place the page's own moving bar for "not known" runs until the map is finished. Afterwards the bar stood still for 0 s in 8 runs. From two places on the bar counts places as before.

**Where it breaks down.** With "reduced motion" the bar is pale and still, as elsewhere on the page. Nothing becomes quicker. Not tried with people, on Safari, Firefox or real devices.

## 27. The visitor's own area first: in which order the map fills (works; a method)

**From the psychology of looking.** When a picture appears, people look at its middle first ([Tatler 2007](https://doi.org/10.1167/7.14.4), abstract). But the task draws the eye: in a virtual walk, where people looked told which task they had ([Rothkopf and others 2008](https://doi.org/10.1167/7.14.16), abstract).

**Here.** The map fills from the middle of the view outwards. That fits the first finding. But whoever has just chosen a place waits for the area around **it**, and that often lies at the side. In the Germany view, Rostock's area came 80th to 100th of 114 to 162 parts, shortly before the end.

**Tried:** with a single place, the region around it comes first, then as before from the middle (`patches/own-first.patch`, three lines in `web/regionmap.js`). Whole Germany in view, first visit, seconds until the place's own area has colours, before / after:

| Place | very quick line, laptop | very quick line, phone | 30 Mbit/s, laptop | 8 Mbit/s, phone |
|---|---|---|---|---|
| Freiburg | 4.3 / 1.9 | 3.3 / 2.4 | 6.2 / 4.4 | 16.4 / 10.0 |
| Rostock | 4.0 / 1.7 | 3.7 / 1.4 | 7.1 / 3.6 | 18.9 / 7.9 |
| Passau | 3.3 / 1.8 | 3.4 / 1.6 | 6.4 / 3.7 | 16.3 / 13.7 |
| Kassel, near the middle | 2.7 / 2.0 | 2.9 / 2.1 | 4.4 / 3.8 | 15.1 / 10.4 |
| runs each | 3 | 3 | 2 | 1 |

- **It costs next to nothing.** On the quick lines the whole map was finished between 0.2 s sooner and 0.8 s later, about what two runs of the same page differ by; at 8 Mbit/s between 0.5 s sooner and 0.1 s later.
- **The values are the same:** all 194,604 (laptop) and 264,206 (phone) values in view, four places, checked on the interface state e61d6e95 with the package. There the gain is the same (two runs each).
- **With four places it brings nearly nothing** (own area of the first place 0.3 to 0.5 s sooner on a quick line, 0.6 s later on a slow one), so it is only for one place.

**On the page with the new timetables of 22 countries (9ecfc044)** another change of the order is in: the view is finished first, regions out of view wait. The two help each other. Own area before / after (longer of two runs; 8 Mbit/s one run), measured on its first form 19bdc606:

| Place | quick, laptop | quick, phone | 8 Mbit/s, phone |
|---|---|---|---|
| Freiburg | 3.6 / 1.8 | 3.0 / 2.2 | 17.7 / 8.7 |
| Rostock | 3.4 / 1.7 | 3.5 / 1.1 | 20.5 / 10.3 |
| Passau | 3.3 / 1.4 | 3.3 / 1.4 | 19.5 / 14.3 |
| Kassel | 2.0 / 1.3 | 2.6 / 2.0 | 16.8 / 8.9 |

Same values, the end between 0.4 s sooner and 0.5 s later. **No hanging:** 24 rounds of 4 to 12 quick actions (To/From, a place more or less, another place, the map moved) while it calculates, laptop and phone size: it always finished, with the values of a page left in peace (`measure/hang.mjs`).

**A trap on the way.** My first run on the slow line showed the opposite: everything 9 s later. The cause was the test: exchanging a file in the browser switched off its cache for one of the two versions. Repeated with the same conditions for both.

**Where it breaks down.** When a place is added by the search the map moves there, and it lies in the middle anyway; the gain is for places tapped on the map, kept places and a changed day or direction. A place out of view changes nothing. If somebody asks "how do I get from here to there", the far end matters more, and it then comes a moment later. Not tested on real devices, Safari or Firefox.

## 28. The exchanged choice: a link that shows something else (a fault; three lines say it openly)

**From magic.** In a card trick for the laboratory, people chose one of two faces and were handed the other. Most did not notice, and even gave reasons for a choice they had not made ([Johansson and others 2005](https://doi.org/10.1126/science.1111709), abstract; [2013](https://doi.org/10.1002/bdm.1807), abstract: at most a third of the exchanges were noticed). So a page must say it when the result is not what was chosen; the visitor will not find out alone.

**Asked here:** where does the page itself exchange a choice without a word?

**Found:** "Copy link" promises "the view shown now". Changed parts of the day do not travel with it, on purpose, because a name like "Morning" would then mean different hours to different people. But nobody is told. Tried with the ready-made list of 14 places in the south-west, Mon-Thu, phone size, sender and receiver in two separate browsers; difference between what the two see, in minutes:

| Case | half of the tiles | one in ten | told until now |
|---|---|---|---|
| nothing changed | 0 | 0 | |
| sender lets the night count | 11 or more | 19 or more | nobody |
| sender looks at an own "Morning", 5 to 7 | 61 or more | 174 or more | nobody |
| link says "Morning", receiver has changed theirs | 65 or more | 172 or more | nobody |

Two people talking about "the same map" would talk past each other.

**Repair** (`patches/link-hours.patch`, `web/main.js`, made for 9ecfc044): a note under the search field.
- To the sender: "The link opens with the usual parts of the day, so others can see other times than you do now."
- To the receiver: "You have changed the parts of the day, so your times can differ from those of the person who sent the link."

Whoever has changed nothing sees nothing new. Checked in all four cases (`measure/link.mjs`); the receiver's note seen on a phone and a laptop size.

**Not built:** sending the changed hours with the link. It would be better still, but then the link overwrites the receiver's own hours, and it needs a decision about what a link may change. From reading the code, not tried: a link already sets direction, day and ticket for the receiver, and they stay for the next visit; the switches show it.

**Where it breaks down.** The laboratory trick exchanged faces, chosen in seconds; a traveller who knows the journey might notice. How many visitors change the parts of the day is not known.

## 29. Two tables, one order book: a list saved in one tab vanishes in the other (a fault; repaired as a patch)

**From the same reading as section 28,** asked once more: where does something the visitor has decided change without a word?

**Found** on the interface page 56b66084, laptop size. Two tabs of the page are open. In the first, somebody marks two places and saves them as the list "My friends". In the second, which was open before, somebody presses only "To". The list is gone from the browser for good. The first tab still shows it, so nobody notices until it is closed. The reason: every tab writes everything it knows at each change, also the lists as they were when it was opened.

**Repair** (`patches/two-tabs.patch`, `web/main.js`): the lists belong to the browser, not to one tab. A tab takes over what another one has saved at once, and once more when it becomes visible again, because a sleeping tab hears nothing. Its own places and its view stay its own.

**A tab from before the update** still runs the old page and writes its old knowledge over everything. So the lists are kept a second time in a place of their own, which the old page does not know. If the old page wrote last, those count, and a list the old page has saved itself is added.

**Checked, the harder cases** (`measure/tabs_old.mjs`, laptop size, 11 of 11): the old page presses To, before and after the new one is closed; it is then reloaded into the new page; it saves a list itself; a tab is frozen while another saves, wakes and is used at once; a tab that never heard of a change becomes visible and is used.

**Checked** (`measure/tabs.mjs`): saved in one tab, the list appears in the other, can be opened there, survives presses in both; a second list saved in the other tab joins it; a list deleted in one tab does not come back through the other; opened again, the page has the right lists.

**Where it breaks down.** If a list is deleted in the new page while a tab with the old page is still used, it can come back; better than one lost. The places on the map and the view still are those of the tab that changed something last; that is a choice, two tabs may show two things. Changed parts of the day are overwritten the same way; left alone, because they are quickly set again. Not tried: Safari and Firefox, real phones, two tabs of which one has a country switched off.

## 30. The changed programme: whoever comes back is not told that times have changed (a suggestion, built as a trial)

**From the reading.** [Jacoby, Wahlheim and Kelley 2015](https://doi.org/10.1037/xlm0000123), abstract: people learned pairs, some of which changed later. Whoever noticed the change and remembered it afterwards knew both versions better; where the change was not remembered, old and new got in each other's way. [Levin and others 2002](https://doi.org/10.1348/000712602760146224), abstract: many people do not even notice that the person they are talking to has been swapped. A theatre puts a slip into the programme when a part is recast. The map does nothing of the kind.

**How much changes with the next update** (`measure/update.mjs`; page 83b885b2 against 9ecfc044, laptop size, from one place, about 1,970 points spread evenly over Germany, not weighted by residents):

| From | A minute or more | Ten minutes or more | Other shade | Slower |
|---|---|---|---|---|
| Frankfurt | 39% | 24% | 9% | 2% |
| Rostock | 42% | 25% | 5% | 1% |
| Meiningen | 47% | 28% | 7% | under 1% |
| Bad Tölz | 49% | 31% | 6% | 2% |

**Why.** The days of the timetables are the same in both. The lists of walks have grown: since the common update a tile also has walks to farther stops where other lines call (`walking/README.md`, "Walks chosen by line"). In five tiles looked at one by one, nearly all of the gain lies in the evening, up to 5 h 25 there: with a farther stop one still arrives the same evening instead of the next morning. That the walks are the whole reason is a conclusion from this, not tested by itself.

**The idea** (`patches/updated-map.patch`, trial "Updated map", off by default): whoever has places or lists of their own and comes back after an update reads once: "The map has been updated since your last visit. Some travel times have changed." with "OK". My first wording was "New timetables"; that would have been untrue for this very update.

**Checked** (`measure/update_note.mjs`, phone and laptop size, 12 of 12): not at the first visit, not without an update, not without anything of one's own, not with the trial off; once and not again after an update, also for visitors from before the note existed; the places stay. If another note is in its place, it waits for the next visit.

**Where it breaks down.** It does not say which times changed or by how much; the old values are gone by then. It comes with every update of the data, however small. It has to go live no later than the update it speaks of: visitors from before are all taken for visitors of the old data. The browser keeps one more short text for it (names of data files, nothing about the visitor). Whether visitors want to know it was not asked. Not run in Safari, Firefox or on real devices.

**A trap in comparing two versions:** tiles must be matched by their position. Matched by their order in the files, the same comparison gave a middle difference of an hour, all of it false.

## 31. A steady beat: does the same press always take equally long? (yes, after the first; nothing to build)

**From the reading.** [Durrande-Moreau 1994](https://openalex.org/W135430286), a French thesis on waiting for city transport, 760 people asked, abstract: how long a wait seems depends on what one had expected. Read by the theory of assimilation and contrast: what lies close to the expectation is taken for it, what lies far off seems even farther. So an uneven wait should feel worse than its average. In music the ear forgives a slow beat, not a limping one.

**Measured** (`measure/even.mjs`, page 9ecfc044, a line of 50 Mbit, whole Germany in view, one place after another, seconds until the map is complete; one run each):

| Device | First place | The others, first time |
|---|---|---|
| Laptop size, 12 places | 6.6 | 3.6 to 4.4 |
| Phone size, 8 places | 8.5 | 4.7 to 5.9 |
| Phone size, page thread slowed four times, 8 places | 9.8 | 5.1 to 6.3 |

After the first place the waits lie close together. The first is about 3 to 4 s longer: the search and its timetables are only loaded then.

**Coming back to a place:** laptop 0.1 to 0.6 s; phone size with 8 places 1.3 to 2.3 s, slowed 1.7 to 2.5 s.

**The edge.** With 12 places in turn, a slowed phone took the full 5.5 to 7 s every time. A phone keeps 200 MB, a place takes 21 MB: room for nine. What was used longest ago goes first, so in a round of twelve every place is thrown out just before its turn. Nothing to build: few people will go round ten or more places on a phone, and somebody who returns to a few favourites is served well by the rule.

**Limits.** One computer, Chromium only; the slowing does not reach the helpers that calculate. That uneven waits feel worse is taken from the reading, not asked of visitors here.

## 32. The note nobody plays: does the map show times that no trip takes? (rarely, and only far away; nothing to build)

**The thought.** The average of a high and a low note is a note that nobody plays. A tile with 5½ hours in the morning and 12 in the evening says "8 h 14 on average", and no trip takes that long. How often does that happen?

**Measured** (`measure/chord.mjs`, page 9ecfc044, Mon-Thu, from Frankfurt, Rostock, Meiningen and Bad Tölz, 1,969 points each, spread evenly over Germany). For every point: which share of the counted hours, 6 to 19 with the weights of the parts of the day, lies within 15% of the time shown (at least 10 minutes)? "Hardly any" means less than a quarter.

| Time shown | Points with hardly any hour near it | No hour near it at all |
|---|---|---|
| Up to 2 h | none | none |
| 2 to 4 h | 0 to 3% | none |
| 4 to 8 h | 1 to 4% | 0 to 1% |
| Over 8 h | 12 to 17% | 0 to 3% |

**Why far away.** In the examples printed, late departures only arrive the next morning. One: 5½ hours for ten departures in a row, over 11 for the last two before 8 pm.

**So:** the average is a fair sign for the trips people compare. For the long ones the card already shows the parts of the day one below the other. The weather session's "How sure is this time?" asks a related question. Nothing to build.

**Limits.** 15% and a quarter are my own choice. Germany only, one direction, one kind of day. Up to 2 h there were only 4 to 35 points per place.

## 33. The walk nobody sees: the card says when a trip ends with hours on foot (works; built as a trial, asked for by the lead)

**Why.** In remote places the map now often counts the last train and then a long walk, where before it counted the first bus of the morning. That follows the rules, but the card did not say so.

**No new data needed.** The page already has the walks of each tile and the departures at its stations. For the one tapped tile a helper works out which walk the quickest trip uses in every second of the day, by the engine's own rule (`waits_of_tile`).

**The line** (`patches/long-walk.patch`, fits bf719b06, trial `longwalk=on`, off by default): "Evening: about 10 km on foot at the end (2 h 03)". It appears for a part of the day when at least half of its trips have a walk of 1½ hours or more at the tapped tile; "often" when it is less than nine in ten. Direction "to": "at the start". The length is that of the walk used most, not an average. Parts with different walks are named apart: "Morning, Day: often about 8 km on foot at the end (1 h 44); Evening: about 20 km (4 h 13)".

**Checked** (`measure/longwalk.mjs`): the travel times that follow from the walks found are those of the map, in all 1,440 hours looked at (60 pairs of place and spot, both directions, at most half a minute apart, which is the rounding). `measure/longwalk_card.mjs`: five spots, laptop and phone size, both directions, one part of the day chosen, two places, trial off: no line in the middle of Gießen and none with the trial off. The line came within 0.4 s after the tap, once 0.6 s; the work is done beside the page's own thread, and most of it is unpacking times.

**Is it rare enough?** (`measure/longwalk_count.mjs`, from Frankfurt, 394 spots spread over Germany's area)

| Walk of at least | Line appears, trips to the spot | Trips from the spot |
|---|---|---|
| 1 h | 49% of spots | 26% |
| 1½ h | 31% | 11% |
| 2 h | 20% | 5% |

**Decided: 1½ hours.** By area that is a lot, not "only what is unusual". Few people live at most of these spots: only 2,520 residents in all of them together, too few to say how often visitors would meet the line.

**What moves when the line comes** (`measure/longwalk_move.mjs`, phone and laptop size): nothing in the times; the line stands below them. What is under it, the button too, goes down by one line (18 pixels), 0.01 s after the first times where the spot had been loaded before, up to 0.3 s on phone size and once 0.9 s in the card test.

**Where it breaks down.** Only the walk at the tapped tile is named, not a long one at the visitor's own place. Not shown for long lists, for "Longest trip" and while comparing. Trips made entirely on foot get no line. Whether readers understand it was not asked. Chromium only, no real phones.

## 34. The card answers at once: "about 2 h 05", then the exact time (works; built as a trial)

**The principle.** What draws the eye is the start of a movement, not movement that goes on steadily (Abrams and Christ 2003, 10.1111/1467-9280.01458, abstract read). Magicians are said to use this. Question here: does something on the page start to move just when the finger heads for it? Continuity was looked at before by the games and film session (its section 32: slider and panel); this is about the card in the first seconds after a tap.

**Found** (`measure/jump.mjs`, interface page bf719b06, one place, 12 spots, zoom 7, 20 Mbit/s and 40 ms). The card opens with "calculating…". When the time comes, "Add as place" slides down by 73 pixels. Yet the map had been coloured there all along: zoomed out, it draws a large tile with a value of its own, and the pointer on a laptop already gets that value as "about 2 h 05". Only the card kept it back.

**Trial `cardnow=on`** (`patches/card-now.patch`, off by default). The card shows the value of the large tile, with the word "about", thinner and grey, until the exact one replaces it. No new data, no extra calculation.

| Middle of 12 taps | Today | With the trial |
|---|---|---|
| First number, zoomed out (3 spots looked at) | 0.6 to 1.2 s | 0.01 to 0.03 s |
| "Add as place" travels | 73 pixels | 18 pixels |
| It stands still after, phone / laptop | 0.75 / 0.84 s | 0.38 / 0.38 s |
| A finger that aimed 0.4 s earlier misses it, phone / laptop | 16 / 15% of moments | 4 / 0% |

The last row is calculated, assuming 0.4 s from looking to touching; nobody was watched. "Where is it quicker than here?" still appears only with the exact time.

**How rough is the first number?** (`measure/about.mjs`, whole Germany, 75 taps that met a large tile, one place and three) Off by 4 to 7 minutes in the middle, 9 of 10 within 12 to 15, at most 20.

**When it says nothing rough:** while comparing, while not all places are in, for areas without a connection, and right after a change of the day until the new day's large tiles are there. Checked by `measure/cardnow.mjs` on phone and laptop size: every rough number is marked, every card ends exact and with the same text as without the trial.

**Where it breaks down.** Zoomed in, the exact value is there at once and nothing changes. A number that is corrected after half a second may unsettle some; that is for the owner to judge. Chromium only, no real phones. It does not go on together with `long-walk.patch` without fitting by hand (neighbouring lines).

**Two things met on the way.**
- On 56b66084 at phone size the map did not finish in 2 of 4 tries when a spot was tapped within 0.3 s after adding a second place. On bf719b06 it finished in all 4; that page needs nothing.
- On bf719b06 there is now and then a script error (`regionmap.js`, `searchNext`: "stop" is sent to a search that has already ended). It came in 4 longer runs, around changes of day or places. The maps in those runs still finished, and 14 quick double changes of the day did not bring it out. Asking first whether `search` is there, as two other places in the file do, should avoid it; not proven, as the error could not be brought about at will.

## 35. The conductor and the bar: why several places take so long (works; built as a trial, a real gain in time)

**The principle.** A bar that stops makes a wait feel longer than one that moves evenly (Amer and Johnson 2016, 10.4018/ijthi.2016100101, abstract; see also Harrison and others 2007, 10.1145/1294211.1294231, abstract). One study at a railway station found no shorter wait, only less uncertainty (Ziehm 2018, thesis, abstract).

**Found first** (`measure/pace.mjs`, interface page 2f23ef95, 20 Mbit/s and 40 ms). With 2, 3 and 6 places the bar stands still for 9 to 11 seconds, then jumps. The page has a better measure at hand: how much of the view already has its times. **Trial `evenbar=on`** shows that. It is a count, not a guess.

**Found with it.** The new bar stopped too, at exactly 50% with two places, for 5 to 9 seconds. That was no fault of the bar. The view was complete for the first place, and the page went on calculating it far out of view before the second place got its turn. (The notes on regions name this order and say it was not timed.)

**Trial `viewsfirst=on`** (`patches/views-first.patch`, both trials, off by default): first the view for every place, then the rest for all of them. As soon as a search has given the view all it can, it is parked and the next place begins. Nothing is calculated twice.

**Measured** (`measure/viewsfirst.mjs`, bf030026 with the final patch, middle of 3 runs each, taking turns, in seconds until the whole view is finished)

| | Phone size, today | with the trial | Laptop size, today | with the trial |
|---|---|---|---|---|
| 1 place, zoom 9 | 10.2 | 10.1 | 10.4 | 10.3 |
| 2 places, zoom 9 | 20.4 | **12.0** | 18.6 | **12.5** |
| 2 places, zoom 6 | 18.2 | **12.0** | 17.3 | **12.7** |
| 3 places, zoom 9 | 25.3 | **14.5** | 22.6 | **14.9** |
| 6 places, zoom 6 | 38.0 | **21.5** | 32.5 | **24.7** |

First colours come as early as before, except with six places on laptop size (0.9 s later). Everything, also out of view, is finished between 0.3 s sooner and 2.8 s later. A first visit, on this computer; no real phone.

**The price: memory.** A parked search is not packed yet. Highest memory of the page at phone size: 32 to 74 MB more with two or three places, 241 MB more with six (1,319 to 1,560 MB). At laptop size between 126 MB less and 68 MB more, so no clear direction. On phones the page so far packs one place before it begins the next, in order to save memory on iPhones; the trial gives that up. For phones the sensible limit may be two or three places; to be decided after a test on a real iPhone.

**Same values?** `measure/viewsfirst_same.mjs` compares about 580 tiles in eight views, each place by itself (about 3,300 values), with and without the trial after 14 kinds of disturbance (map moved, day, direction or ticket changed in the middle, places added and taken away). Laptop and phone size, 28 of 28 cases without a wrong value and all finished. After the last correction 8 of them were run again, also without a fault. Then 140 random changes in 14 visits (`measure/overlap.mjs`): no script error, every map finished.

**Three faults of my own on the way.** Wrong times: the search program numbers the searches of the joined regions (Paris, Lyon) in one list for all searches. A parked search that went on found another one's number there and was handed that place's times: Rostock got Munich's, 7 of 589 values, without any error message. Now each search has a list of its own. Whoever lets two searches overlap in `regionsearch.js` meets the same trap. And in the first form the map hung when the day was changed there and back in the middle of the calculation. The place's times in view were there from before, so nothing new arrived that would have started the next place. Repaired; the check covers it. The random changes found the third: a script error when places are replaced while one of them is parked. Repaired.

**Can the published page mix up two places in the same way?** By reading, no: its search program begins a search only when the one before is completely finished, also after a stop. By test on 34573cc0 (`measure/overlap.mjs`, which counts inside the search program): 140 random changes, 46 searches begun, none while another was unfinished, 74 hand-overs for joined regions, none with another place's number. With the remedy taken away from the trial the same test finds 21 overlaps and 4 foreign numbers. 

**A real fault of the published page, met on the way.** One of those 14 visits never finished. The cause: one tile worker works out the walks around a place, and the page hands them to the others. If the place was dropped meanwhile (day or direction changed), the page threw them away, but the others were already waiting, and with them everything behind. `measure/walks_hang.mjs` holds that one message back for 3 seconds: then 34573cc0 hangs in 4 of 4 visits and e13d9c45 in 5 of 5; with the one line repaired, in none of 4 and none of 5. Another session had found and repaired the same before me, with the same line (714e386e). The published state e13d9c45 does not have it yet.

**Where it breaks down.** With one place there is no gain. Long lists have their own way and are untouched. Other speeds of line, a second visit, mobile data, Safari and Firefox were not tested, nor the site's own checks.

## 36. An uneven beat: does the map stutter under the finger while the page calculates? (no; nothing to build)

**The principle.** An uneven beat stands out more than a slow one. In a game, swings of 12 ms between pictures made movement feel less smooth, swings of 4 ms hardly did ([Klein and others 2024](https://doi.org/10.1109/cog60054.2024.10645568), abstract).

**Tried** (`measure/stutter.mjs`, live state e13d9c45, phone size, two places, the map dragged steadily with the mouse, 2 runs each). Time from one picture to the next, in ms:

| | At rest, middle / 95% | While calculating, middle / 95% | Longest |
|---|---|---|---|
| This computer | 50 / 67 to 83 | 50 / 83 | 133 |
| Page's thread slowed to a quarter | 67 / 100 | 67 / 117 | 233 |

- Calculating adds next to nothing. Of 6 seconds of dragging, the page's own code takes a few percent; the rest is drawing. This computer draws without a graphics card, so the 50 ms themselves say nothing about a real phone.
- A trap in measuring: moving the map with `jumpTo` in every picture reports a finished move each time and makes the page look slow. A finger does not do that.

**Does the map fill while it is moved?** (`measure/dragfill.mjs`, one run each) Yes. 95% of the points in view have a time after 2.4 s with the map held still and after 3.4 to 3.5 s while it is dragged (one place); with two places after 2.9 and 3.7 s. Only the last touches and what lies out of view wait until the map rests.

**Limits.** No real phone, no real finger, Chromium only.

## 37. How much faster is noticeably faster? (a rule of thumb for the speed trials; nothing to build)

**The principle.** Listeners notice a change of tempo only from a certain size on. Waits are similar.
- Side by side, two short gaps (0.1 to 0.8 s) had to differ by about 20% ([van Erp and Werkhoven 2004](https://doi.org/10.1068/p5014), abstract).
- With two search engines, one answering after 0.25 s, the other after 2 to 5 s, people called the fast one faster when the other took 5 s; they chose it more often from 4 s on ([Brutlag and others 2008](https://openalex.org/W2319502986), abstract).
- From about 4 s on, longer delays hardly lowered performance and the wish to come back any further, from 8 s on also the opinion of the site ([Galletta and others 2004](https://doi.org/10.17705/1jais.00044), abstract, 196 students).

**Rule of thumb, my own reading:** a gain under about a fifth is noticed by hardly anybody. A gain is worth a visible price (memory, more code, a changed look) only above that, and best where it brings a wait below about 4 s. No study found tests this for waits of 5 to 30 s with people.

**Applied to the trials here:**

| Trial | Seconds | Shorter by | Noticeable? |
|---|---|---|---|
| Switch without a blank (6) | 2.9 to 0.1 | 97% | yes |
| Calculate while choosing (1) | 3.9 to 0.8 | 79% | yes |
| Own area first (27) | 2.7 to 1.4 | 48% | yes |
| View first, 2 places on phone size (35) | 20.4 to 12.0 | 41% | yes, but still a long wait |
| Laid out before the guests come (6b) | 1.5 to 1.1 | about 25% | hardly by itself |
| Wait only for what the dish needs (6b) | 1.5 to 1.2 | about 20% | hardly by itself |
| Region already on the workbench (7) | | 4% | no, rightly dropped |

- Small gains still count when they come together: several of 10% make one that is felt. They should just cost nothing visible.
- It works the other way too: that "view first" finishes everything up to 2.8 s later (32.5 s before) will hardly be noticed.

## 38. Hear the map, as an instrument (built as a trial)

The owner said yes to the idea of the medical-imaging session (its section 5k), on condition that it is pleasing and not disrupting. This is a new sound for it, made in the browser: no sound files in the page, no library.

**The recordings** (no longer here), 22 s each, the same path every time: rest in Frankfurt, slowly through the town, out to the north-east and far away, a rest there (silence), then a fast sweep back and across, and home to Frankfurt.

**How it sounds**

- One note per field of the legend, 15 in all, from high (up to 15 min) to low (over 18 h). All come from one five-note scale, so no two of them clash.
- The five colours are steps by more than pitch: each has its own bass note, its own quiet chord when one stays in it, less brightness and more hall the farther it is.
- Notes keep to a beat, at most one new melody note per 0.15 s, fewer in long fast movements. Going to and fro over the border of two colours makes no trill. A resting hand is silent after the last note has died away. Land without a time is silent. A tile that cannot be reached within 24 hours is silent too: here the sound says less than the map.

**On the page** (`patches/hear-the-map.patch`, made for eabdeb21, trial `hear=harp`, `vibraphone` or `strings`): a button "Hear the map" under "Show", with its own volume. Off at every visit. Laptop: move the mouse. Phone: tap, or hold a finger on the map and slide.

**Checked** (`hear/hear_check.mjs`, Chromium, laptop and phone size, all three sounds, no fault): no sound device is opened before the press; pressed but not moved is silent; sound while moving; silent and the device let go 6.5 s after the last move; volume works; stops with a hidden tab; Stop closes it. The recordings do not clip, have no clicks, and are about equally loud (-23.6 to -25.2 LUFS).

**Not checked:** nobody has listened yet; I judged by notes, levels and spectrum only. No real phone. The iPhone's silent switch should silence it (the page asks for the "ambient" kind of sound, which newer iPhones know; older ones may behave differently). Whether people name the five ranges rightly by ear was not tested for these sounds. The keyboard does not play notes yet; that belongs with the map in words for blind visitors. The page's own checks were not run.

### The harp, for everyone (24 December)

The owner heard the three and chose the harp, for everyone, "but make it beautiful/pleasing and not too disrupting". The other two are out. What is said above about the three sounds and the trial is the record of before.

(Now in the page; replaced by the next part.) Made for 4ddf1dd8, not a trial. "Hear the map" stands under "Show", with its own volume. It is off at every visit. The code (`web/hear.js`) loads only when the button is pressed.

- **Over 24 hours** is now one very low, soft note (A 1), once for each time one comes there. Sea and land without times stay silent. The hint beside the button says so. The hint does not say that tiles still being calculated are silent too.
- **With the arrow keys**, agreed with the browser session: each step plays the note of the tile whose time is read out, and the hint names the keys.

**Checked** with other-direction.patch, Chromium, laptop and phone size. On 847d6d21: the new `hear_check.js` (28) and `words_walk_check.js`. On 3f4ca01b, shortly before: `start_walk_check.js` and `for_everyone_check.js`. On c44c3b41: `translated_check.js` (Chrome, laptop). The recording does not clip.

**Not checked:** I cannot hear it; the owner has heard the harp, but not the new low note. On a phone's small loudspeaker only the overtones of that note will come through. No real phone, no screen reader, no Safari or Firefox. The other checks of the page were not run.

### Counting instead of pitch (25 December)

The owner heard the harp and found it not functional enough: the duration cannot be told by ear, and that is the point of it. The harp stays, but how high a string is now says only which unit it stands for.

**What is known**

- Values read from pitch are rough: with one pitch per digit and five practice numbers, 80 % of the answers were within 2 of the right digit ([Walker and others 2003](https://doi.org/10.1145/1028630.1028634), full text).
- Counting works for small numbers. Eight musicians counted up to 5 quick tones mostly right, at 6 to 12 a second, and got clearly worse from 6 on ([Repp 2007](https://doi.org/10.3758/bf03193910), first half read). Listeners with less practice were almost faultless only at 4 a second (Garner 1951, as reported there).
- Repeater watches strike hours, then quarters or tens of minutes.

**What it does.** At most five plucks of a kind, four a second, a clear pause between the kinds, three strings more than an octave apart. It strikes only where the pointer or finger rests, or at a tap or an arrow key, and breaks off when one moves on. The running notes while sliding are gone; they would spoil the counting.

| Trial `hear=` | How | 2 h 30: last pluck after | Longest |
|---|---|---|---|
| `on`, Quarter hours | deep = 6 hours, middle = 1 hour, high = 15 min | 0.95 s | 2.9 s |
| `halves`, Half hours | the same, high = 30 min | 0.7 s | 2.4 s |
| `motion`, Fast motion | deep = 6 hours, then a start, a beat every hour (half a second), a high pluck on arrival | 1.25 s | 3.8 s |

- After the press the strings are played once with their meaning, because a single pluck says nothing to somebody who does not know the others.
- A line shows what is struck, a dot for every pluck, lit as it sounds: "about 2 h 30 = 2 hours + 2 quarters". It stands under the button, or over the map while the button is out of sight. "Test yourself" hides it, and the box at the pointer.
- Times are rounded, and the line says "about". Too short to count: one very short, very high tick. Over 24 hours: a quick run down to a very low string. No times: silence.
- The example of the trial has three buttons: Kolín (about 1 h), Brno (about 3 h), Košice (about 10 h 30), from Praha.

**Checked** (Chromium)

- `hear_count_check.js`: every time from 0 to 24 hours, recorded and told from the sound alone by a program: 98, 50 and 98 of as many, right in each version, also as through a small phone (nothing below 400 Hz) with noise. The first deep string was lost on such a phone; it has stronger overtones now. The program knows how high the strings are, so this shows that the sound is unambiguous, not that people hear it.
- Neighbouring plucks are 0.25 s apart (Fast motion: down to 0.125 s before the arrival); each stands at least 14 dB (Fast motion: 11 dB) above what rings before it.
- A helper session that got only the list of plucks and the page's sentences named all 21 times rightly. It called Fast motion unclear, so its sentence was rewritten and the start is now always struck. The new sentences were not tried again.
- `hear_check.js` (48), `trial_guide_check.js only=hear` and `words_walk_check.js`, laptop and phone size, on e3306125. By eye in the new design.

**Only a person can judge** whether one counts along without effort, whether it is beautiful, whether it tires after ten places, and whether a quarter can be heard as a quarter in Fast motion: there the smallest steps are an eighth of a second. No real phone, no Safari or Firefox.

**To listen:** `perception/hear/quarter-hours.mp3`, `half-hours.mp3`, `fast-motion.mp3`: the strings, then 45 min, 2 h 30, 10 h 30, 23 h 45 and over 24 hours.

## Reading map

| Branch | State | Gave |
|---|---|---|
| Order in which a picture fills | [Harrison, Dey and Hudson 2010](https://doi.org/10.1145/1753326.1753557), abstract: coarse picture first, spiralling outwards, was recognised sooner. [Slocum and others 1990](https://doi.org/10.3138/cg7n-0158-1537-6177), abstract: people like maps that appear in steps, but learn no more from them. [Gao and others 2017](https://doi.org/10.1145/3098603.3098606), abstract: people judge a page's speed well before it is complete | the page already goes coarse first and from the middle; nothing to change |
| Suggestions acted on early | [Berengueres 2025](https://arxiv.org/abs/2511.10532), full text: checking a suggestion costs about as much as pointing unless it is nearly always right | supports showing nothing of a guess (idea 1) |
| Effort where it is noticed | [Gupta 2026](https://arxiv.org/abs/2610.14056), full text: for leaving out parts of speech, simply dropping the quietest beat models of hearing on a computed score; one listener only | supports simple rules by size over models of perception |
| Hospitals | According to PubMed: [Rowe and others 2011](https://doi.org/10.1111/j.1553-2712.2011.01081.x), abstract: when the nurse orders tests before the doctor comes, stays were 37 minutes shorter in the one randomised trial; most studies weak. [Review of 226 studies, 2018 to 2025](https://doi.org/10.15441/ceem.25.172), abstract: names the same among what works. A fast lane for simple cases: [Oredsson and others 2011](https://doi.org/10.1186/1757-7241-19-43), search excerpt only | supports idea 1; nothing new to build. The fast lane is what kept searches already are |
| Operating rooms | [Stepaniak and others 2010](https://doi.org/10.1001/archsurg.2010.255), abstract: similar operations in a row need less time to prepare. [Lebowitz 2003](https://doi.org/10.1016/s0001-2092(06)60671-6), abstract: short ones first keeps the day on time | same as section 7, too little here |
| Japanese cooking research | [Nakabe and others 2021](https://doi.org/10.3390/a14020067), abstract: three dishes interlaced by a computed plan, up to 13 minutes (14.8%) quicker than cooking freely, 10 people | supports idea 2; our gain for 5 places is of the same size |
| Reading coloured maps | [Schiewe 2019](https://doi.org/10.1007/s42489-019-00026-y), abstract, 260 people: small areas are overlooked, dark is read as more. [Gilmartin and Shelton 1989](https://doi.org/10.3138/w836-5k13-1432-4480), abstract: right class named in 92% with four classes, 68% with eight. [Lloyd 1997](https://doi.org/10.3138/f342-1217-827r-0777), abstract: a colour of its own is found at once | for the look of the map: exact minutes belong in the tap, not in the colour; cities are small areas and easily overlooked. Not tested |
| Expecting the moment | According to PubMed: [Yao and Zhou 2023](https://doi.org/10.1016/j.concog.2022.103461), abstract: a steady rhythm helps people catch things in quick succession. [Mariano and others 2026](https://doi.org/10.1371/journal.pone.0351839), abstract: actions felt linked to their effect at 0.2 s, not at 0.4 s | a reaction within 0.2 s is worth aiming for; idea 6 stays below it |
| Waiting and queues: classics, labour illusion, bars | read in part | idea 3; bars dropped |
| Waiting: newest experiments | [425 people, 2026](https://arxiv.org/abs/2602.04138), results read: no time shown feels longer, a countdown frustrates more than time elapsed. [Waiting-time distributions, 2026](https://arxiv.org/abs/2602.06263), abstract: people avoid rare very long waits | nothing to build yet |
| Waiting, Chinese | [thesis, Chinese Academy of Sciences, 2018](https://openalex.org/W7126701598), abstract: the same wait in several pieces feels longer and pleases less; meaningless animation makes it longer | supports idea 2 |
| Queues served in advance | [Spencer, Sudan and Xu](https://arxiv.org/abs/1211.0618), abstract | supports ideas 1 and 6 |
| Change blindness, switching between pictures | read in part | idea 6 |
| Doubt shown on maps | [161 people, 2026](https://arxiv.org/abs/2602.00248), abstract: showing doubt lowers trust, but not where doubt is small | bears on idea 3 |
| Kitchens, workshops, setup times | first look | ideas 2 and 7 |
| Stage magic | [Kuhn and others 2014](https://doi.org/10.3389/fpsyg.2014.01392), first half of the full text: one of the strongest means is to do the work before the effect begins or after it has ended; attention drops right after a climax | idea 1 is the first; packing and preparing once the picture stands is the second, and the page does it already. The rest is deception and does not fit our rule |
| Changes too slow to see | [Simons, Franconeri and Reimer 2000](https://doi.org/10.1068/p3104), abstract: a change that comes gradually is often missed, even without any interruption | when the colours change their meaning (other direction, other day), the map must not fade from one to the other. It switches at once already, which is right |
| How long people think public transport takes | [Van Exel and Rietveld 2010](https://doi.org/10.5198/jtlu.v2i3.15), abstract, drivers around Amsterdam: they put it at 2.3 times the car journey; about half of the difference was misjudged. Against it: [Kickner, thesis on Karlsruhe](https://trid.trb.org/View/964098), German, search excerpt of the summary only: could not confirm that drivers overestimate public transport | the studies disagree, so nothing to claim on the page |
| Stage magic, French, 1894 | [Binet, La psychologie de la prestidigitation](https://fr.wikisource.org/wiki/La_Psychologie_de_la_Prestidigitation), read through a summary of the full text: whoever sees the beginning of an action completes the rest in the mind; what looks insignificant is not noticed | a warning for honesty: a half-coloured map can be taken for the whole, and a small note about missing data for nothing. Led to section 10 |
| The Japanese "ma", the interval that belongs to the piece | [Kitagawa 2010](https://doi.org/10.32287/td00025221), Japanese, abstract: among shamisen players it means plain rhythm, timing and beat, nothing mystical. [Hochin and Nomiya 2013](https://doi.org/10.1109/snpd.2013.35), abstract: sorts pauses in tea ceremony, craft and kabuki; there are also harmful ones | our harmful pauses are the still moments of sections 25 and 26; nothing new to build |
| How a wait ends | [Cockburn and others 2015](https://doi.org/10.1145/2702123.2702139), abstract: moving effort away from only the hardest moment or only the end changed nothing; both together did. [Sears and others 2018](https://doi.org/10.1177/0305735618803676), abstract: listeners expect the end more and more strongly before it comes | the longest still moment goes first (sections 25 to 27), then the end; nothing new to build |
| Endings in music | [Svanås-Hoh and others 2023](https://doi.org/10.1037/aca0000474), abstract, 123 people: the verdict on a recital of six pieces followed the average of the pieces, not the strongest moment and the end | fits showing an average over the day; it is about music, not journeys |
| Sound and picture coding | first look | idea 4 failed; order by gain per effort still open |
| Time perception | [Wearden and others 2007](https://doi.org/10.1037/0096-1523.33.3.716), abstract: a tone seems longer than an empty gap of the same length; the gap is judged at about 55 to 65% of it | short laboratory intervals with sounds, not a wait at a map. Still a warning: a busy animation does not by itself make a short wait feel shorter. Nothing to build |
| Working ahead on a forecast | [Delana and others 2020](https://doi.org/10.1287/msom.2019.0811), abstract: serving in advance shortens waits even with occasional wrong guesses. [Xu and Chan 2016](https://doi.org/10.1287/msom.2015.0573), abstract: noisy forecasts still help, but below a certain quality it is better to ignore them | supports idea 1 and its brake: prepare only the likely next step, stop at once when something is asked |
| Sound coding in steps | [Yu and others 2006](https://doi.org/10.1109/tsa.2005.860841), abstract: one file that can be cut anywhere, from coarse to exact, at almost no extra size | same thought as idea 4, which failed here because almost nothing is certain early. Not tried for the size of the data files |
| Waiting at stops, felt and real | [Fan and others 2016](https://doi.org/10.1016/j.tra.2016.04.012), abstract: without a bench, shelter or display a wait seems at least twice as long; with all three hardly longer than it is. [Dziekan and Vermeulen 2006](https://doi.org/10.5038/2375-0901.9.1.1), abstract, The Hague: a display of the minutes left makes it seem 20% shorter. [Van Hagen 2011](https://doi.org/10.3990/1.9789059725065), abstract, Dutch stations: the wait is the unpleasant part of a journey. [Walther 1975](https://openalex.org/W192038581), German, abstract: unease from 2 to 5 minutes, sharp refusal above 10 | the page has no felt times and should not mix them into real ones; equipment of stops is not in our data |
| Who waits at all? | [Fan and Machemehl 2009](https://doi.org/10.3141/2111-19), abstract, Austin: up to about 11 minutes between two buses people come at random, from 38 minutes on all of them by the timetable. [Luethi and others 2007](https://doi.org/10.3929/ethz-a-005704674), abstract, Zurich, 28 stations: some do so at 5 minutes already | the map counts the wait before departure for everybody, right for frequent lines; for rare ones that wait is spent at home. Already used, with a finished trial, in `ideas/games-film.md`, section 17 (found there first) |
| A melody recognised in its variations | [Marvin and Laprade 1987](https://doi.org/10.2307/843709), abstract: people recognise a tune by its rise and fall, even when the single steps are changed. [Welker 1982](https://doi.org/10.1037/0096-1523.8.3.435), abstract: from variations alone listeners put together the theme they never heard | fits a second map drawn over the outline of the first (onion skin, `ideas/games-film.md`, section 25); no idea of its own |
| Orchestration: which instrument covers which | [McAdams and others 2022](https://doi.org/10.30535/mto.28.3.6), abstract: composers group and separate instruments so that melody and background stay apart. [Fischer and others 2021](https://doi.org/10.1525/mp.2021.38.5.473), abstract: different instruments are easier to tell apart than similar ones | asked here: what covers what on a phone? The card covers a spot tapped in the upper part of the map (seen at 360, 390 and 412 pixels width, state fa0cb389; the map does not move). Already found, with a finished trial, in `research/small-screens.md` (claude/research-reading-maps); dropped here |
| Colours read against their surroundings (looked at because of absolute and relative pitch) | already covered by `research/reading-maps.md` (claude/research-reading-maps) | dropped |

Refused automated access and left alone: the thesis by Fish (Michigan State), Rensink's review of 2002 at Cogprints, the Utah copies of the toggling papers.

## 4. The first colours on a slow line

**Finding.** Without a place the page asks for the walks of the whole view at once, 10 MB at phone size, where the page opens on the whole of Europe. A place chosen meanwhile has its timetables wait behind them.

**Change** (`mayLoad` in `web/regionmap.js`, `slowLineBytesPerSecond` in `web/settings.js`), only where the first large file came slower than 1.5 MB/s:
- without a place, the walks come one file at a time;
- the timetable that every search needs is loaded early;
- with a place, the finer walks wait until the region's times are there.

**Measured** with a server that shares one slow line among the page and all workers. Phone size, first visit, 19 countries; the street map came past the brake. Place: Frankfurt, chosen 8 s after opening. Seconds from the choice to the first colours / to the whole view, one run each:

| line | map | rule off | rule on |
|---|---|---|---|
| 4 Mbit/s | goes to the place | 31.6 / 38.9 | 7.3 / 33.5 |
| 4 Mbit/s | stays on Europe | 24.7 / 61.0 | 7.2 / 59.4 |
| 10 Mbit/s | goes to the place | 8.6 / 11.8 | 2.7 / 13.6 |
| 10 Mbit/s | stays on Europe | 6.1 / 21.3 | 2.0 / 20.8 |

- The values are the same in every tile.
- The grey map without a place was complete later through this, 14.3 s instead of 10.8 (10 Mbit/s) and 30.2 instead of 25.1 (4 Mbit/s); the outlines below more than make up for it. In one of the four cases the whole view is complete 1.8 s later.
- On a fast line (200 Mbit/s) the rule does not apply.
- Long lists only gain from the first two points. A real phone was not tried.

**The grey map without the walks.** Where the tiles lie is in `shapes.bin`. The workers now send that first (`sendOutline` in `web/tileworker.js`); residents, nearest stop and the stops within walking distance follow with the walks. Grey map complete, seconds after opening: 3.2 instead of 14.3 (10 Mbit/s), 5.8 instead of 30.2 (4 Mbit/s), with 2.2 MB instead of 13.2 loaded by then. The walks are still loaded afterwards, so the visit as a whole is not smaller. The first colours are as fast as before (three alternating runs at 10 and 200 Mbit/s each, differences of up to 0.3 s in both directions), same values. Until the walks of a region are there, a tapped tile shows its coordinates instead of the nearest stop, and no residents.

**The shared timetable early on every line**, not only on slow ones (idea and figures: `ideas/networks.md`), except with data saving on.

**A search that never started.** With a place chosen in the very first moments, before the station files were there, the page could stay at "Working out the tiles…" for good: the search worker was started twice, and the second start cleared away the search waiting for the first. Seen in most tries at 200 Mbit/s, also in the state before these changes; a visitor coming back with a kept place was not affected (6 of 6 tries). After the repair (`searchStarting`) 8 of 8 tries finished.

**On the state for the launch (21 countries, additional timetables for Paris and Lyon).** `perception/patches/first-colours.patch` fits commit 527a2ae1, `web/` only. It holds the rule above, the outlines, the early shared timetable and idea 8. Two things changed against the text above:
- The outlines are sent first only on a slow line. On a fast one they cost time when a place was chosen at once: first colours 4.3 to 5.0 s instead of 3.5 to 3.9 s, three runs each (measured one state earlier, c89fda38).
- Near Paris and Lyon a region waits until the walks to the additional stops are known, and only then decides which timetables it needs.

Phone size, 4 Mbit/s, Frankfurt chosen 8 s after opening, seconds to the first colours / to the whole view, two runs each:

| map | without | with |
|---|---|---|
| goes to the place | 43.1, 43.2 / 53.7, 53.3 | 15.3, 15.4 / 40.1, 40.4 |
| stays on Europe | 31.3, 30.9 / 73.9, 73.5 | 10.2, 7.9 / 71.0, 70.7 |

- Fast line (200 Mbit/s), first colours, four runs each: chosen after 2 s 3.5 to 4.0 s without, 3.3 to 4.0 s with; chosen at once 3.2 to 3.6 s without, 3.2 to 3.7 s with. No difference.
- Same values and same nearest stops, compared at about 3,600 points in each of six views around Paris, Lyon and Frankfurt with one to three places; phone to the places, laptop from the places; also on the slow line.
- List of 49 places, same values. Time: no clear difference (laptop, four runs each: 45.8 to 55.9 s without, 46.1 to 55.6 s with; phone size, one run each: 57.9 and 52.3 s). Highest memory of the whole browser: laptop 2228 to 2317 MB without, 2275 to 2430 MB with, on average 86 MB (4%) more; phone size, one run each, 1907 and 1861 MB.
- The full comparison with the search over whole timetables was run one state earlier (without Paris and Lyon): 12 of 75 points failed, the same 12 with and without the patch. It was not repeated on the state for the launch.
- The checks for kept searches and kept pictures pass, but only after a repair: they took the new file `regions-set-paris-lyon.json` for the folder with the regions, and opened the timetables without the sets. The repair is `perception/patches/checks-with-sets.patch`.

**The estimate with 19 countries.** 12 of its 78 regions have other tiles now. `perception/repack-estimate.py` carries the numbers over by hexagon; new or changed hexagons get no estimate (8% of all). ESN list: 93.5% of the estimated tiles in the final colour, the rest one step off, 4% of the tiles in view without an estimate.
