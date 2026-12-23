# Ideas from living things: how they find ways, build networks and agree on a place

Working note, 23 December 2026. All figures: Germany alone, Monday to Thursday, **from** the places, average by day (night left out). Programs: `living-navigation/measure/`.

## In short

| | Idea | Kind | Trial | State |
|---|---|---|---|---|
| 1 | **A map in the head:** a small file from which the page estimates the whole country at once, while the exact values are still being worked out | method, bold | works far away, weak near the place | passed on |
| 2 | **A meeting place that takes a long trip more seriously:** square the times before averaging | method | clear gain | passed on as a proposal; it changes what the map says, so the owner decides |
| 3 | **Taxi drivers think of the hard junctions first:** which place to calculate first | inspiration | order alone brings little | not passed on; it led to idea 1 |

## 1. A map in the head

**Principle.** People do not keep every road in mind. They know a few anchor places and how these hang together, plan finely where they are and roughly where they are going, and fill in the rest on the way.

**Sources**
- [Wiener and Mallot 2003](https://typeset.io/pdf/fine-to-coarse-route-planning-and-navigation-in-regionalized-v6j4iqrub3.pdf): two experiments in virtual surroundings; regions steer the choice of route; the authors propose planning "fine to coarse". Read only as an excerpt.
- [Couclelis and others 1987](https://doi.org/10.1016/s0272-4944(87)80020-8), the anchor-point idea. Not read, only cited by others. It is called a hypothesis by its authors.
- [Stachenfeld and others 2017](https://doi.org/10.1038/nn.4650): the hippocampus as a map of what comes next, grid cells as its compressed form. Read only as an abstract. A theory; I found no direct test of the part about grid cells.
- Against it: whether people have a map with distances or only a net of links is disputed ([Peer and others 2021](https://pmc.ncbi.nlm.nih.gov/articles/PMC7746605), excerpt). Our trial does not depend on it.
- Computer science has relatives: landmark tables for road networks ([Engineering Oracles for Time-Dependent Road Networks](https://arxiv.org/abs/1511.08303), excerpt), and the best places to change that the regions session already lists. So the method is not new; its use as a first picture is what I propose.

**Here.** A file holds 256 big stations, the average minutes between all of them, and for every inhabited cell of about 5 km² its two gateways: which big station, and how many minutes it adds. Estimate = minutes to the gateway + between the stations + from the gateway, the smallest over the choices. The added minutes are fitted to exact results, so waiting is not counted twice.

**Trial: 240 test tiles against the exact engine,** compared at 5,000 cells drawn by residents

| Big stations, gateways | File, packed | Right colour step | At most one step off | Middle error |
|---|---|---|---|---|
| 64, 2 | not packed (273 kB raw) | 77% | 98% | 25 min |
| 128, 2 | 140 kB | 79% | 99% | 23 min |
| 256, 2 | 193 kB | 80% | 99% | 21 min |
| 256, 2, place known only by its cell, numbers rounded as in the file | 193 kB | 78% | 99% | 23 min |
| for comparison: straight distance only | none | 32% | 81% | 104 min |

- By distance in time (row 4): **under 2 hours 43% right, middle error 15 min;** 2 to 6 hours 62%, 17 min; above 6 hours 83%, 25 min. Most of the country lies above 6 hours, which flatters the total.
- For one test place in ten, fewer than 67% of the cells are right; the worst place has 26%.
- **Lists:** 8 places, nothing calculated yet: 92% of the cells in the right step. Today's kind of interim picture, the average of the places that are finished: 49% after the first of 8, 67% after 4. Finished places plus the estimate for the rest: 93% and 95%.
- **Speed:** 3.6 ms per place in a browser on this computer, 12 ms with painting; 56 ms with the processor slowed four times. The prototype of the new version needs 3 to 5.6 s from opening the page to its first colours (its own figures).
- **Not good enough to choose a place by:** the best cell of the estimate is 8 to 20 minutes (middle) worse than the true best. The best of its first 20 cells is on average 0 to 2 minutes worse.

![Above the estimate, below the exact values, three places](living-navigation/estimate-and-exact.jpg)

Trial page: `living-navigation/map-in-the-head.html` (needs a local web server). A place can be **dragged** and the whole country follows.

**What it would mean.** Colours at once after a tap; the exact values replace them, first near the place, where the estimate is weak. The estimate must look different and be named as one, and the tile card should give no minutes from it.

**Where it breaks down.** A head forgives being wrong; a map is believed. Other days, tickets and "to the places" each need a file of their own. Not tested: other countries, islands, own parts of the day, whether visitors like it. For all countries the file grows with the cells; larger cells far from the place would be the way out.

## 2. A meeting place that takes a long trip more seriously

**Principle.** Two pigeons with different ways home fly in the middle while the ways are close. When they are too far apart, one leads or they part: averaging works only while the disagreement is small.

**Sources**
- [Biro and others 2006](https://doi.org/10.1016/j.cub.2006.08.087), read in full: 48 paired flights of 22 birds. Middle way up to about 575 m between the two habitual routes, one leads beyond. 13 pairs split up.
- [Sridhar and others 2021](https://doi.org/10.1073/pnas.2102157118), abstract only: flies, locusts and young zebrafish switch from averaging to choosing.
- Swarms of bees choose by a quorum, not by an average ([Seeley and Visscher 2004](https://doi.org/10.1007/s00265-004-0814-5), abstract only).

**Here.** The average hides one person's very long trip; "Longest trip" lets one person decide everything and ignores weights. Between them: the root of the average of the squared times. A trip twice as long counts four times. Weights still count.

**Trial:** 300 random groups per row, best cell of 12,000 inhabited ones. Minutes, averages over the groups.

| Group | Longest trip above the best possible: average → **squared** | Average rises by: **squared** (longest trip rule) |
|---|---|---|
| 2 people, anywhere | 90 → **15** | **6** (18) |
| 2 people, homes within 120 km of one point | 56 → **12** | **6** (15) |
| 3, anywhere | 63 → **31** | **5** (31) |
| 3, within 120 km | 38 → **19** | **3** (18) |
| 5, anywhere | 55 → **36** | **3** (28) |
| 5, within 120 km | 30 → **19** | **1** (17) |

An earlier round on other cells gave the same picture (2 people anywhere: 73 → 13 for 5 minutes).

**The bees' rule failed.** "Good as soon as all but one can reach it well" leaves the last one with 139 minutes more than necessary (3 people, anywhere). All bees of a swarm want the same; people in a group do not. That is where the comparison breaks down.

**Against it.** The number on a tile would no longer be an average anybody travels: colour by the squared value, but name each person's own time. A third choice beside "Average" and "Longest trip" is one more thing to understand. The research on reading maps found real choices nearest to the plain average. Compromises of this kind are old in location planning ([Halpern 1978](https://doi.org/10.1287/mnsc.24.5.535), title and excerpt only).

## 3. Taxi drivers think of the hard junctions first

**Principle.** London taxi drivers do not plan street by street. They settle the junctions that matter most first and fill in the rest.

**Source.** [Fernández Velasco and others 2025](https://doi.org/10.1073/pnas.2407814122), first half read: 43 drivers, 315 routes. **Weaker than the headlines:** it is inferred from pauses while speaking; the direct effect of a junction's complexity misses significance (p = 0.066); the comparisons that carry the claim have p = 0.02 and 0.005.

**Trial.** Lists of 8, picture after one place: middle place first (as now) 49% right, random 45%, farthest first 34%. After four: 67, 75 and 71%. No order comes near what the estimate does. The present order can stay.

## Checked and dropped

- **Slime mould and railways.** [Tero and others 2010](https://doi.org/10.1126/science.1177894) grew networks as long and as sturdy as Tokyo's (1.75 ± 0.30 against 1.8 times the shortest possible net, 21 trials; excerpt). Similar on average is not better, and the trials scatter widely. [Becker 2011](https://doi.org/10.1109/cec.2011.5949630) (abstract) concludes that ordinary algorithms may be the better choice for such networks. Japanese searches found the authors' own reports, no independent repetition.
- **Strengthening what is used (ants, slime mould) to shrink the shared table.** Not tried: the table is exact, holds 0.7 to 0.8% of the rides, and its marks take 0.09 to 0.21 MB. Even a table half the size would hardly be felt.
- **Replay:** the brain is thought to go again over what is both likely to be needed and worth improving ([Mattar and Daw 2018](https://doi.org/10.1038/s41593-018-0232-z), abstract; a model). It fits the choice of what to prepare in the background, but we have no data on what visitors do next, and by our own rule collect none.
- Rivers, leaves and blood vessels: not looked into.

Searched in English, Japanese and Chinese. The Chinese search led to the London studies and two reviews of cognitive maps, nothing for us.
