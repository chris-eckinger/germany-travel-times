# Ideas from what people notice: waiting, stage magic, kitchens, sound compression

Working note, 23 December 2026. `SPEC.md` ranks above it. Nothing here is on the page. Programs: `perception/`.

## In short

| | Idea | Kind | Trial | State |
|---|---|---|---|---|
| 1 | **The kitchen starts before the order:** calculate while the visitor is still choosing | method | first colours after 0.8 s instead of 3.9 s | works |
| 2 | **Serve the whole table at once:** calculate a list together and show a region only when all its places are in | inspiration, became a method | whole view after 2.2 to 2.9 s instead of 4.6 to 5.6 s, same travel times | works in the search; not built into the page |
| 3 | **An estimate looks like an estimate, and is corrected once** | rule from the sources | not tried with people | answer to two neighbouring sessions |
| 4 | **Colour only what is already certain** (sound compression) | method | almost nothing is certain early | failed |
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
