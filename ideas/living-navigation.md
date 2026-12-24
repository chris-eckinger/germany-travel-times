# Ideas from living things: how they find ways, build networks and agree on a place

Working note, 23 December 2026. All figures: Germany alone, Monday to Thursday, **from** the places, average by day (night left out). Programs: `living-navigation/measure/`.

## In short

| | Idea | Kind | Trial | State |
|---|---|---|---|---|
| 1 | **A map in the head:** a small file from which the page estimates the whole country at once, while the exact values are still being worked out | method, bold | works far away, weak near the place | passed on |
| 2 | **A meeting place that takes a long trip more seriously:** square the times before averaging | method | clear gain | passed on as a proposal; it changes what the map says, so the owner decides |
| 3 | **Taxi drivers think of the hard junctions first:** which place to calculate first | inspiration | order alone brings little | not passed on; it led to idea 1 |
| 4 | **Think ahead at the fork:** calculate a tapped tile while the visitor still reads its card | method | clear gain, same result | joined with the same idea of the session on music, magic and waiting |
| 5 | **Veins of a leaf:** draw what carries the trips of a place | inspiration, bold | the picture explains the map; only roughly calculated | noted for later |
| 6 | **"About as long as to X":** name a known city as a yardstick | inspiration | fails where it matters most, under 2 hours | not passed on |
| 7 | **The country redrawn by travel time:** places move as close together as the train brings them | inspiration, bold, with a trial page | the picture holds: three numbers per cell predict 76% of the colour steps | shown to the lead session |
| 8 | **What the night takes away:** beside a place's score, how much slower it gets after 8 pm | small addition to the ranking | differs from 20 to 97 minutes between places and hardly follows from the daytime figure | sent to the lead session as a suggestion |
| 9 | **Hours together:** for a meeting place, say how long everyone would have there on one day | a figure beside the result, not a new rule | shows what the averages hide: for two random homes in Germany, two pairs in five have no place with four hours together | handed to the session on reading maps for a trial |
| 10 | **Connected like …:** describe a place by naming a known one, "connected about as well as Göttingen" | a second way to read a ranking | works between towns: twins also match at night, which was not used to find them; fails for villages named after big towns | sent to the lead session |
| 11 | **Around you:** you stay in the middle, every place keeps its direction and moves to its real travel time | inspiration with a trial page; a second view for one start | exact, unlike idea 7; hour rings can be read without a legend; readers did well with such maps in two studies | sent to the lead session |
| 12 | **When trains are late** (second field: siting of ambulances and warehouses): is the best meeting place still best? | check | yes, nearly always; trusting the timetable costs under a minute on average for ESN cities | nothing to build |
| 13 | **A home with a second way:** how much longer trips get when trains skip the nearest station | check | homes differ a lot (0 to 26 minutes), but a safer home costs more every day than it saves | not proposed |
| 14 | **Equally good, but for whom?** (third field: choosing between nearly equal designs) Say what changes for each person between two tapped tiles | small addition to the tile card | in about half the groups of 3 to 5 a second area of nearly always the same colour typically makes one trip over an hour longer and another about as much shorter | proposed in its small form; no reader has tried it |
| 15 | **Has something silently gone missing?** (fourth field: quality control in factories) Compare every new timetable with the last one before it goes out | check while preparing the data | counting trips per small area takes a second and finds missing or shifted buses in all 24 tests; twelve searches are only needed for lost walks |
| 16 | **Predict each walk from the neighbours** (fifth field: laser scanning, image formats) | method | Germany's walking files 62 to 24 MB without loss, tiles ready after 13 instead of 27 s at 20 Mbit/s; for the always-on page walks in steps of 10 s: 129 to 103 MB, 99.97% of the hours in the same colour step | works; not in the page |
| 17 | **What do the lost trips have in common?** (sixth field: how doctors trace an outbreak) | check while preparing the data | names the cause of Germany's lost on-demand buses by itself (89 times as often, 77% of the losses), is silent about it after the repair and in 20 other countries; 20 seconds per kind of day |
| 18 | **The same train in two files** (map makers: decide by place and time, let a third trait judge) | joining countries | trains listed twice on a weekday 61 → 28, no ride lost; train numbers confirm the merges; joining Finland and Norway in 5 seconds instead of over 10 minutes; as a patch, `living-navigation/joining.patch` |
| 19 | **Travelling together:** animals in loose groups join up on the way, not only at the goal. How much of the way do people share? | a note beside a tapped tile, not a new rule | 5 minutes more on the way buy an average of 12 minutes more together, 20 or more in one group out of four; a few groups gain well over an hour; not enough to colour the map differently |
| 20 | **Birds wait for the wind:** nobody leaves the house at a random minute | a sentence beside the minutes; the colours stay | the wait for the first departure is about 30 of the minutes shown, and up to an hour at rarely served stops; trips under 2 hours show 90 minutes on average where the timetable says 70 |
| 21 | **Who travels far stays long** (foraging): colours that say what a trip is good for | words beside the legend | up to 1½ hours works for an evening, up to 3 hours for a day out; true for one place and for the "longest trip" view, wrong for a group's average |
| 22 | **A step to the side** (bacteria climb towards food): does a home nearby have shorter trips? | figure in the tile card | 11.8 min within 2 km, but "nearer to the station or the busiest stop" already gives 9.4; dropped |
| 23 | **The map in words** (how blind people learn a space) | text for screen readers, made from the finished map | eight directions and twelve towns: right colour range for 78 to 79% of residents; patch prepared, off by default |
| 24 | **The lean season** (animals need a home that also feeds them in the poor months): is a home that is good on a weekday also good on a Sunday? | check | yes, nearly always: Sunday is 3 minutes longer for half of the homes, over 15 for one in ten; dropped |
| 25 | **The pigeon's one way home:** do our minutes hold for somebody who always uses the same stop? | check, and one line for the tile's card | yes: the same stop costs nothing for half of the trips, over 0.6 minutes for one in ten. But it must be the right one: starting at the nearest stop costs 5 minutes or more for 4 to 14% of residents in cities, 20 to 36% in the country; patch "Best stop" prepared, off by default |
| 26 | **Room to live:** where is it quick to get to and not crowded? | a switch that fades crowded tiles | picture made, nothing built; travel time alone doesn't answer it. Suggestion for the owner |
| 27 | **Home before dawn** (bats): when does the last trip home leave? | a line in the tile's card, or a second map | half of the homes 30 to 120 minutes away: midnight; two homes equally far by day differ by over an hour in 26%. Patch prepared, off by default |
| 28 | **The bees' dance:** pass a find on to the others in one breath | a button on the tile's card that copies the result as text | example written, nothing built; suggestion for the owner |
| 29 | **The chimpanzees' breakfast:** does the average hold for somebody who must be there at 9:00? And who gets there for an early shift? | check | yes, it holds: usually a few minutes less than the average. The first trip only matters at weekends |
| 30 | **The troop goes at the pace of its small ones:** is the map still right for somebody who walks slowly? | check | yes: at 3.4 instead of 4.8 km/h half of the trips take 3 minutes longer, and the order of homes stays |
| 31 | **Asleep on the way** (frigatebirds): which far places can be reached overnight in one vehicle? | check | about one far pair in three, with a stop up to 30 km away; noted for a map of more countries |
| 32 | **When to stop looking** (animals leave a patch that no longer pays): how much quicker could any other place still be? | one line in the tile's card, no tile named | within the best colour a tile is typically 15 to 20 minutes behind the best for groups across the country, 6 for two workplaces; suggestion for the owner |
| 33 | **Bats call rarely while the prey is far:** search exactly nearby and more coarsely for long trips | method | no: 2 to 7% fewer entries, no faster; dropped |
| 34 | **Minutes as they feel** (some monkeys would rather wait, others rather travel): does the map change when waiting and walking count more? | check | hardly: at most 1.5% of the pairs of homes swap; the real minutes are enough |
| 35 | **Deer still stop at the Iron Curtain:** is the former border in the timetable too? | story, picture | yes: about 9 minutes longer across it, and nowhere else when the line is moved |
| 36 | **Honest signals:** an advert says "only 30 minutes" | check | the average with waiting is about 41 minutes; adverts still put homes in the right order |
| 37 | **A safe detour:** 8 or 12 minutes for every change | check | 7 and 11 minutes more on trips of 60 to 90; the map stays the same |
| 38 | **A map in the head has few drawers:** how many colours does a visitor see at once, and what if there is only one? | improvement of the trial "Best areas in detail" | with several places a region often shows a single hue; counting from the shortest time *in view* tells nearly twice as many tiles apart there. Passed on |
| 39 | **Few landmarks are enough?** Do printed times ("Erfurt 2:03") help to judge the land around? | check of the trial "minutes at the summits" | no: the land around takes 13 to 44 minutes longer than the number, depending on the zoom; the colours say it better |
| 40 | **Whiskers:** on a phone, rest a finger on the map and slide it; the minutes run along | a trial for the page, patch ready | works on a simulated phone; tap, swipe and pinch stay as they are. A laptop has this already with the mouse |
| 41 | **Finches see two colours where there is one row of shades:** does a colour border on our map mean a real jump in time? | check | mostly not: near the place half of the borders stand between tiles less than 5 minutes apart. Nothing to change; idea 40 lets a visitor feel it |
| 42 | **Eyes for snow and dark:** can the colours still be told apart in the sun? | check, calculated | in the shade yes; in full sun on an ordinary phone the shades nearly melt together, first the dark ones. Stronger tiles hardly help |
| 43 | **Torpor:** does the page rest when nobody does anything? | check | yes: no drawing and practically no processor time |
| 44 | **The fly's eye spends its shades where the light is:** are our 15 shades where the travel times are? | check | for one place 6 are in real use, for a group 2 to 5. Supports idea 38 |
| 45 | **Bees fly rounds:** is the best home for three daily stops another one when they are visited in one round? | check, calculated | hardly: the usual average costs 2 minutes a round in the middle, 8 or more in one case of ten. The usual map will do |
| 46 | **Monkeys with several sleeping trees:** one holiday base or moving on? | finding, an example for the page | four towns in a region: about 8 hours on the way from one base, 4 when moving on |
| 47 | **The spider's detour:** trips that start by going away from the goal | finding, a story | rare under an hour; at 2 to 4 hours about 1 departure in 11 begins with a ride that ends more than 5 km farther off |
| 48 | **Birds visit before they settle:** does one trial trip tell which of two homes is nearer in time? | finding, a story | 10 to 15 minutes apart on the map: 19% wrong at a chance minute, 8% when leaving for the connection |
| 49 | **A rat's home base:** "I don't know the region. How do I get a feeling for it?" | finding, a sentence for the page | enter the main station: that one map shows which homes are well connected to the whole region (rank agreement 0.96; a chance place 0.85) |
| 50 | **The swarm's stop signal:** "We go back and forth between three places" | finding, a sentence for the page | the averages are mostly a tie, the people are not: between two such places one person gains or loses 22 minutes in a region, 34 to 93 across the country |
| 51 | **"Does 48 minutes feel long?"** | finding, no feature | it depends on how often: daily to work 15 days a year, once a month less than one |
| 52 | **"Which trips do I forget?"** | finding, a line of text | people leave out nearly half of what matters to them, and names of categories help; the rare trips move the best area little |
| 53 | **"I only want somewhere quieter. Where do I start?"** | finding, a sentence for the page | start from the trip you make today and tap outwards from its edge; by public transport a village-like place starts at about 51 minutes from the centre of a large town |
| 54 | **"One of us may not come"** | finding, a sentence for the page | give that person half a weight: at most 4 minutes lost on average, whether they come or not |
| 55 | **"We meet every month: same place or not?"** | finding, a sentence for the page | two people: two places in turn, almost the best average and fair over time; from three on it brings little |
| 56 | **"What do my parents not understand?"** | finding, a repair to consider | the words that explain the colours are among the smallest on the page: 10.5 pixels on a phone |
| 57 | **"I'm new in town and know two places. Which third one?"** | finding, corrected | the main station: it opens more of the city than 95 to 100% of other places; after that, one 25 to 45 minutes away rather than one nearby |
| 58 | **"With a pram, a wheelchair or a suitcase: what changes for me?"** | finding, a sentence for the page | not the ride, the changes: count about 5 minutes more for each, on a direct trip nothing |
| 59 | **"Everything is purple. What now?"** | finding, a sentence; a gap in the slider | normal for groups across the country; the slider "Show tiles" brings out the good area, but its first positions show an empty map |
| 60 | **"I looked yesterday. What should the page remember?"** | repair, patch ready | the places yes, the slider no: whoever left it at the far left finds a grey map the next day |
| 61 | **"I want to live between work and nature"** | finding | entering a stop in the hills works; but homes near both exist only where the hills begin at the edge of the city |
| 62 | **"I always take the same way"** | finding, a sentence for the page | the map shows no ways, but other goals for the same time: set the slider to your usual trip |
| 63 | **"We move together, and each has a different idea"** | finding, a sentence for the page | two places more than about 75 minutes apart: no home within 45 minutes of both. One tap shows it |
| 64 | **"Which number should I tell somebody else?"** | finding, a sentence for the page | not the average: for three people in four it is more than 30 minutes off their own time |
| 65 | **When the map in the head is wrong** (sailors, birds, taxi drivers) | finding, a sentence for the page | people test a map with a trip they know; ours then says 6 to 15 minutes more, because it counts the wait. Say so first |
| 66 | **Two maps joined into one** (grid cells, taxi drivers, the wall in the head) | finding, a sentence for a story | the border is in the timetable too: at about the same distance the way across takes 8 to 28 minutes longer; seven comparisons |
| 67 | **When animals stop searching** (house-hunting ants, people under time pressure) | two sentences and a picture | look around before you must; two workplaces 15 to 60 km apart: ten more minutes each give five times the homes |
| 68 | **How large is an hour?** (bees, ants, tides) | finding, one sentence for explaining | the first hour takes you about 20 km, the second 40 more, each later one about 60; the colour steps already grow with the time |
| 69 | **Look ahead at the fork, for free** (rats, eyes and hands) | method | once a map stands, the other direction and the other days load **0 bytes**; panel opened 6 s before the press: complete after 1.3 instead of 5 to 7 s; an unused guess wastes 6 to 7 s of computing | patch for phones with one place, needs a yes |
| 70 | **The right scouts first** (quorum in ants, bees and fish) | method | a list calculated in another order: halfway through, 56 instead of 34% of the map has the right hour, same values; for two places the best area comes 2 to 3 s sooner | two small patches |
| 71 | **Forget the edges first** (what brains and jays keep) | finding, method | a phone's store is full after 8 or 9 searches, since each now holds 22 countries: with three places going back to an earlier view takes 11 to 18 s, with twice the room 4 to 6 s; half of each search is out of view | finding for the builders |
| 72 | **Marks on visited flowers; searching near a find** (bumblebees, slime mould, hunters) | checked | the marks exist already (games and film, 41); zooming in on a find takes 0.2 s, on a slow line 2 s | nothing to build |
| 73 | **Has the page outgrown its other limits?** (body size) | checked, method | no: 7 views on a phone, nothing thrown away; the next to be reached is the one for the largest tiles, 40 of 50 MB; about a quarter more tiles and views take longer | to know before more countries come |
| 74 | **Better than what I have** (bumblebees, starlings) | checked | the page has it: "Where is it quicker than here?"; the figures show why it is needed: half of the better homes nearby wear the same colour as the present one | nothing to build |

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

**It can be calculated quickly.** The session on genetics and web search keeps two sums per station (times and squared times) and found on 3, 8 and 49 places: 5 to 10% of the tiles in another colour, never more than one step, the best tile right in six of six cases. No second search.

**The bees' rule failed.** "Good as soon as all but one can reach it well" leaves the last one with 139 minutes more than necessary (3 people, anywhere). All bees of a swarm want the same; people in a group do not. That is where the comparison breaks down.

**Against it.** The number on a tile would no longer be an average anybody travels: colour by the squared value, but name each person's own time. A third choice beside "Average" and "Longest trip" is one more thing to understand. The research on reading maps found real choices nearest to the plain average. Compromises of this kind are old in location planning ([Halpern 1978](https://doi.org/10.1287/mnsc.24.5.535), title and excerpt only).

## 3. Taxi drivers think of the hard junctions first

**Principle.** London taxi drivers do not plan street by street. They settle the junctions that matter most first and fill in the rest.

**Source.** [Fernández Velasco and others 2025](https://doi.org/10.1073/pnas.2407814122), first half read: 43 drivers, 315 routes. **Weaker than the headlines:** it is inferred from pauses while speaking; the direct effect of a junction's complexity misses significance (p = 0.066); the comparisons that carry the claim have p = 0.02 and 0.005.

**Trial.** Lists of 8, picture after one place: middle place first (as now) 49% right, random 45%, farthest first 34%. After four: 67, 75 and 71%. No order comes near what the estimate does. **Corrected in section 70:** an order that makes the finished places a fair sample of the list is clearly better.

## 4. Think ahead at the fork

**Principle.** A rat that stops at a fork runs along the possible ways in its head before it chooses. It does so for the few ways in front of it, not for the whole maze.

**Sources.** [Johnson and Redish 2007](https://doi.org/10.1523/jneurosci.3761-07.2007), abstract only: place cells in rats at a decision point sweep ahead, first down one path, then down the other. [Redish 2016](https://doi.org/10.1038/nrn.2015.30), a review, not read.

**Here.** Today a tap on the map opens a card, and the calculation starts only with "Add". Between the two the computer is idle. Trial: start with the tap. Three small changes in a copy of `main.js`.

**Trial:** published page, Germany, three places one after the other, "Add" pressed 1.5 s after the tap. Seconds from "Add" to the finished map, middle value (all values):

| | As now | Thinking ahead |
|---|---|---|
| First place, 3 visits each | 6.3 (5.4 to 6.3) | **5.0** (4.6 to 5.8) |
| Second and third place, 3 visits each | 4.3 (3.4 to 7.5) | **2.9** (2.5 to 3.7) |
| A wrong tile tapped 0.6 s before, 2 visits each, all places | 6.8 (5.0 to 11.1) | **5.2** (4.0 to 6.2) |
| Window of phone size, 1 visit each, all places | 5.5 (3.8 to 6.1) | 4.9 (4.8 to 5.1) |

- The gain is about the time the visitor hesitates. A sample of the finished values (every 97th tile) was the same in all visits.
- A wrong tap does not show as a delay in the middle, but the times scatter widely. In principle the wrong place holds up the right one until it is done.
- The session on music, magic and waiting found the same from the other side: with the first search result calculated ahead, first colours after 0.8 instead of 3.9 s. One mechanism should serve both.

**Where it breaks down.** A rat's thought is cheap. Here every tap that only asks for a time costs a full calculation, on a phone also battery. So: not on phones without a real one tested, or only after a short rest. Not tested: many countries, a real phone.

## 5. Veins of a leaf

**Principle.** In a leaf or a body a few thick vessels feed many thin ones. A classic rule for vessels says the flow grows with the cube of the width, so thin branches stay visible beside the trunk.

**Source.** [Murray 1926](https://doi.org/10.1073/pnas.12.3.207), the origin of that rule; not read, known from later use. The rule is an ideal, derived from least work.

**Trial.** With the file of idea 1 each place gets a tree: which big station its trips pass, width by the residents behind it. In 40 places:

- Middle place: **one** station lies on the way to at least half of all residents, three or four on the way to a quarter each.
- The three largest first stations together carry 99% (middle), 81% in the lowest tenth.
- With width in proportion to the share, only the trunk is seen. With the vessels' cube root the whole net is.

![Four places: the branches that carry their trips](living-navigation/veins.jpg)

**What it could mean.** An answer to "why is it quick there and slow here?", on request for one place. **Against it:** the lines are inferred from average times (up to 20 minutes slack), not from real trips; the lines hide the colours; for several places the trees overlap. A real version would need the engine to remember where each trip came from. None of the three goals needs it, so it waits.

## 6. "About as long as to X"

People and animals judge by landmarks. Known things help with unfamiliar measures ([Hullman and others 2018](https://doi.org/10.1145/3173574.3173608), abstract only; weights and volumes, not travel times). Trial: is there one of 40 large cities (at least 25 km apart) whose time from the place is within 10%?

| Time | under 1 h | 1 to 2 h | 2 to 4 h | 4 to 6 h | 6 to 10 h |
|---|---|---|---|---|---|
| A fitting city exists | 12% | 48% | 88% | 99% | 98% |

Meeting and living are mostly decided under 2 hours, where it fails. And it helps only those who know the trip to X.

## 7. The country redrawn by travel time

**Principle.** Does a head keep a true map, a net of links, or something in between? One proposal: a flat map, bent until its distances fit the ways one has gone.

**Sources**
- [Baumann and Mallot 2023](https://doi.org/10.1371/journal.pcbi.1011748), abstract only: people learnt a maze with "wormholes". A bent flat map predicted their short cuts as well as a net of links did. Equally well, not better.
- The picture is not new: [Spiekermann and Wegener 1994](https://doi.org/10.1068/b210653) drew Europe by rail times (abstract). A [comparison for Germany 1990 to 2020](https://doi.org/10.1007/s42489-023-00151-9) (abstract, 2023) finds usual maps **easier to read**, while such pictures may show some properties better. What I add is the climb and every inhabited cell of 5 km².

**Here.** Every cell gets a point on a plane and a "climb": the minutes to get away from there, waiting included. Travel time = distance on the plane + both climbs. All of it is fitted to the times from 512 big stations.

![Left the map, right the same places by travel time; the bar is one hour](living-navigation/country-by-time.jpg)

**Trial,** same 240 test tiles and 5,000 cells as in idea 1:

| Per cell | Right colour step | At most one off | Middle error | Under 2 h right |
|---|---|---|---|---|
| point on a plane + climb (3 numbers) | 76% | 99% | 26 min | 35% |
| point in 3, 5, 8 dimensions + climb | 77, 79, 79% | 99% | 25, 23, 23 min | 40 to 42% |
| 8, 16, 32 broad patterns, as grid cells are thought to work | 78, 80, 81% | 99 to 100% | 24, 21, 21 min | 10, 31, 50% |
| for comparison: two gateways and 256 big stations | 78% | 99% | 23 min | 43% |

- The middle climb is 111 minutes, a tenth of the cells has less than 52, a tenth more than 194. It counts at both ends: away from the big lines, much of a trip is getting to the train.
- The plane shows corridors with holes between them. 197 of 68,890 cells did not fit, among them the East Frisian islands, and are left out.
- None of these is clearly better than the file of idea 1 (32 patterns are a little better near the place). The plane is the simplest: one square root per cell.

**Trial page:** `living-navigation/country-by-time.html` (needs a local web server; 0.5 MB packed). "Play" moves every place from the map to its position by time. A tap colours the country from there. 3 to 4 ms per picture on this computer; tried in a laptop and a phone window, no real phone.

**What it could mean.** Something to feel, not to choose by: a second view, or the opening picture. **Where it breaks down:** it has no "from" and "to", no time of day, and it is wrong by 26 minutes in the middle. Nobody can find their village in it without the movement. None of the three goals needs it.

**Taken further by another session:** `ideas/earth-weather.md`, section 1d (branch `claude/ideas-earth-weather`), reports 91% right colours for one place and 97% for a list of 8, against 81% and 90% for the file of idea 1 on the same places, in 1.4 to 2.2 MB instead of 0.2 (then 86 to 90% for one place). So the broad patterns are the better first picture wherever the size is acceptable.

## 8. What the night takes away

**Principle.** Ecologists do not judge a habitat by its best route alone but by all routes, because a single one can fail ([McRae and others 2008](https://doi.org/10.1890/07-1861.1), "circuit theory", abstract). Asked of a place to live: is it still connected when the good hours are over?

**Trial** (`measure/evening.py`). 240 random tiles; residents who live 20 to 120 minutes away around midday (10 am to 4 pm), and how much longer the way to the same people takes on average from 8 pm to 6 am.
- Middle place 57 minutes longer, lowest tenth less than 20, highest tenth more than 97.
- It hardly follows from the midday time (rank agreement 0.26) or from the number of residents in reach (0.31). So it says something of its own.

**Limits.** 8 pm to 6 am is one block here, so a late evening and the dead of night are mixed; the hourly values would separate them. Where hardly anyone is in reach, a small extra is no praise. Visitors can already choose the hours that count; this would only show the difference unasked.

## 9. Hours together

**Principle.** Animals weigh the way against the time they gain at the place. For travellers the same thought is old: not "how long is the way" but "how long can I stay".

**Sources**
- [Hirota 2018](http://hdl.handle.net/2324/2235322) (Japanese, abstract): a map of the longest possible stay on day trips between the 47 Japanese prefectural capitals. 2,161 of 2,162 pairs work, but the length differs a lot.
- [L'Hostis and others 2017](https://doi.org/10.4000/belgeo.19584) (abstract): a "contact potential" for the line from Tours to Bordeaux, after Törnqvist 1970: can one get there and back within a day?

**Trial** (`measure/dayedge.c`, `dayedge.py`). 240 random homes, 300 random groups per row, 8,000 cells. Nobody leaves home before 8 am, all are home by 10 pm. Calculated with the real connections: the arrival when leaving at 8:00 sharp, and the last departure that still gets home by 10 pm (in steps of 5 minutes).

| Group | Most hours possible | At the place of "short and fair" | At the place of the lowest average | No place gives 4 hours |
|---|---|---|---|---|
| 2, anywhere | 4.5 | 4.2 | 2.6 | 41% |
| 2, within 200 km | 6.9 | 6.7 | 4.9 | 7% |
| 3, anywhere | 2.5 | 1.8 | 0.7 | 75% |
| 3, within 200 km | 5.3 | 4.9 | 4.1 | 21% |
| 5, within 200 km | 4.3 | 3.7 | 3.3 | 43% |
| 5, within 100 km | 5.9 | 5.4 | 5.3 | 6% |

(Hours: middle of the 300 groups. "Within": of a random centre.)

**What it says.** As a rule for choosing it is not needed: "short and fair" comes close. The session on fair division found the same on its own. As a figure it is new: "about 5 hours together", or "too far for one day". That is easier to feel than an average of 3 h 40.

**The formula, from the 24 hourly values the page has.** T(h) = average minutes for departures in hour h.
1. *Usual arrival* when leaving at minute t: t + T, where T is read on a straight line between the middles of the hours (8:00 lies halfway between 7:30 and 8:30, so T = half of T(7) plus half of T(8)).
2. *Arrival of the group* = the latest of these over all members, with t = "leave from" and the times **from** the homes.
3. *Last departure* of a member = the latest t for which t + T is still "home by", with the times **to** the home by hour of departure. If t + T falls from one hour to the next, keep the higher earlier value.
4. *Hours together* = earliest last departure minus latest arrival; below zero counts as none.

**How good the formula is.** Against the real connections: middle deviation -5 minutes for one person's stay, half of them within 23, nine in ten within 55. At the place of "short and fair" it is more than half an hour off in 18 to 36% of the groups, and on the wrong side of four hours in 1 to 10%. So: whole hours and the word "about".

**Who limits it.** The last to arrive and the first to leave are the same person in 45 to 66% of the groups. Otherwise two people have to be named.

**Corrected.** A first version (`measure/together.py`) took the averages of 6 to 10 am and 4 to 8 pm. It was 74 minutes too low in the middle, because it missed that late trains still count. Waiting for the first train is no error: with a fixed "from 8 am" it really delays the arrival.

**Limits.** Random homes are more rural than real groups. 8 am and 10 pm are my assumption. Monday to Thursday only, while day trips are mostly made on weekends. It needs both directions, so twice the calculation.

## 10. Connected like …

**Principle.** Many animals that leave home settle where it looks like the place they grew up in ("natal habitat preference induction"). People seem to do something similar: movers judge a commute by the one they are used to.

**Sources**
- [Davis and Stamps 2004](https://doi.org/10.1016/j.tree.2004.04.006), a review; the catalogue holds no abstract, so only the title is known to me. Later studies partly doubt it in wolves and other large mammals ([2018](https://doi.org/10.1098/rsos.181379), title only).
- [Simonsohn 2006](https://repository.upenn.edu/oid_papers/268/), found and read as abstract by the session on reading maps.

**Here.** A score such as 47 says little. "Connected about as well as Göttingen" says something to whoever knows Göttingen. Two places are called alike when nearly as many residents are within 30, 45, 60, 90, 120, 180, 240 and 300 minutes of each. Twins must be at least 50 km apart.

**Trial** (`measure/likehome.py`, `likehome_names.py`), daytime hours used for the choice:

| Whose twin, among whom | Residents in reach differ by | At night (not used for the choice) | Good twin (under 25%) |
|---|---|---|---|
| big station, among 512 big stations | 17% | 42% (any other: 216%) | 88% |
| random tile, among 751 mixed places | 24% | 57% (any other: 536%) | 56% |
| random tile, among 512 big stations | 55% | 92% | 12% |

A twin chosen by one score alone is clearly worse. For the big stations it differs at night by 77 to 105% with the residents within 45 minutes, gravity or the residents within two hours.

Examples among 60 towns: Emden and Hof; Karlsruhe and Bielefeld; Schwerin and Kempten; Hannover and Nürnberg; Leipzig and Bremen; Göttingen and Würzburg.

**What it could be**
- in the ranking: "connected about as well as …", with a town the visitor picks or knows;
- for a move: "show me places connected like my home", or "like my home or better".

**Limits.** A village needs a village as its twin, and few people know a fitting one, so the second use is the stronger one. For 60 towns the best twin is over 40% off in a few cases (Fulda, Rostock, Dresden): then say nothing. Like in reach only, not in rent, landscape or work. Residents abroad are missing, which makes border towns look worse than they are. It needs eight numbers per tile instead of one score; the ranking run keeps that curve anyway, but the site would have to load them.

## 11. Around you

**Principle.** Sailors of the Caroline Islands think of the canoe as standing still while the islands move past it (*etak*; known to me from general reading and [catalogue entries](https://doi.org/10.5281/zenodo.6472206), no source read in full). For the redrawn country this means: do not draw one country for everybody, draw it around the one who asks.

**Sources**, found by the session on reading maps (`research/reading-maps/sources-reading.md` there)
- [Ullah and others 2016](https://doi.org/10.1515/geo-2016-0035), full text: Dutch railways, two tests. In the laboratory (40 people) 27 chose the version with strong railway lines and none the one without lines; for "what can I reach in 20 minutes" the lines were not needed. Online (88 people) maps centred on the start did better overall than geographic and schematic ones. Weak points: most readers knew maps well, 55 of the 88 used the centred map, and no significance is reported.
- [Moser and others 2023](https://doi.org/10.1007/s42489-023-00151-9), full text: five ways to show Germany's railways 1990 to 2020. The authors, judging themselves and not readers, find coloured time maps easiest to read and redrawn countries hard. So this stays a second view, not a replacement.
- [Hong and others 2017](https://faculty.washington.edu/aragon/pubs/DistCart_PacificVis2017.pdf), parts: less effort and faster than an ordinary map, equally right (40 people, city trips by car).

![Berlin and Göttingen in the middle](living-navigation/around-you.jpg)

**Trial page:** `living-navigation/around-you.html`, one file of 1.5 MB that opens without a server. Twelve towns to start from, real average daytime times to every inhabited cell of about 5 km². "Play" moves the country from the map to the rings. 3 to 6 ms per picture on this computer; laptop and phone window, no real phone.

**Compared with idea 7.** Nothing is fitted, so nothing is 26 minutes off (times are stored in steps of 5 minutes). It is easier to read, because distance from the middle is the travel time. One sees how central Göttingen is and how far out Trier.

**Where it breaks down.** One start only: for several places there is no such picture, and meeting places are goal 1. Neighbours can fly apart, shapes are lost, and names are needed to find anything.

**Long-distance trains drawn in** (after reading the Dutch study in full). Taken from the page's own timetable: stops served one after the other by at least six trains a day that the Deutschlandticket does not cover. Trains that skip stops get no line of their own, which leaves 241 of 292 pieces. The lines show why the country has spikes: places near them move in, the gaps between them move out. Cost: under 4 KB before compression and up to 1 ms per picture. In the dense south-west of the Berlin picture they are crowded, so they can be switched off. My own impression only; no reader has tried it.

## A long closure in the timetable

Found while checking that picture. Berlin to Hannover takes at least 2 h 49 in our data, to Wolfsburg 2 h 51, to Köln 5 h 20 (`measure/pair.c`, Monday to Thursday, door to door from the station's tile). That is no mistake: the line between Berlin and Lehrte is [closed from October 2026 to mid-December 2027](https://www.volksstimme.de/deutschland-und-welt/wirtschaft/berlin-hannover-80-minuten-mehr-fahrzeit-bis-ende-2027-4316523); Berlin to Hannover rises from about 100 to about 180 minutes (press reports, search excerpts).

### Other long closures in the example week

Searched on 23 December 2026 for all 21 countries and regions on the live page: closed for more than three months, covering the train dates (7 January 2027; Sweden and Slovakia 14 January), trips at least 30 minutes longer. "Read" means the page was read by an automatic reader, "excerpt" only search results.

| Line | From – to | How much longer | Source |
|---|---|---|---|
| **Germany:** Berlin – Lehrte (Hannover) | 2 Oct 2026 – 11 Dec 2027 | about 80 minutes (press); our data: Hannover 2 h 49 at best | [overview, read](https://bahnpedia.de/bahn-baustellen-2027/) |
| **Germany:** Lübbenau – Cottbus | 13 Dec 2026 – 11 Dec 2027 | no figure given; our data: Berlin – Cottbus 1 h 57 at best, by my estimate about half an hour more than usual | [transport association, read](https://www.vbb.de/unterwegs-im-vbb/baustellen-bei-regional-und-s-bahn/sperrung-der-teilstrecke-luebbenau-cottbus/) |
| **Germany:** Aulendorf – Kißlegg | 14 Aug 2026 – 30 Mar 2027 | "about twice as long" by bus; our data 1 h 05 at best, so about half an hour | [local press, read](https://diebildschirmzeitung.de/aulendorf/sperrung-der-bahnstrecke-aulendorf-kisslegg-erneut-verlaengert-3-261332/) |
| **Czechia/Slovakia:** Vsetín – Horní Lideč (– Púchov) | 16 Feb 2026 – 8 Apr 2027 | not stated; buses replace the Praha – Žilina trains of this line | [trade press, read](https://zdopravy.cz/zpozdeni-pet-mesicu-mezinarodni-trat-z-valasska-na-slovensko-se-otevre-jeste-pozdeji-306841/) |
| **Sweden:** Göteborg – Stenungsund | 2 Apr 2026 – 14 Mar 2027 | "longer", no figure | [trade press, read](https://www.jarnvagsnyheter.se/20260327/18490/bohusbanan-stangs-i-ett-ar) |
| **France:** Limoges – Montmorillon (– Poitiers) | 3 Aug 2026 – 25 June 2027 | not stated; coaches | [region, excerpt](https://transports.nouvelle-aquitaine.fr/toute-lactualite-des-transports/la-ligne-poitiers-montmorillon-limoges-en-travaux-deuxieme-phase) |
| **Spain:** Soria – Torralba (– Madrid) | 1 Apr 2025 – January 2027 at the earliest | not stated; buses | [press, read](https://www.eldebate.com/espana/castilla-y-leon/20260720/soria-tren-no-llega-historia-aislamiento-durara-hasta-2027_440005_amp.html) |

**Only the first row has a published figure of 30 minutes or more.** The two other German rows rest on our data and my estimate of the usual time; the rest are long closures whose effect nobody states.

**Left out.** Córdoba – Jaén, closed until autumn 2027: the bus takes about as long as the train did (excerpt). Ljubljana – Logatec, buses until 14 March 2027: start not found. Too short: Vordingborg – Nykøbing Falster (December and January), the North Wales coast (from 9 January, four weeks).

**Nothing found** for Luxembourg, Belgium, the Netherlands, Ireland, Finland, Estonia, Latvia, Lithuania, Norway and South Tyrol. That is one or two searches each, not proof. Small lines in France and Spain are the likeliest gap. Cyprus and Iceland have no trains.

**The opposite case:** the map is too good from February to July 2027 where lines close after the example week: Rosenheim – Freilassing (7 February – 9 July, [operator, read](https://korridorsanierung.db-ersatzverkehr.de/ersatzverkehr/Korridorsanierungen)) and the Tauern line in Austria (8 February – 9 July, excerpt).

### What follows

`prep/check_closures.py` cannot see it: it compares a date with what is usual in the same feed, and here the whole feed lies inside the closure. For a meeting next month the map is right. For the choice of a home it shows a state that ends in a year.

**Decided by the owner on 23 December 2026:** no sentence about closures on the page. The search in other countries has stopped; the table stays as a note. **For whoever reads or builds the ranking:** Berlin's connections to the west (Hannover, Wolfsburg, Köln) get better from mid-December 2027, so Berlin and places near it probably rank lower in this data than they will then (not calculated).

## Squared average beside "short and fair"

`measure/fair.py`, 300 random groups per row. Minutes more on average / longest trip above the best possible:

| Group | Average | Squared | Average × (1 + Gini) | Longest trip |
|---|---|---|---|---|
| 2, anywhere | 0 / 90 | 6 / 15 | 11 / 3 | 18 / 0 |
| 3, anywhere | 0 / 63 | 5 / 31 | 12 / 14 | 31 / 0 |
| 5, anywhere | 0 / 55 | 3 / 36 | 7 / 26 | 28 / 0 |
| 10, anywhere | 0 / 54 | 2 / 40 | 5 / 32 | 27 / 0 |

78 to 89% of the cells get the same colour from both middle rules. With equal weights the Gini form is the sorted trips weighted 1, 3, 5 …, so for two people the longer trip simply counts three times. For small groups it protects the last person better. The squared one remains useful for long lists, because two sums per station are enough. The session on fair division compared the two rules separately (80 groups per size, all inhabited tiles) and came to the same result.

## Checked and dropped

- **"Surprisingly near",** a map of the places that are quicker to reach than their distance suggests (`measure/surprise.py`). A quarter of the differences belongs to the pair of places, the rest to how well the start or the place is connected in general. What is left for the pair is a deviation of about 10%, so the map would look nearly the same from everywhere.
- **A ranking weight of one over time squared,** after the law of visits (`measure/visits.py`). In rural tiles 72% of the score would come from beyond four hours, and the order agrees 0.92 with gravity and 0.94 with the mean time. The law is about kilometres and how often one goes, not about minutes.
- **Correcting the estimate of idea 1** by travel time and distance, learnt on half of the places and judged on the others: 78 to 80% in the right step overall, but under 2 hours only 43 to 44%. The surroundings have to come from the exact calculation.

- **Slime mould and railways.** [Tero and others 2010](https://doi.org/10.1126/science.1177894) grew networks as long and as sturdy as Tokyo's (1.75 ± 0.30 against 1.8 times the shortest possible net, 21 trials; excerpt). Similar on average is not better, and the trials scatter widely. [Becker 2011](https://doi.org/10.1109/cec.2011.5949630) (abstract) concludes that ordinary algorithms may be the better choice for such networks. Japanese searches found the authors' own reports, no independent repetition.
- **Strengthening what is used (ants, slime mould) to shrink the shared table.** Not tried: the table is exact, holds 0.7 to 0.8% of the rides, and its marks take 0.09 to 0.21 MB. Even a table half the size would hardly be felt.
- **Replay:** the brain is thought to go again over what is both likely to be needed and worth improving ([Mattar and Daw 2018](https://doi.org/10.1038/s41593-018-0232-z), abstract; a model). It fits the choice of what to prepare in the background, but we have no data on what visitors do next, and by our own rule collect none.
- Loops in leaves, which keep feeding it after an injury: would lead to a map of places that hang on a single station. Not tried; none of the three goals asks for it.

Searched in English, Japanese and Chinese. The Chinese search led to the London studies and two reviews of cognitive maps, nothing for us.

# Second field: how ambulances, fire brigades and warehouses choose their sites

## 12. When trains are late

**Principle.** An ambulance station is not placed for the day when everything works. The models ask what happens when the nearest unit is out, and weigh the usual day against that. Their finding: often a much safer plan costs little on the usual day.

**Sources**
- [Cui and others 2010](https://doi.org/10.1287/opre.1090.0801), first half of the full text. It retells an example of Snyder and Daskin with 49 American cities: 7% more cost on normal days halves the worst failure.
- [Snyder and Daskin 2005](https://doi.org/10.1287/trsc.1040.0107), abstract: large gains in safety are often possible for little.
- [Connection Scan Algorithm 2018](https://arxiv.org/pdf/1703.05997), section 6 in full: the search for the smallest **expected** arrival when trains are late. The method is theirs. They had no real delay data and left most buses out.

**New against the page.** The page averages over every departure, so just missing the first train is in it. A change missed on the way is not.

**Here.** One step of the engine is altered in a copy: whoever changes arrives late by chance and then takes the best way on. The last vehicle is late as well.
- Long-distance trains, [first half of 2026](https://mobility.one/bahnreisen/deutsche-bahn-mehr-ice-und-ic-halte-stark-verspaetet): 17.7% of stops 6 to 15 minutes late, 23.6% at least 15, 11.5% at least 30, 3.6% at least 60.
- Regional trains: 86 to 89% less than 6 minutes late in most months ([Deutsche Bahn](https://www.deutschebahn.com/de/presse/presse-start_zentrales_uebersicht/Puenktlichkeitswerte-6878476)); how late the others are is my assumption. Buses, underground and S-Bahn: all assumed.

**Trial** (`measure/late.c`): from 287 homes to 600 places (512 big stations, 88 drawn by residents), 6 am to 8 pm.

| Trip by the timetable | Later on average, middle case | One in ten less than / more than |
|---|---|---|
| under 1 h | 2 min | 2 / 4 |
| 1 to 2 h | 5 min | 2 / 9 |
| 2 to 4 h | 8 min | 4 / 16 |
| 4 to 6 h | 13 min | 6 / 24 |
| over 6 h | 17 min | 9 / 32 |

| Group (1,000 drawn per row) | Another place becomes best | Trusting the timetable costs, on average |
|---|---|---|
| 2 ESN cities, average time | 14% | 0.2 min |
| 5 ESN cities, average time | 6% | 0.1 min |
| 2 homes anywhere, average time | 19% | 0.4 min |
| 5 ESN cities, longest trip | 12% | 0.6 min |
| 8 homes anywhere, longest trip | 19% | 2.0 min |

**Result: the best place by the timetable is nearly always as good when trains are late.** For two ESN cities the loss passes 3 minutes in 2 of 100 groups and never passed 10. Two people have about 5 places within 10 minutes of the best, so their "best" jumps, but between equals. In colours, 8 to 15% of places change step, always to the next slower one, because everything gets slower; with the usual loss taken off, 3 to 5% are left. **So nothing needs to be built for goal 1.** What a visitor may want to know is only that a long trip takes some 10 to 20 minutes more on average in real life.

**Limits.** The traveller always knows the best way on; the next trains leave on time (too strict) and none is cancelled (too kind). These are averages: a single bad day is far worse. One search takes 5.7 s instead of 2.0 s here. Places are compared only among the 600.

## 13. A home with a second way

**Principle.** Backup coverage: in a crowded district it is not enough that one ambulance is near; a second one should be too, for when the first is out ([Hogan and ReVelle 1986](https://doi.org/10.1287/mnsc.32.11.1434), abstract). For a home: what if trains and S-Bahn do not stop at the nearest station?

**Trial** (`measure/back.c`): 40 pairs of places to reach, drawn by residents, 15 to 80 km apart; for each up to 12 homes at most 20 minutes slower than the best, together 465. Average daytime trip to both, usual middle value 81 minutes. Trains then run through the nearest station without stopping; buses and all other stations stay.

- **Homes differ a lot:** half lose under 3 minutes, one in four over 10, one in ten over 26. The usual travel time says little about it (link 0.26).
- **For the choice it hardly matters.** The fastest home loses 2 minutes in the middle case. In 11 of the 40 pairs another home up to 10 minutes slower saves 5 minutes or more on such days (middle 14), but costs 8 minutes **every** day. In the middle case it pays only if the station is out on 41% of all days.

**Result: not proposed.** At most a sentence for a tile, "without the station nearest to it: 26 minutes longer", at the price of one more search per place.

**Limits.** Replacement buses are left out, which makes the loss too large; a closed line hits several stations and would make it larger. Only one station per home, the nearest in a straight line. Up to 12 homes per pair.

### What the second field gave

Two checks and no feature. Both say the same: with trips this long, the everyday time outweighs the bad days, so the usual average is a sound basis. Also seen, not tried: ambulance models moved from "reached within x minutes" to a value that falls gradually ([Erkut and others 2007](https://doi.org/10.1002/nav.20267), abstract); the map already colours by time and averages, so it has no such edge.

| Literature of the second field | State |
|---|---|
| Sites that can fail | 1 text in part, 3 abstracts, about 45 titles from three searches |
| Ambulances: second cover, survival instead of a limit | 3 abstracts, titles |
| Expected arrival when trains are late | 1 section in full; [Sweden 2025](https://arxiv.org/abs/2504.17479) looked through: 5% of the changes in its data were missed |
| Travel-time maps from real instead of planned times | [United Kingdom 2026](https://arxiv.org/abs/2603.11477), overview read: studies disagree, planned times flatter reach by 5 to 15% in four North American cities, but hardly in Fortaleza |
| Open | warehouses and stock; moving ambulances during the day; full texts of the abstracts |

# Third field: how engineers and architects choose between nearly equal designs

## 14. Equally good, but for whom?

**Principle.** Planners noticed early that many plans score almost the same and are still very different on the ground. The score cannot decide between them, because what matters there is not in it. So they show several good plans that differ as much as possible.

**Sources**
- [Brill and others 1982](https://doi.org/10.1287/mnsc.28.3.221), abstract: solutions "nearly the same with respect to modeled issues" can be "drastically different".
- [den Hertog and others 2026](https://arxiv.org/abs/2612.13213), first seven pages read. Fairness is one of their reasons: people often cannot say beforehand what is fair, but may recognise it when they see the choices.
- A warning: [Eerlings and others 2026](https://arxiv.org/abs/2612.37433), abstract, 53 people, a different task (credit decisions): showing how equal alternatives disagree gave more work, without clear evidence of better decisions.

**Trial** (`measure/equal.py`): 300 random groups per row, by "Short and fair", average by day. How often is there a second area over 50 km from the best one and at most 10 minutes worse, and what changes for the people there (middle case)?

| Group | Second area exists | It has the same colour | One person travels longer by | Another shorter by |
|---|---|---|---|---|
| 2 homes anywhere | 38% | 92% | 45 min | 46 min |
| 3 homes anywhere | 47% | 87% | 76 min | 73 min |
| 5 homes anywhere | 52% | 90% | 86 min | 80 min |
| 2 big stations | 36% | 94% | 45 min | 42 min |
| 3 big stations | 59% | 91% | 62 min | 59 min |
| 5 big stations | 55% | 94% | 71 min | 72 min |

By plain average it is stronger still for two people: a second area in 83 to 88% of groups, and there one person's trip differs by about four hours. "Longest trip" leaves the least open: 22 to 31% of groups.

**Example.** Berlin, Munich and Freiburg meet. Fulda (4 h 09) and Erfurt (4 h 16) have the same colour. In Erfurt, Berlin travels 1 h 53 less, Munich 51 minutes less and Freiburg 1 h 14 more.

![Left the map by "Short and fair", right the areas of the same colour or better than Fulda, coloured by who gains most](living-navigation/equal.jpg)

**What is missing on the page.** The colours already show several areas as equally good, as the owner wants. The bars per person in the tile card, on trial elsewhere, show how one tile treats everyone. Neither shows what changes **between** two areas; the visitor has to remember the first card.

**Proposal, two sizes**
- **Small:** the card of the next tapped tile also says the difference from the tile tapped before, per person: "Berlin 1 h 53 less, Munich 51 min less, Freiburg 1 h 14 more". No new colour, no shortlist, no new calculation: all times are already there.
- **Large:** the picture on the right. After a tap, only areas of the same colour or better stay, tinted by who gains most. It needs one colour per person, and the coloured spots are small. A first version with a limit of 10 minutes left the map almost empty; the page's own colour steps work better.

I recommend the small one first.

**The small one is built** (`living-navigation/changes.patch`, trial `changes`, for 56b66084). Another session had built a first form for an older page (`research/difference.md`, branch `claude/research-reading-maps`); this one is new and says first whether the average differs at all. Berlin, Munich and Freiburg; Erfurt tapped first, then Nuremberg:

![Phone and laptop: on average about equal, 1 h 18 more for one, 1 h 17 less for another](living-navigation/changes.jpg)

- "About equal" means up to 5 minutes apart; up to 2 where the average is under half an hour.
- Each change stands in the person's own row, in place of the bar. A first form named everybody again in a sentence; on a phone that took up to five more lines.
- Nothing is said about the visitor's own places as the spot before, with one place only, or while "Where is it quicker than here?" is on.
- With `#trials=1&changes=on`; own check `checks/site/changes_check.js`, 19 of 19, on phone and laptop size (Chromium). No reader has tried it.
- It overlaps with the trial `earlier` (the time of the spot before, and a tap back to it). One of the two is enough.

**Where to live** (`measure/equal_home.py`, plain average, 300 random sets of places at most 60 km from the first): is there another home area at least 5 km away and at most 5 minutes slower on average? Of several, the one that differs most is taken.
- **3 places to reach:** in 49% of cases. There one trip is 39 minutes longer and another 35 shorter; the colour is the same in 84%.
- **2 places:** in 73%, with 88 minutes longer and 83 shorter. That is partly obvious: one lives near the one place or near the other.

So the same line in the card serves both goals.

**A risk: the tile tapped first may win.** Extra travel time seems to weigh more than the same time saved.
- For it: surveys in the Netherlands and the United Kingdom ([van de Kaa 2010](https://doi.org/10.18757/ejtir.2010.10.4.2899), abstract) and on route choice ([Delle Site and Filippi 2011](https://doi.org/10.18757/ejtir.2011.11.2.2922), abstract).
- Against it: in [Liu and others 2021](https://doi.org/10.1155/2021/4219396) (abstract), gains and losses count about the same when the times are certain.
- These studies are about people's own trips, not about a group. **Advice:** keep each person's full time as the main figure and put the difference small beside it, in one neutral colour, not red and green. For a test with readers: swap the order of the two tiles for half of them.

**Limits.** No reader has tried either. Calculated for cells coarser than the page's tiles. "Over 50 km" and "10 minutes" are my limits.

| Literature of the third field | State |
|---|---|
| Showing several nearly equal solutions | 1 text in part, 2 abstracts, some 40 titles from three searches |
| Differences instead of full values | 3 abstracts on travel time, some 30 titles from three searches; nothing found that tests a difference line in a card |
| Open | whether seeing differences helps people choose (search again with other words); how architects compare variants; the appendix of den Hertog and others |

## 15. Has something silently gone missing?

Fourth field: quality control in factories, and its relative in medicine, the watch for local outbreaks. Both ask how little one has to look at to notice that something has broken.

**Why it matters here.** Each new timetable is made from many sources. If the buses of one district are missing, nothing fails: the map is drawn, and it is wrong there.
The present comparison in `prototype/always-on` checks the new files against today's search **with the same timetable**. A trip missing from the timetable is missing on both sides, so it cannot show up.
Programs that check timetable files look for broken rules, not for things that are absent; the authors of the American survey below say that some severe errors are only found by hand.

**Test.** 39 invented faults in the weekday timetable of Germany; the other countries were not tried. To be found, a fault must stand among the first ten lines of a list of the largest losses, mixed with the real changes
between Monday to Thursday and Friday. Friday stands in for "the next timetable", because no second edition was at hand. It is a stricter stand-in than two ordinary weeks would probably be, but that is not tested.

| Fault | Stops served nationwide | Counted per square of 25 km, part of the day, bus or train | Train calls per station | 12 searches | 1 search |
|---|---|---|---|---|---|
| All buses within 25 km missing (6 places) | 0.8% fewer | **6 of 6** | 0 | **6** | 3 |
| Only those before 9 h (6) | 0.2% | **6** | 0 | **6** | 3 |
| Every second bus missing (6) | 0.4% | **6** | 0 | **6** | 2 |
| Buses one hour late (6) | 0.0% | **6** (5th or 6th line) | 0 | 2 | 0 |
| Walks between stops missing (6) | 0.0% | 0 | 0 | **4** | 0 |
| Trains skip one station (8) | 0.0% | 0 | **6**; the other two have fewer than 40 calls a day | 0 | 0 |
| 1 in 10 long-distance trains missing, everywhere (1) | 0.0% | 0 | 0 | **1** | 1 |

The nationwide figures are middle cases. The last fault also shows without a search if trips are counted **per kind of train**: 10% fewer, against 0.3% more on Friday.

**What follows.** Three lists, each with the ten largest losses against the timetable now in use, to be looked at before a new one goes out:

1. stops served per square of 25 km, part of the day (before 9, 9 to 16, after 16) and bus or train, plus trips per kind of train for the whole country;
2. train calls per station, for stations with at least 40 a day; more than half gone never happened between the weekday and Friday at any of 4,981 stations;
3. average travel time per square to twelve places far apart. This is the only one that notices lost walks.

Lists 1 and 2 take about a second per timetable to count, list 3 about 25 seconds with the usual engine. The nationwide total is no substitute: losing every bus around Fulda moves it by 0.1%, around Düsseldorf by 3.9%, while an ordinary Friday moves it by 1.0%.

**Not only invented.** `DECISIONS.md` of 20 December records that plain dates would have left Siegen, Hildesheim, Neuss, Flensburg or Oldenburg without buses, because some operators drop out of the source. List 1 is made for that kind of loss.

**Gaps that are already there** cannot show in a comparison with the last edition, since both lack the same buses. They need an outside expectation, such as how many buses places with as many residents usually have.
I tried this on squares of 10 and 20 km and got Meppen, Papenburg and Sömmerda at the top. `ideas/medical-imaging.md` and `ideas/species-counting.md` (branch `claude/ideas-medical-imaging`) had found the same places before, with better methods and proof
from town timetables, so I stopped. The two checks complete each other: theirs for what is missing now, this one for what goes missing next.

**Limits.** The faults are invented and rather large; a single missing line will not stand out. Lost walks were missed in 2 of 6 places, where they change little.
The evening was left out of list 3 after a first look, because the searches of a Friday evening already run into the Saturday timetable; with it, list 3 found 13 instead of 20 of the 24 bus faults and 3 instead of 4 of the 6 lost walks.
What a normal change from one edition to the next looks like must be seen with two real editions first; the ten lines are a start, not a tested limit.

Programs: `measure/faults*`.

### Tried with two real editions (23 December)

Live page (`63159a7`) against the common rebuild (`40827e6`, France from `71ef9aa`): 21 countries, Monday to Thursday and Saturday, losses only. The links between countries were not compared. About one minute per kind of day for all countries together.
One change to the method was needed: the same stop in the same minute counts once, so that doubled trips that were taken out do not look like losses.

- **20 countries need no action.** Outside Germany and Great Britain one square lost more than 10% (the Dutch one, near Almelo, was not traced; the country as a whole is unchanged).
- **Great Britain lost 2.3% of its bus stops served, up to 31% in a square, and that is right:** in none of the 88 squares and parts of the day that lost over 10% does the repaired weekday lie more than 10% below the new Friday. Before, the weekday stood 26% above Friday there (middle case).
- **Germany as a whole: +0.1%, but real losses inside.**
  - *On-demand trips lose whole towns.* `drive_through` in `prep/wrong_places.py` leaves out a group of stops with one minute if driving through it would take over 90 minutes. The largest group is usually the town itself. Example: a trip from Vasbeck to Korbach now ends in Berndorf,
    and Korbach's 63 stops of that trip are gone. Korbach Kaserne has 0 instead of 151 calls, Rhede's on-demand trips (46 each way) and Ense's (54 and 42) are gone completely. The rule is documented, but the same note says that no place loses its bus.
  - *Saturday lines gone with the new date*, although the stops are served in the week: around Ansbach (Oberdombach 25 to 0), Pouch near Bitterfeld (54 to 0), Kochendorf (31 to 0), Kirkel (36 to 0), Wittgenborn (50 to 14). On Sunday the same.
  - *Ends of lines on weekdays:* Ravensburg-Bottenreute 51 to 8, Waldburg-Hannober 27 to 11. Probably the rest of the line is still served by others, so the line was not filled.
  - *Probably right:* stops that fall to exactly half (Ravensburg, Neu-Ulm, Krefeld, Bielefeld-Sennestadt), which had the lines of both dates; replacement buses at stations; Nuremberg's underground on Saturday (428 to 272), December's Saturday before Christmas against January's.

**What the trial taught.** The list of squares found Great Britain, Korbach and Tirschenreuth at once. Rhede and the Saturday lines only showed in a finer list: stops whose best-served stop within 600 m has at most half its hours of service left (124 on weekdays, 183 on Saturday). That list is the better one for small places.

Program: `measure/editions.py`.

### Read for the fourth field

| What | Read | What it gave |
|---|---|---|
| [Errors in 632 American timetable files, 2024](https://doi.org/10.32866/001c.116694) | full text | 21% break a rule, mostly in fields that we do not use. Severe errors can pass the checking program |
| [Testing by relations, 2022](https://doi.org/10.1109/tr.2022.3193070) | abstract | Where nobody knows the right answer, compare two runs that should be related. Found over 88% of planted faults with at most 4% false alarms. The pattern of this test |
| [Local outbreaks in the Netherlands, 2010](https://doi.org/10.1371/journal.pone.0010406) (found through PubMed) | abstract | National data searched by small area found two known local outbreaks, with about five alarms a year: look by area, not at the total |
| [Clusters of any shape, 2014](https://doi.org/10.1186/1476-072X-13-20) and [grouping in levels, 2008](https://pubmed.ncbi.nlm.nih.gov/18999304/) (PubMed) | abstracts | Finer ways to find the area. Not needed, plain squares were enough |
| [What a passed data test shows, 2026](https://arxiv.org/abs/2612.23535) (preprint) | the pages on kinds of tests, planted cases and conclusions | Two copies that share a mistake from further up agree and pass: the gap described above. Remedy: an independent expectation. Rules learned from few samples raise many false alarms, one tool on over 90% of text columns |
| [Checking the Gaia star catalogue, 2026](https://arxiv.org/abs/2612.02792) (preprint) | six of its many pages | Before release, the sky is looked at by area, against a model and against other catalogues. Known weaknesses are published with the data |
| Control charts with little history | 11 titles, five abstracts | Limits from little data give more false alarms and should be updated as data arrives ([2017](https://doi.org/10.1002/qre.2122), [2017](https://doi.org/10.1002/stc.2036)). So: a list to look at first, a limit only after several editions |
| Sampling plans | not yet | Open, little hope: we can count everything in a second, so nothing needs to be sampled |

## Map of the reading

Europe PMC (about 60 searches in titles and abstracts, each once for the most cited and once since mid-2021), OpenAlex, Crossref. Titles were looked through; about 25 abstracts read. Full texts: only where a source above says so.

| Branch | State | What it gave |
|---|---|---|
| Planning in steps, taxi drivers | recent work read as abstracts | People and drivers use the borders of districts: [2025](https://doi.org/10.1016/j.cognition.2024.106014), [2024 preprint](https://doi.org/10.1101/2024.10.31.620595). Larger surroundings and scarce time make people plan in steps: [2026](https://doi.org/10.1126/science.aeg1460). Same direction as the region search that is being built; no new method |
| Maps in the head, grid and place cells | begun | idea 7 |
| Replay | begun | Goes over what may be needed later, not only the present goal ([2025](https://doi.org/10.1016/j.neuron.2025.09.021), a model): supports preparing other views in the background, which the page does |
| Groups on the move | begun | Guineafowl settle in the middle when directions differ little and follow the majority when they differ much ([2024](https://doi.org/10.1038/s42003-024-05782-w)): fits idea 2, adds nothing to it |
| Loops in leaves, fungi | begun | Trees are cheapest while nothing changes; damage and changing load call for loops ([Katifori 2010](https://doi.org/10.1103/physrevlett.104.048704), [Corson 2010](https://doi.org/10.1103/physrevlett.104.048703)). Open: a map of places that hang on one line |
| How far people go | tested | Visitors fall with the square of distance times frequency ([2021](https://doi.org/10.1038/s41586-021-03480-9)). As a ranking weight: dropped, see above |
| Bees, monkeys and ants with many stops | titles and a few abstracts | Rules of thumb such as "nearest next". No goal of ours has a round trip |
| Migration, habitats | titles | idea 8 |
| Immune cells, cells in mazes, roots | titles | nothing usable |
| Forgetting, limited memory | titles | nothing beyond idea 1 |
| Pedestrians, sense of direction | abstracts | People head for the goal's direction and take another way back ([2021](https://doi.org/10.1038/s43588-021-00130-y)); those who grew up outside cities find their way better ([2022](https://doi.org/10.1038/s41586-022-04486-7)). No use found |
| Felt time | search excerpts, Chinese and English | Waiting without shelter or information feels longer than it is ([Nanjing](https://trid.trb.org/View/1437824)). Tried in idea 34: it changes hardly anything |
| Reading transit maps | one eye-tracking study ([2017](https://doi.org/10.1007/s00426-016-0792-z)) | belongs to the session on reading maps |
| Japanese and Chinese | two rounds, titles; two abstracts | idea 9. Most results have nothing to do with the question; the Chinese journals are thinly covered in open catalogues |
| References both ways | twelve key works done | Idea 9. [Expert drivers](https://doi.org/10.1073/pnas.2407814122) think first about streets that are both likely and full of choices (2025; introduction and first results read in full text): supports "calculate ahead", no new method |
| Swarms choosing a home | two abstracts used, one more read | idea 28 |
| Groups of unequal walkers (baboons), walking speed by age | two abstracts | idea 30 |
| Sleep in flight (frigatebirds) | one abstract | idea 31 |
| Remembered maps of a city, shaped by the line map | search excerpts of three papers | no trial; see the end of idea 34 |
| Choosing a nest together (bees, ants) | two reviews or models, abstracts | "Enough votes" is covered by "Whose yes do you need first?" on the fair-division branch; see the end of idea 37 |
| Choosing between places on the move (flies, locusts, fish) | one paper in full | not tried; see the end of idea 37 |
| Learned routes and old barriers (deer, sheep, moose) | one abstract, press reports | idea 35 |
| Honest signals; whether bees believe a dance | one abstract, search excerpts | idea 36 |
| Stopover of migrating birds | one abstract | idea 37 |
| Drawers and details in spatial memory | two abstracts | idea 38 |
| How many landmarks, how many colours at once | one paper in large parts, search excerpts | ideas 38 and 39 |
| Learning walks of desert ants | two abstracts | see the end of idea 39 |
| Whiskers, sensing by moving | two abstracts | idea 40 |
| Seeing colours in groups: finches, fish, baboons | four abstracts, search excerpts on map borders | idea 41 |
| London taxi drivers plan by neighbourhoods; searching where good things lie together | two abstracts | see the end of idea 41 |
| Eyes adapting to light, torpor, efficient coding, the star-nosed mole's nose | five abstracts | ideas 42 to 44 |
| Rounds of several goals: vervet monkeys, bumblebees | one full text, two abstracts | ideas 45, 46 |
| Straight on first: how people choose routes; detours of animals and spiders; taxi drivers planning by districts; walkers in cities | six abstracts | idea 47 |
| Looking before settling: birds, mammals, red kites | two abstracts | idea 48; "a place like home" was there already (10) |
| Learning a new place in one go when it fits what is known (rats) | one abstract | nothing new: "as long as to X" (6) and "connected like" (10) already explain the new by the known |
| Two sources of direction in ants; distance as bees judge it | five abstracts | nothing that helps, see "Read without a find" under 48 |
| How rats explore a new place; swarms with equal nest sites; quorum in ants and bees | six abstracts | ideas 49, 50 |
| People who cannot decide between nearly equal things | one abstract; a reply to it seen only in a search excerpt | idea 50 |
| Ideal and bearable way to work; how drivers misjudge public transport | three abstracts, one press release (excerpt) | idea 51 |
| Forgotten goals, forgotten spending | four abstracts | idea 52 |
| How young animals choose where to settle; how people search for homes; leaving the big city | four abstracts; three studies from search excerpts only | idea 53 |
| Bats that share or split over a roost | search excerpts of two abstracts | idea 55 |
| Older people, maps and charts | one abstract; one review searched for its passages on colour, type and memory | idea 56 |
| How newcomers learn a city; how many places people visit | search excerpts | idea 57 |
| Pace with luggage and prams | search excerpts, one abstract | idea 58 |
| Leaving a patch without food; pages without results | search excerpts | idea 59 |
| What people remember of a result list; finding things again | search excerpts | idea 60 |
| Commuters after the strike in London 2014 | search excerpts, university pages | idea 62 |
| Baboons between two directions | search excerpts of the paper and a press release | idea 63 |
| Messages retold from person to person | search excerpts | idea 64 |
| Noticing one's own error: ships' crews, warblers | search excerpt; one abstract | idea 65 |
| Joining maps: grid cells, London taxi drivers, distances across the former border | three abstracts; more from search excerpts | idea 66 |
| When to stop searching: ants moving house, people choosing one offer after another | three abstracts | idea 67 |
| Distance or time: ants on stilts, bees' own scale, grid cells on a treadmill, springtails and the tide | five abstracts; travel time in Italian cities as search excerpt | idea 68 |
| Looking ahead: rats at a fork, eyes and hands | [Redish 2016](https://doi.org/10.1038/nrn.2015.30), [Land and Hayhoe 2001](https://doi.org/10.1016/s0042-6989(01)00102-x), [Huynh 2021](https://doi.org/10.3389/fnbeh.2021.586159), abstracts | idea 69 |
| Quorum: fish, ants, theory | [Ward 2008](https://doi.org/10.1073/pnas.0710344105), [Sumpter and Pratt 2009](https://doi.org/10.1098/rstb.2008.0204), [Franks 2009](https://doi.org/10.1098/rstb.2008.0224), [Pratt and Sumpter 2006](https://doi.org/10.1073/pnas.0604801103), [Marshall 2019](https://doi.org/10.7554/eLife.40368), abstracts | idea 70 |
| What to remember, what to forget | [Mattar and Daw 2018](https://doi.org/10.1038/s41593-018-0232-z), [Richards and Frankland 2017](https://doi.org/10.1016/j.neuron.2017.04.037), abstracts | idea 71 |
| Marks on visited places; searching near a find | [Goulson 1998](https://doi.org/10.1006/anbe.1997.0570), [Reid 2012](https://doi.org/10.1073/pnas.1215037109), [Li 2023](https://doi.org/10.3758/s13414-022-02605-0), [Dorfman 2022](https://doi.org/10.1111/brv.12883), abstracts | idea 72 |
| Body size, how much reserve an organ has | [Canals 2010](https://pubmed.ncbi.nlm.nih.gov/21157634/), [Weibel 1994](https://pubmed.ncbi.nlm.nih.gov/8134807/), abstracts | idea 73 |
| Better or worse than what one has; planning by neighbourhoods; edges in the brain's map; finding the way together | [Solvi 2022](https://doi.org/10.7554/eLife.78525), [Griesbauer 2025](https://doi.org/10.1016/j.cognition.2024.106014), [Wang and Bicanski 2026](https://doi.org/10.1016/j.cub.2026.10.063), [Berdahl 2018](https://doi.org/10.1098/rstb.2017.0009), abstracts | idea 74 |
| How often bats call on approach | one abstract | idea 33 |
| When to leave a patch (gerbils, people) | four abstracts | idea 32 |
| Taxi drivers plan by neighbourhoods; bees misled by a third flower | two abstracts | nothing new: regions are in the search already; the decoys lead to no trial |
| Planning for a time (chimpanzees) | one abstract | idea 29 |
| When bats fly home | two abstracts used, one more read | idea 27 |
| Food against crowding (ideal free distribution) | five abstracts | idea 26 |
| Choosing a home: habitat, nests, settlements | titles, few abstracts | idea 10. Meat ants with a badly placed nest never make up for it ([2025](https://doi.org/10.1093/beheco/araf062)) |
| Nomads, sailors, delivery riders | titles, two abstracts | Traditional navigators combine many cues ([2023](https://doi.org/10.1016/j.tics.2023.09.004)); herders in Mongolia decide where to go largely by talking ([2021](https://doi.org/10.1007/s10745-021-00268-3)). No use found yet |
| Newcomers, passengers | abstracts and titles | How people travel shapes what they know of a city ([2009](https://doi.org/10.1177/0042098009351186), title). Led to the dropped "surprisingly near" |
| Felt against calculated access | abstracts | People feel differences less than the figures show them ([Netherlands 2023](https://doi.org/10.1016/j.jtrangeo.2023.103555)). A warning for the ranking: fine differences in a score mean little |
| Groups that split and join, flying in formation | titles, four abstracts | idea 19. Bats, dolphins and birds; nothing found that measures joining up on the way as a reason to choose a place |
| Birds that rest on the way | two abstracts | idea 19, second part: changes of train |
| When birds set off; when passengers go to the stop | four abstracts | idea 20 |
| How long to stay after a long way | about 25 titles, six abstracts | idea 21 |
| Climbing towards food (bacteria, snails) | one abstract | idea 22, dropped |
| How blind people learn a space, maps as text | two papers in full text (one of them only in its main parts), two abstracts | idea 23 |
| Pacific sailors | titles | idea 11 |
| Full texts, second half of the reading | read in full | [Ullah 2016](https://doi.org/10.1515/geo-2016-0035) and [Moser 2023](https://doi.org/10.1007/s42489-023-00151-9): idea 11. [Pot 2023](https://doi.org/10.1016/j.jtrangeo.2023.103555) (main text): the felt gap between town and country is 62 % smaller than it would be if people lived anywhere at random, because those who mind less, or have a car, live there. More choice helps less and less. So one ranking cannot fit everybody. [Baumann and Mallot 2023](https://doi.org/10.1371/journal.pcbi.1011748): a bent flat map explains how people take short cuts as well as a network without a map does; supports redrawing a country at all, no new method. [L'Hostis 2017](https://doi.org/10.4000/belgeo.19584): counts cities one can visit in a day with 6 hours there, between 5 and 23 h; the same thought as idea 9, proposed in 1970 already |
| Full texts, the last six (read by a helper, not by me) | done as far as reachable | [Swarms, flies and locusts 2021](https://doi.org/10.1073/pnas.2102157118): animals split a choice between many goals into choices between two. [Meat ants 2025](https://doi.org/10.1093/beheco/araf062): badly placed nests never catch up; six nests watched closely. [Pot 2021](https://doi.org/10.1016/j.jtrangeo.2021.103090): a framework without data; a sixth choice probably adds less than a second. That matters for scores that count choices; ours average travel times. [Mondschein 2009](https://doi.org/10.1177/0042098009351186), a 2007 manuscript: car passengers misjudge distances most (13 people). [Bonn 2024](https://doi.org/10.1007/s42489-024-00167-9): one map of the difference between two networks, not tried with readers. **None gives a new idea.** |
| Not read | | Only the abstract was reachable: [Johnson and Redish 2007](https://doi.org/10.1523/jneurosci.3761-07.2007). Not tried: [navigators 2023](https://doi.org/10.1016/j.tics.2023.09.004), [etak](https://doi.org/10.5281/zenodo.6472206) |

**State on 23 December 2026: this field is read out for our purpose.** The full texts improved idea 11 (railway lines) and gave nothing else new.

**Next field, proposed:** how ambulances, fire brigades and warehouses choose their sites. They have planned for decades for the case that the nearest unit is busy or a road is closed. Our meeting places are chosen for the usual travel time only. Question to test first: how much later does a group arrive if everyone just misses the best connection, and does another place lose much less for a few minutes more?


### Repeated after Germany's repair (commit `856919c`, 23 December)

`measure/homes.py` asks it for homes instead of squares: the best-served stop within 15 minutes on foot, with the real walks of both editions, weighted by residents. At least 90% of the departures are kept by 99.2% of the residents on a weekday and Friday, 98.1% on Saturday, 98.4% on Sunday. No town loses its service unexpectedly.

- Clearly worse and known: Vlotho; the weekend line of Pouch, which also served Holzweißig, Zscherndorf, Mühlbeck and Friedersdorf (about 8,400 residents; later found to have run on 19 and 20 December only, so no loss).
- New: Bad Grönenbach has no bus on Friday (about 6,100 residents), though the new weekday and both days of the live data have 8. Cause not found.
- A loss that is a repair: the live data has Bremen's stop "Am Wall" 9 km too far south, in Brinkum.

**What it teaches.** One number for the country hides such places, and a list of lost stops shows repairs as losses. Two cheap questions separate them: is the same stop name now served elsewhere (moved, not lost), and does the trip still run on the other kinds of day (then a gap on one day is suspicious)? 379 of 857,091 Friday trips are missing in this way, 156 on the weekday; most look like changed times in Hamburg and Frankfurt.

## 16. Predict each walk from the neighbours (laser scanning and image formats; a literal method)

**The idea.** Laser scans and lossless images are packed by predicting each value from the points already known around it and storing only the error. The walks from the tiles to the stops are such a scan: a neighbouring tile walks to nearly the same stops, and stops close together share a detour.

**How.** The coarse tiles come first, then the six outer small tiles of each split one. For each tile the nearest known tiles (3 or 4) propose the stops; a yes or no per proposal. The walk is predicted from theirs and the straight distances, then corrected by the errors just seen at stops near by. Where a stop lies in no neighbour's list, it is written out (about 4%).

### Against the walking files of the common rebuild (Germany, 1,619,098 tiles, 15.5 million walks)

| | Today's format | Predicted |
|---|---|---|
| Download | 62.0 MB | **23.9 MB** |
| First visit at 20 Mbit/s | 26.6 s | **13.2 s** |
| at 100 Mbit/s | 5.6 s | 4.3 s |
| without a limit (files from the same machine) | 1.1 s | 1.7 s |
| Second visit | 0.8 to 1.0 s | 1.6 to 1.8 s; **0.11 s** if the finished arrays are kept (140 MB in the browser's storage) |

Until the tiles are ready, Chromium at laptop size, stations file included, 3 helpers, 2 runs each. All arrays are the same as today's; walks of equal length stand in a fixed order (42,579 of 15.5 million entries stand elsewhere in their list).

Where the 38 MB come from: walks and stops 43.5 to 22.6; coordinates 12.2 to 0, because they follow from the hexagon's number (all 1.8 million equal, 0.6 s in one thread); the rest mostly from columns the page never reads (walk kinds, distance to the path: 1.5) and list lengths (2.6).

### Against the format of the always-on page

That page already leaves the coordinates out (`prototype/README.md` of its branch). The same German walks, without residents:

| Step of the walks | Its format | Predicted |
|---|---|---|
| 1 s (as now) | 29.7 MB | 22.6 MB (-24%) |
| 5 s | 24.9 MB | 18.1 MB |
| **10 s** | **22.9 MB (-23%)** | 16.1 MB (-46%) |

- **Walks in steps of 10 s are the cheap gain there:** its region files for 19 countries go from 129 to 103 MB, with the same reader and one multiplication. 99.97% of the hours keep their colour step (12 places, 69,642 tiles, 24 hours, "from", weekday; worst place 99.95%; trips under an hour 99.5%); 4% of the hours change by one minute, none by more. The walks themselves are estimates from one walking speed.
- **Decided on 23 December: not for now.** A first visitor loads only 1 MB of tiles for the view, and the exact comparison with today's page would be lost. Kept for the day the site runs short of space.
- **The prediction is probably not worth it there for time:** it needs about 130 ns per walk against about 20, so on a slow phone the work eats up most of what the shorter download saves. It saves storage and data volume.
- `trials/tile-regions` (branch `claude/storage-format`) found "little left to gain". That holds for single predictions; several neighbours together with the correction by near stops do gain.

### What a first visitor of the always-on page downloads (commit `0eefa60`, Berlin, weekday)

Measured from an empty browser, street map left out, phone size (laptop nearly the same):

| | MB |
|---|---|
| Before a place is chosen: coarsest tiles of all countries 9.9, which tiles there are 1.6, programs 0.6 | 12.1 |
| Station names and positions (when the address search does not answer, or for the names of chosen tiles) | 12.6 |
| After the place: timetables of all 45 regions and the shared table (the first colours need only part of it, see below) | 20.3 |
| Tiles of the view | 1.1 |

So the walks of the view are not what a first visitor waits for. Steps of 10 s still take the coarsest tiles from 9.9 to 8.3 MB.

**The first colours do not wait for all of it.** With the line slowed at the server (one run each, seconds from choosing the place): at 20 Mbit/s the first colours stand after 3.9 s and the view is full after 4.4 s, at 8 Mbit/s 8.4 and 9.4 s. By the first colours 8 region files (5.5 MB), the shared table (1.1 MB) and the tiles (1.1 MB) have arrived. Stronger general packing would give little: region files 19.2 MB with deflate, 16.6 with LZMA. (The browser's own speed brake does not reach the page's workers: slow the server instead.)

**The station names can be ready sooner.** `search.js` waits for each of the 41 files before it asks for the next. All asked for at once: 7.0 instead of 7.8 s at 20 Mbit/s, 3.2 instead of 4.8 s at 50 Mbit/s (50 ms delay, 2 runs each, the same files). It takes one line before the loop. They can also be a third smaller with the browser's own unpacking: steps from station to station and metres instead of centimetres (coordinates 6.0 to 2.8 MB), lengths instead of positions of the names (1.3 to 0.55 MB). Not built into the page; whether metres are enough for the joined stations of two countries has to be checked first.

**Limits.** Only Germany for the prediction. No real phone, no slowed-down processor, no other browser. The rounding was tried in one direction and on the walking tables before the longer walks.

**Reading.** Abstracts only: [CALIC](https://doi.org/10.1109/26.585919) (correct the prediction by the errors seen in the same surroundings: used here), [switched predictors for volume data](https://doi.org/10.1109/tvcg.2012.194), [an overview of lossless image formats](https://doi.org/10.1109/mwscas.2005.1594297). Open: LASzip (laser scans), [RIDDLE](https://arxiv.org/abs/2206.01738) and [LiZIP](https://arxiv.org/abs/2603.23162) (learned predictors for scans), faster entropy decoding (rANS).

Programs: `measure/walks/`.

## 17. Real change or error? What the lost trips have in common

**Where it comes from.** After an outbreak, doctors ask what the sick have in common that the healthy have not. Applied to a new timetable: the lost trips are the sick, the kept ones the healthy.

**The test.** A stop call counts as lost if nothing runs within about 300 m around that time any more. For 15 plain traits (many stops in the same minute, long, late, ends where it starts ...) the program asks how much more often trips with the trait are lost. Then it sets aside the strongest and asks again. Germany's edition with the known fault and the repaired one, both against the live page:

| | Strongest trait | Lost how much more often | Its share of all lost stop calls |
|---|---|---|---|
| With the fault, weekday | 20 or more stops in the same minute | 89 times | 77% |
| With the fault, Saturday | the same | 32 times | 73% |
| Repaired, weekday | one ride over 90 minutes | 287 times, but only 35 trips | 8% |
| Repaired, Saturday | starts before 5 | 11 times | 13% |

The trait is exactly the kind of trip the faulty rule took apart, and the places listed with it are the right ones (Dülmen, Ense, Welver, Korbach, Brilon). Lost stop calls fall from 14,859 to 4,278 on the weekday with the repair. It takes about 20 seconds for each kind of day.

**How to read it.** One trait with most of the losses points to one cause, probably in our own programs. Losses spread over many traits look like ordinary changes. It is a hint where to look, no proof.

**A trap found on the way.** With 5 minutes instead of 30 the repaired edition also raises the alarm, wrongly: the new preparation gives on-demand trips times that can be driven (52 stops in 85 instead of 25 minutes). Nothing is lost there; of 5,169 such stops 5,028 keep more than 80% of their hours.

**Tried and rejected: the statistics offices' list.** They check first what is suspicious AND matters for the result ("selective editing"; read: abstracts only, e.g. Hedlin 2003; Di Zio and Guarnera 2013, doi 10.2478/jos-2013-0039; Norberg 2016, doi 10.1515/jos-2016-0010). Ranked by residents and share lost, 24 of the first 50 places on the weekday were the known fault; ranked simply by lost departures 42. Residents say what matters, not what is wrong. (Unfair to it in one way: only the one known fault counted as an error.)

**Also read.** Weather services compare a station with its neighbours to tell a moved thermometer from a change of climate. Of the corrections for Europe made that way, only 16% were found in more than three of four runs (O'Neill and others 2022, doi 10.3390/atmos13020285, abstract): a warning not to correct automatically, only to point. 21% of 632 American timetable files have a formal error, and checking by hand finds more (Devunuri and Lehe 2024, doi 10.32866/001c.116694, abstract). Comparing timetables with some tolerance in time: arXiv 2606.14713 (parts of the text).

**Does it stay quiet elsewhere?** In 20 other countries, weekday, old against new edition: at most 18 lost trips and 1,042 lost stop calls (Great Britain, mostly late trips), in 18 of them fewer than 25 stop calls. The Netherlands lose 62, all on trips with many stops in the same minute: small, not examined. The program names a trait only from 20 lost trips on.

**Limits.** One known fault, in one country; the traits were chosen after the fault was known, so a new kind of fault may have a trait that is not on the list.

**Accepted on 23 December and made one command.** `python3 prep/check_update.py OLD NEW` (branches, commits or folders) compares all countries and all four kinds of day with the published files, by area and by cause, and prints at most one screen. 21 countries take 101 seconds on 4 cores. For every place it says how much is really gone: Great Britain, whose doubles were taken out, loses up to 38% of the stop calls in a place with 0 to 2% gone; Straubing on Saturday evening loses 55%, 32% gone.

Faults planted in the weekday of Czechia, the Netherlands and Sweden: found were all circular trips missing, half of the late trips missing and 70% of the trips of an area missing, in all three. Silent, as wanted, when nothing changed or 1% of the trips at random were missing. Missed: all trips with a ride over 90 minutes, in two of three countries (29 and 148 trips). So a fault with few trips can slip through.

**Gains deserve a look too.** France's 14% more on Saturday is real: new towns, and trips that run together with another one are 1.7% of all before and after. Luxembourg's 928 new weekday trips (buses of Esch, Dudelange, Differdange, Rodange) are Saturday's timetable to the minute: weekday and Friday are filled from Saturday, 2 January 2027. That looked wrong and is right: the operator runs the same timetable on Saturdays and working days. No other country fills a weekday from a weekend; the command now says so by itself.

**What became of the marks** (looked up in the source by the sessions that build the data). False alarms: Straubing (evening trips on 19 December only), the weekend line of Pouch (19 and 20 December only, probably a Christmas market), Luxembourg. Real: Vlotho (town buses S2, S3 and S5 taken for replacements of S-Bahn trains because of their names) and Bad Grönenbach (missing in the source on one date only; the same fault hit 34 lines on weekdays). So the commonest false alarm is a special day in the OLD edition. The check cannot know that without the source; it now prints the days compared beside each place. Comparing the old day with two or three others of the source would settle it.

**How map makers match objects between two editions** (read: abstracts only). First narrow by type, then find possible partners by position, then decide by prepared rules, and leave the doubtful ones to a person (Mantel and Lipeck 2004, doi 10.15488/3357). `check_update.py` already does the first three with stops, times and kind of vehicle, so nothing new to build there.

**One idea left, not tested.** Navigation makers pass a place from one map to another by describing it, not by its number, because numbers differ between maps (Ebendt and Touko Tcheumadjeu 2017, doi 10.1007/s12544-017-0254-8: 97.5 to 99.7% found again). Our links between countries name trips by number, so after every new German timetable all links have to be built again. If they named a trip by its stops and times, those that did not change could stay. What it would save depends on how many linked trips survive a monthly update. That needs two timetables from different months; the two editions here come from the same source file and would make it look too good. Worth a look at the next monthly update, if the links are still built this way then.

**Not built: a ledger** in which every trip of the source is either in the result or listed with the reason. Trips can be left out in about ten preparation programs (in `link_countries.py` alone some 69 lines look like it), so it would need far more than a few new lines. The programs already print most of their own totals, and `check_update.py` looks at the end result.

## 18. The same train in two files

Asked for: a rule that recognises the same vehicle in two files, takes the better copy at every stop and never merges two real ones. The joining already has such rules, so the question was why some trains slip through. All measured on the files of 23 December (20 countries, state 8d2cfcd). `checks/countries_doubles.py` listed 61 trains and 69 buses on a weekday, without Great Britain, Cyprus and Iceland.

**What the list consists of**
- **Kept on purpose.** The joining brings a trip back when a ride would be lost without it. One stop that does not match is enough: "Jakuszyce-Polana" and "Polana Jakuszycka" lie 600 m apart in the two files, and 23 trains were there twice because of it. The section "stays although the other file has it too" in each `link-report.txt` names the ride; it is the list to work through.
- **Really two vehicles.** Where a country's own file holds both trips, they are two: Aachen's lines 34 and 53 beside line 14, Brugge's 6 beside 42, the TGV Paris - Strasbourg beside the ICE.
- **A true fault: Eurostar.** The ten trains Amsterdam - London in the Dutch file lack the 30 minutes of check-in that the French file has. The page takes the faster copy, so London is 30 minutes too close. France's session found the same.

A trip that is there twice with the same times does no harm to travel times. Only the Eurostars change a result.

**What the patch changes** (`living-navigation/joining.patch`, against the shared state 4271fcbe)

| Change | Effect on a weekday |
|---|---|
| The two names of Jakuszyce are one station (112 trips in common) | 23 trains fewer twice |
| A stretch across the border with own stops in both files: each country's own stops count, joined by one ride. Not where one file lets fewer people on or off (Spain's find) | Halden - Strömstad: 15 buses fewer |
| A train one file cuts in two at the border keeps its own times at home | Hamburg - København: 5 trains fewer |
| Check-in for the Dutch Eurostars | 10 departures 30 minutes earlier, no arrival changed; 9 of 10 are then recognised as the same train |

All 31 links and 5 groups were built again. Trains listed twice: 61 → 28 on a weekday, 64 → 30 on Friday; buses 69 → 53 and 86 → 69. `checks/countries_lost.py`: 0 rides lost or slower. 23 links are the same byte for byte.

**A witness that was not asked before: the train number.** The joining does not use it. Of 848 merged pairs of trains with a number in both files, 790 have the same one and 57 are renumbered in a regular way (the next number at the border of Luxembourg, digits in front). The last one (910 and 19919) leaves Lille at 10:08 and has the same stops at the same minutes. So no false merge was found. Germany's file has no train numbers, so its links are not covered. `checks/countries_numbers.py` (in the patch) does this for all links and days in 12 seconds and also finds trains left twice.

**Faster joining.** Most of the time went into asking in which country a stop lies. Norway's outline with 64,000 islands was put together again for every link (135 seconds; Sweden 203, Finland 147), and Finland as one area took 33 seconds for 1,500 stops. Now the finished outline is kept, and only the island whose frame holds the stop is asked: 0.2 seconds for 49,000 stops. The answers are the same for 3,400 points on and near the coasts. Finland - Norway takes 5 seconds instead of over 10 minutes, with the same files.

**Tried and dropped.** Letting one minute pass where Germany's own file holds a train twice (CD 083 and U28, Děčín - Rumburk) would remove seven more trains, but the check for lost rides would no longer end with 0.

**Left.** The nine trains Děčín - Rumburk; some FlixBus trips whose stops in Norway differ between the files; Eurostar 9126, which arrives at 16:06 in one file and at 16:21 in the other. After the patch the walks of the changed links have to be calculated again (`link_pair.sh`); that was not done here.

## 19. Travelling together

**Where it comes from.** Bats, dolphins and many monkeys live in groups that split and join again (abstracts read, found through PubMed: [Kashima 2013](https://doi.org/10.1016/j.jtbi.2012.10.034), [Bertulli 2021](https://doi.org/10.1111/1749-4877.12524)). Flocks also find their way better together than alone ([review 2018](https://doi.org/10.1098/rstb.2017.0009), abstract). The map treats a group differently: everybody travels alone until the meeting place. But two people who board the same train have met already. In Chicago, commuters who talked to somebody enjoyed the ride more than those who sat alone ([Epley and Schroeder 2014](https://faculty.haas.berkeley.edu/jschroeder/Publications/Epley%26Schroeder2014.pdf), search excerpt only).

**The trick.** One search backwards from a meeting place gives, for every stop, the last departure that still arrives in time, and the next ride from there. This is a tree: once two routes meet, they stay together. So one search per meeting place answers the question for every group.

**Trial.** Germany, Saturday, 1,117 meeting places (the busiest stop in each square of 12 km), arrival at 14:00, 14:30, 15:00, 15:30 and 16:00. The place was chosen with four of the times and judged with the fifth. Simplified: 3 minutes to change, walks up to 400 m in a straight line. "Together" is the average time per person with at least one other of the group, waiting at the goal included.

| Group | Allowed, by the four times | Really longer | Together, before and after | 20 minutes more together |
|---|---|---|---|---|
| 4 from 20 university towns | 5 min | 2 min | 12 to 16 min | 10% of the groups |
| the same | 10 min | 5 min | 12 to 24 min | 25% |
| the same | 20 min | 18 min | 12 to 45 min | 62% |
| 5 from anywhere, busy places more often | 10 min | 6 min | 37 to 48 min | 26% |

For two people it gives nothing: the best place lies between them, so they come from opposite sides.

**Examples** that hold at all five times (average minutes on the way, average minutes together):

| Group | Quickest | Almost as quick, but together |
|---|---|---|
| Regensburg, Passau, Hamburg, Rostock | Nürnberg 218, together 6 | Berlin 222, together 111 |
| Berlin, Kiel, Passau, Tübingen | Nürnberg 236, together 0 | Berlin 238, together 93 |
| Rostock, Trier, Leipzig, Köln | Köln 237, together 3 | Erfurt 242, together 83 |

**What to make of it.** Not a new colour rule: for most groups little changes, and the map promises travel time. As a sentence beside a tapped tile it could be nice: "Three of you share the last 90 minutes." It needs one more search, from the tapped tile, and only when somebody taps. A suggestion for the owner after the first trial, not something to build now. Whether people like the way home together as much was not looked at.

**Tried and dropped: count the changes of train.** For small migrating birds, finding and settling at each resting place costs time and is one of the things that matter most for the whole journey ([Erni 2002](https://doi.org/10.1006/jtbi.2002.3138), abstract). For passengers a change also feels like extra minutes (Seoul: about 11, [2014](https://doi.org/10.1007/s12205-013-1297-6), abstract). The calmest tenth of the trips of about three hours has at most 2 changes, the busiest tenth 4 or more, so I expected a different map. It is not: with 10 minutes added for every change the map of a group is 99.4% the same (correlation), and the best place differs in 10% of the groups. The quickest places are big stations, which need few changes anyway. (The search counts some changes too many, as it takes the last possible departure.)

Programs: `measure/together/`.

## 20. Birds wait for the wind

**Where it comes from.** Migrating birds rest until conditions are good: they are more likely to leave with a wind from behind (found through PubMed: [sandpipers 2022](https://doi.org/10.1111/1365-2656.13670), [sparrows 2020](https://doi.org/10.1111/1365-2656.13315), abstracts). Waiting on the ground is not part of the flight. Our map counts it: it averages over every minute of the hour, so the wait for the first departure is in the figure, as the specification says ("waiting included"). People do otherwise. In Zürich some looked at the timetable even when a train came every 5 minutes ([Lüthi 2007](https://doi.org/10.3929/ethz-a-005704674), abstract). In Calgary the wait at the stop levelled off at about 11 minutes, however rarely the bus came (Lam and Morrall 1981, abstract).

**Found twice.** The session on games and film had the same idea minutes earlier (idea 17 on its branch: "2 h 48, of it about 23 min until the next departure") and builds the trial. This note is a second witness. New here is the reason not to leave the wait out of the colours, see below.

**Trial.** Complete timetables between places in Germany, Saturday, leaving from 9:00 to 18:00, once with the first wait and once without. Simplified as in idea 19, without the walk to the stop.

| | With the first wait | By timetable |
|---|---|---|
| Group of 4 from 20 university towns, best meeting place | 175 min | 155 min |
| Trips under 2 hours from 1,117 stops drawn at random, average | 90 min | 70 min |

- The first wait is 30 minutes at the median, 58 minutes for one pair in ten. At 17% of the random stops it is over 45 minutes.
- **The map of a group hardly changes** once the common shift is taken out: correlation 0.994, and the other best place costs less than a minute.
- **For choosing a home it changes more:** correlation 0.955 for random stops and four destinations, and 22% of the stops land in another half-hour step.

**What to make of it.** Keep the colours. If waiting at home were free, a village with two buses a day would look as good as one with a bus every hour, and that is worst for the second goal, where to live. But the number itself will puzzle visitors, because every journey planner shows 20 to 30 minutes less. The page says "Average travel time from door to door, with walking and waiting", but not that this includes the wait before setting off. A short addition would do: "also for the first departure; if you leave by timetable, about 25 minutes less." The figure can be worked out for each place in the same search. It is the arrival minus the departure instead of the arrival minus the minute asked for. Whether that costs time in the page's engine was not measured.

**Limits.** One day; stops drawn at random, not weighted by residents, so rarely served stops count more than the people who live there. Pairs without a connection until 6:00 the next morning are left out.

Program: `measure/together/first-wait.c`.

## 21. Who travels far stays long

**Where it comes from.** An animal that needs long to reach a feeding place should stay there longer before it moves on (the "marginal value theorem"). People searching for berries on a screen did so in two of three experiments ([Hong 2024](https://doi.org/10.1016/j.visres.2024.108491), abstract, found through PubMed). Traffic researchers know the same as the travel time ratio: every activity has its own accepted share of travel ([Dijst and Vidakovic 2000](https://doi.org/10.1023/a:1005293330869), title; [Susilo and Dijst 2009](https://doi.org/10.3141/2134-11), abstract, Netherlands). So "2 hours" alone says little. The question is: good for what?

**Trial.** For every pair of places in Germany: how long can somebody stay? An evening means leaving after 17:00, home by midnight, at least 3 hours there. A day out means leaving after 8:00, home by 22:00, at least 6 hours there. Then compared with the average travel time from 8:00 to 20:00, as the map would show it. The hours are my assumption. Homes: 450 stops drawn at random, so villages with an early last bus are in it. Places: 500 busy stops. Simplified as in idea 19.

| Average there | Evening works, weekday / Saturday | Day out works, weekday / Saturday |
|---|---|---|
| under 1 h | 95% / 97% | 100% / 100% |
| 1 to 1½ h | 84% / 92% | 100% / 100% |
| 1½ to 2 h | 44% / 54% | 100% / 100% |
| 2 to 3 h | 1% / 2% | 99% / 100% |
| 3 to 4 h | 0% | 82% / 82% |
| 4 to 5 h | 0% | 15% / 15% |
| over 5 h | 0% | 0% |

The average alone nearly decides it, and the borders fall on steps the colour scale already has: 90 minutes, 3 and 4 hours.

**For groups only with the longest trip.** Groups of 3 and 5 from one region, Saturday: how often does it work for all of them?

| Shown | Up to 1½ h, evening | 2 to 3 h, day out |
|---|---|---|
| Average of the group | 12 to 39% (between 1 and 1½ h) | 63 to 83% |
| Longest trip of the group | 55 to 98% (between 1 and 1½ h) | 99 to 100% |

With the average the words would promise too much, because somebody has further to go than the others.

**What to make of it.** Three short words beside the legend, or in the card of a tapped tile: "up to 1½ h: works for an evening; up to 3 h: for a day out; over 4 h: stay the night." They cost no calculation. Only with one place, or in the view of the longest trip. A suggestion for the owner after the first trial. It fits "the goal is the feeling, not the literal time" better than another figure. The idea "An evening together" of the session on fair division answers the question exactly for one group; this is the rough and free version.

Programs: `measure/together/stay.c`, `stay-judge.py`.

## 22. A step to the side (dropped)

**Where it comes from.** A bacterium does not know where the food is. It only notices whether the last step made things better. Water snails follow smells in a similar way ([Wyeth 2019](https://doi.org/10.1242/jeb.185843), abstract, found through PubMed). For somebody choosing a home: would a short step to the side make the trips shorter?

**Trial.** Germany, weekday, average from 8:00 to 20:00, walks included. 57 random sets of four destinations, for each 400 homes drawn by residents, average trip up to 2½ hours. How much shorter is the average trip from the best tile nearby?

| Within | Typical gain | More than 10 min |
|---|---|---|
| 0.5 km | 4 min | 1% |
| 1 km | 8 min | 28% |
| 2 km | 11 min | 59% |
| 5 km | 18 min | 83% |

For half of the homes that gain over 10 minutes within 2 km, the better tile has the same colour, so the map does not show it.

**Why dropped.** Everybody knows the rule "live nearer to the station". The best of three simple choices (nearest train station, busiest stop, stay) already gives 9.4 of the 11.8 minutes within 2 km. Only 19% miss more than 5 minutes by it, 5% more than 10. It would also point to a single best tile, which the owner does not want.

Programs: `measure/words/all.c`, `grad.py`, `step-aside.py`.

## 23. The map in words

**Where it comes from.** People who cannot see build a map in their head from descriptions, touch and movement. Description alone is the weaker way for finding things on the spot ([Papadopoulos 2018](https://doi.org/10.1080/10400435.2017.1307879); [Santoro 2020](https://doi.org/10.1163/22134808-20191431), abstracts, found through PubMed). For coloured maps on a screen it helps clearly:
- 20 blind or low-vision people answered 44% of the questions correctly with a map made of text, 23% with a table. Sighted people: 82% with the picture, 72% with the text map, 32% with the table ([Biggs 2026](https://arxiv.org/abs/2605.07849), main parts read). So a table is not a substitute.
- A summary by a grid of nine fields, made anew for every view, worked for four of five screen-reader users. They missed a search and comparisons ([AltGeoViz 2024](https://arxiv.org/abs/2406.13853), full text).

**Today.** The page announces its status and names its buttons. The map itself is only called "Map". What it shows is not said anywhere in words; single places can be searched.

**Trial.** How much of the map fits into a few sentences? 30 maps for one place and 30 for the average of three, tiles with residents within 200 km, Germany. The words are turned back into colours and compared with the real map, in the ranges 1, 2, 3 and 6 hours.

| Said in words | Right range, one place | Right range, three places |
|---|---|---|
| Only the distance ("1 hour reaches 15 km") | 69% | 68% |
| Reach in eight directions | 73% | 74% |
| The same and 12 towns with their times | 78% | 79% |
| The same and 25 towns | 79% | 80% |

With 12 towns, 0.3 to 0.6% of residents are two or more ranges off. More towns bring almost nothing.

**Example** (Osnabrück, one place): "One hour reaches about 10 to 15 km. Two hours reach furthest to the southwest (60 km), east (55 km) and west (50 km), and only 20 to 25 km to the north and south. Münster 1 h 32, Hannover 2 h 30, Bremen 2 h 37, Düsseldorf 3 h 12, Cologne 3 h 40."

**Reservations.** The simplest sentence already gets two thirds, so the directions add less than one would hope. "Right range" is measured on a calculation, not on people: nobody who uses a screen reader has tried it. The towns must be chosen by size, never by how quickly they are reached, or it becomes the shortlist the owner does not want.

**What to make of it.** A hidden text at the map, renewed with every result, for screen readers. No sighted visitor sees it and nothing on the page changes. The times are there already, so it needs no new data. A suggestion for the owner after the first trial.

**Prepared as a patch, off by default:** `living-navigation/map-in-words.patch`, against b27e2551 of the new page (`web/`, and one line in `prototype/pack_trial.py` that takes `towns.json` along). With `#trials=1&words=on` a hidden section "The map in words" stands before the legend, and the map refers to it.
- It describes the part of the map in view. The page only works out the tiles in view, so more is not there to describe.
- First the share: "Half of the residents in view are within 2 hours 35 minutes, nine in ten within 3 hours 45 minutes."
- Then how far one gets in the directions, from the place or from the middle of several that lie within 60 km of it. Otherwise, or with the place out of view, the typical time in nine parts of the view. That form carries less: 60 to 61% in the right range, 69% with 12 towns; one number for everything 45 to 47%. But "how far from the middle" is meaningless for places far apart.
- Then up to 12 towns by size, never by time. Names and places: Natural Earth, public domain, named in the credits while the text is on. The order: residents in the page's own tiles within 8 km (`measure/words/towns.mjs`), 417 towns with 5,000 or more, 11 KB. Hamburg is 13th, Mannheim 53rd. Some towns are missing in the source. Where residents are an estimate the order can be off: Tallinn gets 0.8 million within 8 km, more than the city has, though Estonia as a whole is right.
- It is written when a result is complete. If places, hours or direction change, the old text goes at once. In "Compare with here" the lists say "quicker" and "slower".
- Legend: a screen reader heard "15 ½–1 h 40 50 1–2 h", without any colour. Now it hears one sentence with the colours. Card, status and direction switch: "from Kassel: 1 hour 5 minutes" instead of an arrow and "1 h 05"; "Add as place" without the plus sign.

Checked in Chromium with the new page (b27e2551) at laptop size: start, one place at four zooms, three places near and far, evening, other direction, comparison, off again. How far one gets for Osnabrück agrees within 5 km with a separate calculation from the page's tile values. Going through 165,000 tiles took 19 ms. With the switch off, the picture is the same pixel for pixel, no extra file is loaded, and the page differs only in the hidden trial switch (and in which of the two searches had answered, as the address search cannot be reached here). At phone size one place at three zooms works too. Still to do when it is built in: the script that puts a version mark on the program files (`from "./…"`) should also mark `import("./mapinwords.js")`, else a browser may keep an old copy. Not done: several places and the comparison at phone size, the page's own long checks, a real screen reader, and above all somebody who uses one.

Program: `measure/words/words.py`.

## 24. The lean season (dropped)

**Principle.** The size and place of a home range is often thought to be set by the poor months, not by the average of the year. The poor season of public transport is Sunday. If homes that look alike on a weekday differed a lot on Sunday, the map for "where to live" should say so. No paper was read for this; one search gave four titles, and the trial was quicker.

**Trial.** 80 goals in Germany, homes with 20 residents or more drawn by residents, up to 150 minutes away on a weekday, average of all departures from 8:00 to 20:00 with waiting. Once with one goal, once with the average of four goals within 120 km.

| | One goal | Four goals |
|---|---|---|
| Sunday longer than the weekday, half of the homes | 3 min | 3 min |
| one home in four / in ten: more than | 8 / 15 min | 7 / 12 min |
| no connection on Sunday for some of the day | 3.0% | 3.2% |
| Homes alike on a weekday (within 3 min), difference on Sunday: half / one in ten more than | 3 / 17 min | 3 / 12 min |
| At least 10 min better on a weekday, but worse on Sunday | 2% | 1% |
| Same colour range on both days | 80% | 85% |

**Result.** The weekday map already answers the question for nearly everybody, and the page has a switch for the day. A warning would be right for about 3 homes in 100, all of them more than an hour away on a weekday. Not passed on.

**Limits.** Germany only; the times before 8:00 and after 20:00, where Sunday is thinner, are not in it. The minutes in the table leave out the homes without a connection. The goals are stations, not addresses.

Program: `measure/words/lean.py` (it needs a weekday and a Sunday run of `all.c`; both were made from the same timetable with the same hours, 13.3 and 7.0 million hops).

## 25. The pigeon's one way home

**Principle.** Pigeons that know an area fly their own habitual route home, although it stays clearly longer than the shortest one. People with a daily trip are often like that too. Our minutes assume the opposite: at every moment the best stop within walking distance. Are they too good for somebody with a habit?

**Sources** (found through PubMed, abstracts read, not the full texts)
- Biro, Meade and Guilford 2004, [doi 10.1073/pnas.0406984101](https://doi.org/10.1073/pnas.0406984101): stereotyped, "surprisingly inefficient" routes; birds released off their route fly back to it.
- Meade, Biro and Guilford 2005, [doi 10.1098/rspb.2004.2873](https://doi.org/10.1098/rspb.2004.2873): the same in the local area.
- Guilford and Biro 2014, [doi 10.1242/jeb.092908](https://doi.org/10.1242/jeb.092908): review.

That people behave like this on public transport is my assumption, not from these papers.

**Trial, first part: is one stop enough?** Germany, weekday, 20 goals, 20,000 homes drawn by residents, leaving every 5 minutes from 8:00 to 20:00 with waiting, 40,256 pairs with 15 to 150 minutes. Always boarding at the same, well-chosen stop is 0.0 minutes longer than the page's figure for half of the pairs, 0.6 for one in ten; 5 minutes or more for 1%. **The map is honest for people with habits. No change needed.** (The walks between stops are straight lines times 1.3 here.)

**Second part: is it the nearest stop?** The card of a tapped tile says "Near ..." with the nearest one. Measured on the page itself, homes drawn by residents:

| Goal and view | Starting at the nearest stop costs 5 min or more |
|---|---|
| Berlin Hbf, Berlin | 4 to 10% of homes |
| Bochum Hbf, Ruhr | 12 to 14% |
| Frankfurt Hbf, Wetterau and around | 19 to 25% |
| Berlin Hbf, Brandenburg | 36% |

Typical in the country: the nearest stop has a rare bus, the railway station is 10 to 20 minutes away on foot.

**Correction.** An earlier version said the nearest stop was the wrong one for about half of the homes, and over 10 minutes slower for 21%. That came from walks between stops that were 2 minutes too long each. On the page, "from the nearest stop" may include walking on from there to another stop, so the difference is smaller.

**Prepared as a patch, off by default:** `living-navigation/best-stop.patch`, against b27e2551 (`web/`). Switch: `#trials=1&beststop=on`.

![One place on a laptop, one and three places at phone size](living-navigation/best-stop.png)

- One line, "Best stop: Nidda Bahnhof, 17 min walk" (the picture still shows the longer "on foot"), only if starting at the nearest stop takes 5 minutes or more longer on average over the chosen hours. Otherwise the card is as today.
- **Smallest average, not "best most often":** a stop that is best most of the time can still be a bad habit if it fails badly in between.
- **The named stop is where one boards** (or gets off, "from the places"). In 45 of 290 cases the stop with the smallest average was one that one only walks past; the page then names the one behind it. It finds that out from the walks between stops, which the search has loaded already. If no stop has 60% of the moments, there is no line.
- "If two are equal, the nearer one" was tried and taken out: the nearer one is often just the one that is walked past.
- **Several places:** named only if the stop is within 3 minutes of the best for each of them and one boards at the same stop for all; no line in long lists and while comparing.
- **Speed:** the card does not wait. The line comes 0 to 0.7 s after the tap, half of them within 0.45 s on a laptop. About 1 ms of work a tap on the page's thread; with 20 taps there were as many pauses with the switch on as off (both from painting the map). In a city about nine taps in ten end after the first, small question.
- Checked at laptop and phone size, both directions, one and three places, switched off. In 800 tiles no single stop was ever better than the page's own figure, as it must be.

**Open**
- **Long walks.** Lines such as "48 min on foot" appear in the country. That is what the page's minutes assume already; the line only makes it visible. A limit (say 30 minutes) would hide it, not change it.
- **Putting the patches together** (waiting line, best stop, map in words). Waiting line and best stop change the same six places: `main.js` before `renderSelection` (each adds a function), in `renderSelection` (one `lines.push` each before the residents: waiting line first, then best stop) and in `onChange` in `start`; `regionmap.js` `sendWork` (both add the same last argument, once is enough), the messages from the worker and the list of what is handed out; `settings.js` the list `TRIALS`; `tileworker.js` after `work` and in `handle`. The waiting line also needs its new `tiles.wasm` and was made against `docs/page`, not `web/`. The words collide with best stop in `renderSelection`, in `start` and in `TRIALS`. Everywhere both sides stay; nothing contradicts. The session with the hours chart tried waiting line, best stop and hours chart together at phone size: they work with both blocks kept and one closing bracket added in `main.js`, `regionmap.js` and `tileworker.js`. All lines together make the card 437 of 844 pixels high, and it then hides the tapped tile.
- Example checked on the page: Berlin, Mittelbruchzeile to Berlin Hbf takes 39 minutes from the nearest stop, 36 by the page's figure. Under 5 minutes, so no line. The 39 against 27 of the first trial came from the wrong walks.
- Not looked up: walks to stops of additional sets (Paris, Lyon). Not tested: outside Germany, a real phone, Firefox and Safari, the page's long checks.

Programs: `measure/words/board.c` and `board.py` (first part), `boards.js` (on the page; give it the folder of the packed page).

## 26. Room to live: quick to reach and not crowded (ecology)

**What animals do.** An animal looking for a home weighs food against crowding. A rich meadow full of others can be worth less than a poorer, empty one. Ecologists call the balance the ideal free distribution. According to PubMed (abstracts only): [the idea and why the same place is worth more or less depending on how full it is, 2020](https://doi.org/10.1111/1365-2656.13352); [elk in Yellowstone looked for food when there were many of them and for safety when there were few, 2023](https://doi.org/10.1111/ele.14155); [mosquitoes avoid places already taken, 2022](https://doi.org/10.1086/721009). Against it: [caribou did not follow the simple rule, 2024](https://doi.org/10.1038/s41467-024-48657-8).

**For the map.** Many people look for exactly this: quick to work, but quiet. Today the map shows only the first half, and its best colours are nearly always the densest districts. The residents of each tile are in the page already.

**Trial.** Neighbours = residents within 1 km. 77 goals in Germany (of 80; the others have fewer than 50,000 residents within 45 minutes), weekday, tiles with 20 residents or more.

| Of the residents within 45 minutes of a goal | Middle goal | From, to |
|---|---|---|
| have fewer than 10,000 neighbours | 34% | 5 to 73% |
| fewer than 5,000 | 9% | 1 to 31% |
| fewer than 2,000 | 1% | 0 to 7% |

Travel time explains about a third of the differences in crowding (middle goal; from nothing to three quarters). So the colours don't show where it is quiet.

![Berlin Hbf: all tiles, then crowded ones faded at 8,000 and 3,000 neighbours](living-navigation/room-to-live.png)

*Berlin Hbf, the page's colours roughly: green under 30 minutes, blue up to 60, yellow and orange up to 2 hours. Grey: more neighbours than chosen.* With the crowded tiles faded, quick and quiet spots appear that nobody sees in the first picture: the edge of the forest in the west, villages at the ends of the S-Bahn.

**How it could look:** one slider, "Neighbours within 1 km: any ... few", that turns fuller tiles grey. Areas and colours stay, no list, no best tile: it fits the rules for the map. Off as a rule.

**Limits**
- Few neighbours is not the same as quiet: a motorway or a factory also has few. The page has no data on noise.
- Residents outside Germany come from other sources; not compared.
- Speed in the page not measured: neighbours need one sum for each tile, once.
- Not built. It is a new control on the page, so the owner decides.

Program: `measure/words/room.py`.

## 27. Home before dawn: when does the last trip home leave? (bats)

**What animals do.** Bats have a hard limit: they must be back before light. According to PubMed (abstracts only), their return follows sunrise through the whole year ([Colombia 1978](https://doi.org/10.1007/BF00349991)), and the last ones come home within about an hour of the first ([Netherlands 1974](https://doi.org/10.1007/BF00344923)). How far they can fly for food depends on the way back as well as on the way there.

**For the map.** Whoever goes to a play or to friends asks the same: until when do I still get home? The map gives averages. Its night value says that nights are slower, not when it is over. Idea 8 measured the night's average; this is the moment.

**Rule without a limit to choose.** The last trip home is the departure before the longest gap of the night (20:00 to 4:00). A first rule, "at most 30 minutes longer than by day", failed: in 73% of the cases a small gap earlier in the evening already broke it.

**Trial.** Germany, Mon-Thu, 20 goals, 20,000 homes drawn by residents, trips from the goal home, waiting included. The timetable is read backwards (`late.c`).

| Home, minutes away by day | Pairs | Last trip: one in ten before | half before | then the next trip gets home later by (half) |
|---|---|---|---|---|
| 30 to 60 | 5,328 | 23:55 | 1:30 | 3½ h |
| 60 to 90 | 9,024 | 23:10 | 0:00 | 4¾ h |
| 90 to 120 | 11,367 | 22:25 | 23:25 | 5 h |

- **It is a cliff:** in 95% whoever misses the last trip gets home more than 2 hours later.
- **The day's minutes don't tell it:** they explain 39% of the differences. Of two homes equally far from the same goal by day, the last trip differs by over half an hour in 47%, by over an hour in 26%.
- On Saturday it is later: half of the homes 30 to 120 minutes away until 1:30 instead of midnight.

Example, from Hannover Hbf, all about 65 minutes away by day: Nordstemmen until 23:35, Stadthagen until 0:25, Ditterke until 0:55. A little later, one is home at 5:00 to 6:20.

![Hannover Hbf: minutes by day, and the last trip home](living-navigation/last-trip-home.png)

**How it could look:** one line in the card of a tapped tile, "Last trip home 23:35, the next one arrives at 5:00". The search from a place already holds every departure and arrival; the direction must be "from the places". A second map like the one on the right would be the bolder form.

**Limits**
- Trips after 6:00 were not in the trial; they count as home at 6:30, so the last gaps can be longer.
- 20 goals, all in cities. Goals in the country would be earlier.
- Real evenings have delays and cancelled trains; a last trip with a tight change is a risk the line must not hide.
- The first run used the Saturday file by mistake. It showed when buses ran all night to villages on a "weekday"; everything above is the weekday, run again. Ideas 22 and 24 to 26 were checked: they had used the weekday.
- The figures above come from the trial; on the page only the correctness and speed were checked (below).

**Prepared as a patch, off by default:** `living-navigation/last-trip.patch`, against b27e2551 (`web/`), as for "Best stop". Switch: `#trials=1&lasttrip=on`.

![Two places at phone size](living-navigation/last-trip-card.png)

- **One place:** "Last trip 0:31, next arrives 5:18 (timetable)". The time is when to leave the door. **Several places:** the one where it is over first, "Last trip 22:04 from Göttingen Bahnhof/ZOB (timetable)". At phone size a long name cuts off the end, "(timetable)".
- **Both directions.** "To the places" is the way home when friends meet at the tapped tile.
- **No line** if no gap of 2 hours follows, if one is there within an hour at any time, if a place has no trip after noon, with long lists and while comparing.
- **Friday to Sunday, "from the places":** the search joins everything that leaves after midnight. If one still gets there before 4:00, the line says "Last trip after midnight (timetable)", without a time. A time would need the search of the next day as well. "To the places" gives the time on every day.
- **Below the buttons, in one line:** in 62 taps no button moved.
- **Right?** The trips it reads give the page's own hourly minutes again: 300 tiles, 7,200 hours, 58 of them more than a minute apart. The 26 of them looked at are all between 23:00 and 3:00, and the page is quicker each time. That fits walking all the way, which the page allows and these trips leave out; it was not checked one by one.
- **Speed:** 0.1 ms in the worker as a rule, 2.8 at most. No new file.
- **Putting it together with the others:** the same places as "Best stop" (`sendWork` with the same change, the list of messages, `TRIALS`, `onChange`, after `work`). Keep both sides. It adds nothing to the lines of the card itself.
- **Not tested:** outside Germany, a real phone, Firefox and Safari, the page's long checks, screen readers (the line is not read out when it arrives). On-demand buses missing in the data make a last trip look earlier than it is.

Programs: `measure/words/late.c`, `late2.py` (figures), `latemap.py` (picture).

## 28. The bees' dance: pass a find on (honeybee swarms)

**What animals do.** A swarm looks for a new home with scouts. Whoever has found something dances: where it is and how good it is, in one short sign. According to PubMed (abstracts only), better sites get longer dances, and the first bee to find a site usually reports it even if it is only fair, so that the swarm hears of everything ([2008](https://doi.org/10.1242/jeb.021071)). Between two equally good sites, scouts stop each other's dances, which ends the deadlock ([2012](https://doi.org/10.1126/science.1210361)).

**For the map.** A meeting place is chosen by a group, but one person sits at the map. Today that person can only send a picture of the screen, or a link to a ready-made list. Own places have no link, on purpose: they stay in the browser.

**Idea.** A button "Copy as text" on the card of a tapped tile. It copies what the card says already, for a chat (figures from the page on 23 December):

> Near Lich Erich-Kästner-Schule: 2 h 28 on average by day, Mon–Thu
> Fulda 2 h 54 · Kassel-Wilhelmshöhe 2 h 44 · Frankfurt Hbf 1 h 46

Each person finds their own line, which a picture of a map does not give. Two such messages under each other are already the comparison.

- **Privacy:** nothing leaves the page by itself. The names in the text are those the visitor gave the places; somebody who searched for an address would send it along. So the text should be visible before it is copied.
- **Effort:** small. The page has the lines of the card and copies links already.
- **Not for this:** voting, chat, a link with own places. That would need a server or put addresses into links.
- Not built and not tried with people.

## 29. The chimpanzees' breakfast: be there on time (planning ahead)

**What animals do.** According to PubMed (abstract only), chimpanzees leave their sleeping nests earlier, often in the dark, when breakfast is a fruit that is soon gone, above all when it is far away ([2014](https://doi.org/10.1073/pnas.1407524111)). They plan from the arrival backwards.

**For the map.** The page's minutes are an average over all moments of leaving. Somebody with work at 9:00 plans backwards, too: when do I have to leave?

**Trial 1: be there at 8:00 or 9:00.** Germany, Mon-Thu, 20 goals, 20,000 homes drawn by residents. Needed time = 9:00 minus the latest moment to leave home. Compared with the average from 8:00 to 20:00.

| Minutes by the average | Pairs | Needed for 9:00, against the average: one in ten / half / nine in ten below | over 15 min longer |
|---|---|---|---|
| 15 to 30 | 1,181 | -4 / 0 / +3 | 0% |
| 30 to 60 | 5,112 | -9 / -1 / +5 | 0% |
| 60 to 90 | 8,727 | -14 / -4 / +7 | 2% |
| 90 to 120 | 10,910 | -17 / -4 / +11 | 6% |

For 8:00 it is the same within a minute or two. **The average is a fair figure for commuters, and rather too long than too short.** No second view "arrive by" is needed for choosing a place. Dropped.

**Trial 2: the early shift.** The mirror image of the last trip home (27): share of homes that do not reach the goal by 6:00 with a trip that starts at 3:00 or later.

| Minutes by day on a weekday | Mon-Thu | Saturday | Sunday |
|---|---|---|---|
| 30 to 60 | 0% | 3% | 8% |
| 60 to 90 | 4% | 16% | 24% |
| 90 to 120 | 32% | 42% | 50% |

On Sunday, of two homes equally far on a weekday (30 to 90 minutes), the first arrival differs by over an hour in 15%. That matters to those who work in hospitals, care homes and bakeries, and to few others. **Not proposed now.** If the owner keeps "Last trip" after the trial, "First trip arrives 6:55" can come from the same code, for Saturday and Sunday only.

**Limits.** The 20 goals are places in cities. Trips that started before 3:00 are left out.

**Looked at and left alone:** taking turns, as animals on guard do, instead of meeting in the middle. The session on fair division has it.

Programs: `measure/words/morning.c`, `first.c`.

## 30. The troop goes at the pace of its small ones

**What animals do.** According to PubMed (abstract only), baboons of different size change their pace to stay together; the small ones bear most of the cost ([2021](https://doi.org/10.1098/rspb.2021.0839)).

**For the map.** It walks at 4.8 km/h. A grandmother or a family with a small child does not. According to PubMed (abstract only), the average normal pace runs from 5.2 km/h (men in their forties) to 3.4 (women over 80), from 41 studies ([2011](https://doi.org/10.1016/j.physio.2010.12.004)). The session on medical imaging has tried 4.7 to 4.2 km/h: 94% of the colours stay.

**Trial.** Germany, Mon-Thu, 8:00 to 20:00, from 20 stations to 20,000 homes drawn by residents. All walks at 3.4 km/h, those between stops too; the change time of 3 minutes stays.

| Minutes at 4.8 km/h | Pairs | Longer at 3.4: one in ten below / half / nine in ten below |
|---|---|---|
| 30 to 60 | 5,330 | 1 / 3 / 5 |
| 60 to 90 | 9,016 | 1 / 3 / 6 |
| 90 to 120 | 11,350 | 1 / 3 / 7 |

- Two homes equally far at 4.8 km/h (30 to 90 minutes) differ by 1 minute at 3.4 (middle), never by over 10.
- Groups of four with one slow walker: the best of the 20 stations changes in 0.2%.

**So no setting for the pace is needed.** One control fewer to discuss.

**Limits.** Starts are stations, so one walk is missing; from a home to a home it is about twice the walk to the stop. Walking all the way is left out. Stairs, lifts, wheelchairs and the fear of missing a change are something else and not in it.

Program: `measure/words/late.c` with walks multiplied by 1.41.

## 31. Asleep on the way

**What animals do.** According to PubMed (abstract only), frigatebirds on flights of up to 10 days sleep in the air, but only 0.7 hours a day ([2016](https://doi.org/10.1038/ncomms12468)). So possible, but poor sleep.

**For the map.** Eight hours by day cost a day; eight hours in a night train cost a night. The map counts both the same, and its usual average from 8:00 to 20:00 does not see the night train.

**Trial.** One vehicle, on board by 1:00 and after 19:30, 6 hours or more in it, arrival between 5:00 and 10:00. 60,000 random pairs of homes in Germany; half of them lie over 300 km apart, a fifth over 450.

| Distance | Stops within 15 km of both homes | within 30 km | within 30 km, without Flix |
|---|---|---|---|
| 300 to 450 km, Mon-Thu | 7% | 17% | 8% |
| over 450 km, Mon-Thu | 14% | 29% | 19% |
| over 450 km, Friday | 16% | 33% | 17% |

**Not proposed for now.** Within Germany it helps few pairs, most of the rides are long-distance buses, and nobody promises a bed. With more countries joined, the far pairs grow in number: then a line in the card ("overnight without a change: leaves 22:04, arrives 7:12") could be worth another look.

**Limits.** Distance as the crow flies stands in for the way to the stop; whether a bus or train runs there so late was not checked. Seats and prices are unknown.

Program: `measure/words/asleep.py`.

## 32. When to stop looking

**What animals do.** An animal on a berry bush has to know when to move on. The theory: go as soon as the bush gives less than the surroundings do on average. So it must have an idea of what is to be had elsewhere. According to PubMed (abstracts only), gerbils follow that rule, and so do the people who do not stay too long ([2024](https://doi.org/10.1038/s42003-024-06683-8)); on average people stay too long ([2020](https://doi.org/10.3758/s13414-019-01941-y), [2023](https://doi.org/10.1073/pnas.2305596120)). When they leave depends on what the surroundings offer ([2020](https://doi.org/10.1523/JNEUROSCI.2586-19.2020)).

**For the map.** Somebody taps tile after tile: 2 h 14, 2 h 09, 2 h 17. Is that good, or is there something at 1 h 45? The card does not say, and the colour cannot: its steps are 30 to 60 minutes wide there.

**The idea.** One line below the average, with several places only: **"No place is more than 6 min quicker."** It names no tile and makes no list, as the spec wants. If the number is small, one can stop and look at rents, friends or a lake instead.

**Trial.** Germany, weekday, 35 goals, 450,608 inhabited tiles. A made-up visitor taps tiles in the best colour, drawn by residents. How far is the first one behind the best inhabited tile?

| Places | One in ten below / half / nine in ten below | At most 10 min behind |
|---|---|---|
| 2, whole country | 3 / 15 / 36 min | 35% |
| 3, whole country | 4 / 16 / 41 min | 31% |
| 5, whole country | 5 / 20 / 44 min | 22% |
| 2 workplaces, 15 to 90 km apart | 2 / 6 / 11 min | 84% |

What would knowing it change? Without the line the visitor stops after three taps in a row without progress; with it, as soon as at most 10 minutes are left, or after ten taps.

| Places | Without: taps, minutes behind at the end | With |
|---|---|---|
| 2 workplaces | 6.1 taps, 4 min | 1.4 taps, 6 min |
| 3, whole country | 6.1 taps, 12 min | 5.9 taps, 11 min |

- **Two workplaces: clear.** Most tiles of the best colour are good enough, and the line says so after the first tap.
- **Groups across the country: no better place by itself.** The line only tells that something better exists, not where. For that there is the window of the session on medical imaging (its section 5p), where the colours count from the best place. The two fit together: the line says that it is worth switching.

**Limits.** The visitor is a rule in a program, not a person. 45 of the 80 goals fell out because fewer than half of the tiles sampled had a time for them. Not built. **Does the page know the lowest average when somebody taps? No** (read in the code of b27e2551): it works out only the tiles of the regions in view, zoomed out only the coarser ones. So the line could say "No place on this part of the map is more than 6 min quicker", enough for two workplaces that are both in view; for the whole country it would need a calculation of its own.

**Suggestion for the owner,** kept as a note: the window (section 5p there) is tried first. If the owner likes it, this line can go with it for two workplaces.

Program: `measure/words/enough.py`.

## 33. Bats call rarely while the prey is far (tried and dropped)

**What animals do.** The closer the prey, the faster a bat calls. According to PubMed (abstract only), a model of 2026 describes the rate as falling with distance, in broad agreement with recordings ([2026](https://doi.org/10.1186/s12915-026-02774-6)).

**For the search.** On a trip of ten hours, one connection more that arrives two minutes earlier hardly matters; on a trip of twenty minutes it does. So: note a boarding only if it arrives earlier than the last one noted there by more than a share of the travel time.

**Trial.** The page's engine (b27e2551) compiled for this computer, Germany alone, Mon-Thu, 3 stations as places, 20,000 homes, average 8:00 to 20:00. First line: as today.

| Share of the travel time | To: search, entries kept | same colour | From: search, entries kept | same colour |
|---|---|---|---|---|
| none | 2.8 to 3.2 s, 9.19 million | | 1.6 s, 5.14 million | |
| 1/64 | 3.1 s, 9.04 million | 99.9% | 1.7 s, 4.97 million | 99.4% |
| 1/32 | 3.1 s, 8.83 million | 99.8% | 2.0 s, 4.79 million | 99.2% |

**Why it brings nothing.** The test catches about three in four boardings, but nearly all of these the engine drops anyway a moment later, exactly and as cheaply. What is left are real departures with real gaps between them: there is little that is almost the same. The largest error "from the places" was 50 minutes in one home; not looked into, because the idea is dropped.

**Limits.** Not tried in the page's search by region, nor in WebAssembly. The change is the same there, but the reason above does not depend on it.

Program: `measure/words/bat.c`.

## 34. Minutes as they feel

**What animals do.** Two small monkeys were given the choice between little food near and more food far away, or little now and more later. Marmosets wait longer, tamarins travel farther ([Stevens and others 2005](https://digitalcommons.unl.edu/psychfacpub/517/), search excerpt). A minute of waiting and a minute of travelling are not the same thing to them.

**Nor to people.** A review of 606 studies from 52 countries suggests counting walking and waiting 1.5 to 1.75 times instead of the usual 2 ([2026](https://eprints.whiterose.ac.uk/id/eprint/225392), search excerpt). The map counts every minute once.

**Trial.** Germany, Mon-Thu, leaving 8:00 to 20:00 every 5 minutes, from 20,000 homes drawn by residents to 80 goals, always the quickest trip. Typical trip (middle values):

| Minutes in all | on foot | riding | waiting for the first departure | waiting at changes | changes |
|---|---|---|---|---|---|
| 30 to 60 | 8 | 26 | 7 | 5 | 1.0 |
| 60 to 90 | 9 | 46 | 11 | 9 | 1.5 |
| 90 to 120 | 9 | 68 | 14 | 12 | 2.0 |
| 2 to 4 h | 10 | 133 | 21 | 20 | 2.7 |

What changes with felt minutes, homes 30 to 120 minutes away:

| Counted | Pairs of homes 10 or more minutes apart that swap | Groups of 4: another of the 80 goals is best | felt minutes lost by going by real time |
|---|---|---|---|
| walking and waiting 1.5 times | 0.1% | 4% | 0.1 |
| 1.75 times | 0.5% | 7% | 0.1 |
| 1.75 times, first wait half, 5 minutes per change | 1.1% | 12% | 0.4 |
| 2 times, 10 minutes per change | 1.5% | 15% | 0.7 |

**So the real minutes are enough,** as the specification has them. Long trips simply have more of everything. A setting for "felt time" would be one more control for the same picture. Two homes with the same real time do differ, by 3 felt minutes in the middle and 10 in one pair out of ten (1.75 times).

**Limits.** The quickest trip stays the quickest: somebody who hates changing would take another one, which is not worked out here. The weights are averages over many people; a person with heavy luggage or a painful knee is not in them. The goals are stations, so the walk at the far end is missing. All changes take 3 minutes.

**Read along the way, no trial: maps in the head follow the line map.** In London the length on the tube map sways the choice of route twice as much as the travel time ([Guo 2011](https://econpapers.repec.org/RePEc:eee:transa:v:45:y:2011:i:7:p:625-639)). In Greater Paris people draw 15 landmarks more like the line map than like the real one, drivers too ([2024](https://link.springer.com/10.1007/s00426-023-01925-6)). Both as search excerpts. It is a good reason for this website: what people carry in their heads is neither distance nor time.

Programs: `measure/words/felt.c`, `felt.py`.

## 35. Deer still stop at the Iron Curtain. Do trains?

**What animals do.** Between 2005 and 2011 red deer in the Bohemian Forest wore transmitters. Czech deer turned round where the fence had stood, though it was long gone: calves learn the ways from their mothers ([press report](https://phys.org/news/2014-04-iron-curtain-barrier-deer.html), search excerpt; the study itself was not found). That routes are learned is shown by bighorn sheep and moose: brought to new land, they needed decades until they migrated again (found through PubMed: [Jesmer 2018](https://doi.org/10.1126/science.aat0985), abstract).

**Question.** Timetables are habits too. Does a trip across the former inner German border take longer than one of the same length beside it?

![Extra minutes across the former border](living-navigation/border.png)

**Trial.** Mon-Thu, leaving 8:00 to 14:00, waiting included; 440 destinations, half of them within 40 km of the former border; homes drawn by residents, 10 to 50 km away, Berlin left out.

| Distance | same state | other state | across the former border |
|---|---|---|---|
| 10 to 20 km | 81 min | 91 | 127 |
| 20 to 30 km | 104 | 107 | 147 |
| 30 to 40 km | 123 | 129 | 170 |
| 40 to 50 km | 141 | 144 | 186 |

- **Most of the 40 minutes is the thinly settled land,** not the border. Compared at the same distance and with as many residents around both ends, **9 minutes remain (6 to 13)**; 10,000 pairs, 223 destinations.
- **Cross-check:** the same line moved sideways by 15 to 75 km gives between 20 minutes less and 2 more. Only the true place stands out.
- A second way of comparing gives 8 minutes (5 to 12). **For all other state borders it gives 5 (2 to 9).** So a part of it, perhaps half, is what any state border costs; the two ranges overlap.
- Leaving 8:00 to 20:00 gives 9 minutes as well (5 to 13), but there most pairs drop out, because the last bus goes before 20:00.

**What it is good for.** No new button. It is a story that shows in one picture what the map can see: for the start page, for a newspaper, or for the first message about the website. A suggestion for the owner.

**Limits.** Hills and rivers (Harz, Rhön, Elbe) run along parts of the border and are not taken out; moving the line removes only what lies equally beside it. 10% of the pairs across have no trip at some time of the morning and are left out (3% beside it). Destinations are stops, changes take 3 minutes.

Programs: `measure/words/border_prep.py`, `honest.c` (last number 73), `border.py`, `border2.py`, `border_chart.py`. State shapes: Natural Earth (public domain), not in the repository.

## 36. "Only 30 minutes to the centre"

**What animals do.** A signal stays honest where cheating is costly or can be checked. Experienced bees that watched a dance mostly ignored the place it named and flew where they had found food themselves, in 93% of the cases (found through PubMed: [Grüter 2008](https://doi.org/10.1098/rspb.2008.0186), abstract).

**Here.** An advert for a home can name the quickest trip of the day, without the wait. The map shows the average with the wait. How far apart are they? (20,000 homes, 80 destinations, Mon-Thu, 8:00 to 20:00.)

| Quickest trip | average on the map: half of the homes / every tenth above | trips at most 5 min slower than the quickest: share of the day |
|---|---|---|
| 10 to 20 min | 22 / 30 | 99% |
| 20 to 30 | 35 / 45 | 88% |
| 30 to 45 | 52 / 64 | 66% |
| 45 to 60 | 71 / 84 | 50% |
| 60 to 90 | 100 / 118 | 41% |

- **"30 minutes" means about 41,** more than 45 for every fourth home.
- **The order is right all the same:** a home that is 10 or more minutes better in the advert is the slower one on average in only 2% of the pairs.

**Result:** nothing to build. But visitors will compare the map with an advert or a journey planner and find it a third too slow. The explanation that the wait is included is worth its place.

## 37. A safe detour

**What animals do.** They take a longer way if it is safer. Birds before the desert weigh the same: leave a poor resting place quickly, unless they are too weak to look for a better one (found through PubMed: [Domer 2021](https://doi.org/10.1111/1365-2656.13581), abstract).

**Here.** Somebody who fears missing a train plans 8 or 12 minutes for every change instead of 3. Extra minutes, half of the homes / every tenth above:

| Average trip | 8 min | 12 min |
|---|---|---|
| 30 to 60 min | 4 / 9 | 7 / 13 |
| 60 to 90 | 7 / 14 | 11 / 20 |
| 90 to 120 | 9 / 17 | 16 / 27 |
| 2 to 4 h | 12 / 24 | 22 / 39 |

**The map stays the same:** 0.6% and 1.3% of the pairs of homes swap; a group of four that goes by the normal map loses 0.3 and 0.7 minutes. Dropped as a setting. It answers a likely question, though: "and if I want time to change?" About 10% more.

**Thought of and not tried**
- **Decide on the way** (flies, locusts and young fish head for the middle between two goals and choose only when the angle gets wide; found through PubMed: [Sridhar 2021](https://doi.org/10.1073/pnas.2102157118), full text): how far can two people travel before they must choose between two places? Needs the ways, not only the times.
- **"No entry" marks** (Pharaoh's ants mark branches that lead nowhere; PubMed: [Robinson 2005](https://doi.org/10.1038/438442a), abstract): cross out areas already ruled out in a search for a home. Comes close to a shortlist, which the specification does not want.
- **Enough votes** (bees and ants move once enough scouts stand at one nest; PubMed: [Visscher 2007](https://doi.org/10.1146/annurev.ento.51.110104.151025), [Masuda 2015](https://doi.org/10.1098/rsos.140533), abstracts): is on the fair-division branch already.
- **Borders in the head** (people place cities by their state, [Stevens and Coupe 1978](https://cindy.informatik.uni-bremen.de/www3/www.sfbtr8.spatial-cognition.de/aigaion/index.php/publications/show/2203.html), search excerpt): a guessing game across state borders. "Guess first" is on the games branch already.

Programs: `measure/words/honest.c` (last numbers 180, 480 or 720 and 145), `honest.py`.

## 38. A map in the head has few drawers

**What brains do.** We remember a place twice: in which drawer it lies (quarter of the picture) and roughly where inside. The drawer stays, the detail blurs towards its middle (found through PubMed: [Huttenlocher 1991](https://doi.org/10.1037/0033-295x.98.3.352), [Haun 2005](https://doi.org/10.1016/j.actpsy.2004.10.011), abstracts). Only about four things are held at once. On maps of one colour with four shades 92% of the answers were right, with eight 68% ([source](https://core.ac.uk/download/149235946.pdf), search excerpt only, the paper refused the download).

**Here.** The page has 15 shades in five hues. The hues are the drawers, and that is a good fit: with one place 7 to 9 shades are in view, but only 4 hues. **With several places it breaks down:** the average of a group lies between two and six hours nearly everywhere, and that is one hue.

**How often two tiles in view that are 15 to 30 minutes apart have different colours** (Mon-Thu, 8:00 to 20:00; views around random residents, not around the best place; steps of the trial as built: 15, 30, 45, 60, 120 minutes):

| Places | Width of the view | one hue covers over 90% | usual colours | trial today: from the shortest time anywhere | from the shortest time in view |
|---|---|---|---|---|---|
| 2 | 60 km | in 67% of the views | 38% | 25% | **62%** |
| 3 | 60 km | 76% | 37% | 30% | **64%** |
| 5 | 60 km | 82% | 36% | 38% | **65%** |
| 2 | 150 km | 60% | 37% | 28% | **41%** |
| 3 | 150 km | 68% | 38% | 33% | **43%** |
| 5 | 150 km | 75% | 37% | 35% | **46%** |
| 2 | 400 km | 37% | **37%** | 16% | 16% |

![Around Stuttgart: usual colours, the trial today, and counted from the view](living-navigation/window_view.png)

(Drawn by a script with the page's colours. The pale violet spots on the left have no trip in the evening in this trial.)

**Suggestion for the trial "Best areas in detail".** Whoever looks for a home knows the region. There the trial today shows one dark colour, less than the usual map, because the shortest time lies elsewhere. So:
- **Zoomed in to about 150 km or less, count from the shortest time in view.** Zoomed out, as it is today; there it would be worse than the usual colours.
- **The colours must not swim while the map is moved.** For example a button "Colours for this area" that holds until it is pressed again. The legend shows real times already, so it stays true.
- No new calculation: the values in view are there.

**Limits.** Different colours are not yet colours a person tells apart; nobody was asked. Only views in which nearly every tile has a trip at all hours were counted (few with 5 places: 40 and 24). Germany only. The changing start is what the medical-imaging session warned of (5p), hence the button.

Programs: `measure/words/hues.py`, `window2.py`, `window_picture.py`.

## 39. Are a few landmarks enough?

**What people do.** We hang a region on a few known points. In a walk through a virtual town people learned more with five landmarks on the map than with three, and no more with seven ([Cheng 2022](https://doi.org/10.3389/frvir.2022.981625), main parts read).

**Here.** The astrophysics session has a trial that prints times beside towns (its idea 16). Can a visitor judge the land around by such numbers? Trial: 35 starts, views 60, 150 and 400 km wide; a reader takes the number of the nearest town for a random resident.

| View | colour alone: error | nearest of 5 numbers | nearest of 10 | the land takes longer than the number by (10 numbers) |
|---|---|---|---|---|
| 60 km | 4 min | 20 | 15 | 13 |
| 150 km | 7 | 36 | 27 | 25 |
| 400 km | 13 | 62 | 45 | 44 |

(Middle values. "Colour alone" is the middle of the colour's range, read without a mistake.)

- **No number of landmarks makes up for the colours.** Even 20 numbers leave 13 to 37 minutes.
- **The error has a direction:** the number is that of the station, nearly everybody around needs longer. Numbers of the town's most populous tile instead of the station: 4, 16 and 36 minutes instead of 13, 25 and 44.
- **For the trial:** the numbers are right for the town and good for that. They must not push back the colours, and few are enough. The colour in the dot, which it has already, helps against the mistake.

**Limits.** Far tiles without a late trip are left out, so real errors are larger. My towns are the largest ones with some distance between them, not the list of that session.

**Thought of and not tried**
- **Learning walks:** young desert ants walk small loops at first and look back to the nest again and again (found through PubMed: [Fleischmann 2017](https://doi.org/10.1242/jeb.158147), [Grob 2017](https://doi.org/10.3389/fnbeh.2017.00226), abstracts). For us: learn the colours on trips one knows. The medical-imaging session has it (5x).
- **Tiles with many residents first:** the tiles take a small part of the waiting time, the search before them the rest. No gain.
- **When to stop looking:** idea 32.
- **A legend that dims the hues not in view:** with one place 4 of 5 are in view, so little to dim.

Program: `measure/words/marks.py`.

## 40. Whiskers: slide a finger, and the minutes run along

**What animals do.** A rat does not press its nose on every spot. It sweeps its whiskers lightly over things, and steers them by what they touch ([Mitchinson 2007](https://doi.org/10.1098/rspb.2006.0347), [Voigts 2015](https://doi.org/10.1152/jn.00241.2014); found through PubMed, abstracts). It learns from the change along the way.

**Here.** On a laptop a small box with the minutes follows the mouse. A phone has only the tap: one tile, one card, and the card covers part of the map. "How does it change along this line?" takes many taps.

**The trial** (`#trials=1&slide=on`, off by default): rest a finger on the map for a third of a second, then slide it. The box known from the laptop stands above the finger and follows it; the map stands still. Letting go ends it and chooses nothing.

![The box above the finger, north of Göttingen](living-navigation/slide.jpg)

**Checked** on a simulated phone (Chromium, Pixel 7 size), with the page's files as of commit 4ab0d4b7:
- The box follows; one step took about 34 ms including the test's own overhead (measured on the published trial page).
- Tap, swipe and pinch do what they did before, with the trial on and off. A second finger ends the reading. After letting go the map stands where it stood and no tile is chosen.

**Limits**
- **Not tried on a real phone, nor in Safari,** where a long press has a life of its own.
- A gesture nobody sees must be told: one short line at the first tap, or in the trial's note. Not built.
- Whether a long press alone chose a tile before was not checked; with the trial on it only shows the time.
- The box may cover the card at the top of the screen.

**Second version** (the patch holds this one)
- **Zoomed in, the tile under the finger is outlined.** The first try outlined it at every zoom: on this computer without a graphics card one step then took about half a second instead of 33 ms (measured with a second browser running beside it), because every outline paints the whole map anew. So only from the zoom at which the tiles have lines. There one step takes 34 ms in the middle, but over 400 ms in the slowest of twenty; on a real phone unknown.
- **A tick at a new colour,** a separate choice (`slide=buzz`): the phone buzzes for 12 thousandths of a second when the finger comes into another of the five colours, so one feels the border as a whisker does. Here 14 ticks on a line of 300 pixels across the country, 2 within a town. The test only counts the calls; nobody has felt it. By the makers' tables Chrome on Android can do it, Safari and Firefox cannot ([W3C](https://w3c.github.io/vibration/reports/implementation.html), search excerpt). The browser wants one tap on the page first.

![Zoomed in: the outlined tile and its time](living-navigation/slide-near.jpg)

Patch for the page: `slide.patch` (three files in `web/`, 45 new lines). Check: `measure/slide_check.mjs`.

## 41. Is a colour border a real border?

**What animals do.** Female zebra finches sort the beaks of males from orange to red into two groups, and tell two shades apart better if they lie on both sides of the border ([Caves 2018](https://doi.org/10.1038/s41586-018-0377-7)). A close relative without such beaks does not ([Caves 2021](https://doi.org/10.1086/712379)). Damselfish learn it with patterns ([Parker 2020](https://doi.org/10.1002/cne.24947)); people do it with blue and green, baboons did not ([Fagot 2006](https://doi.org/10.3758/bf03193843)). All found through PubMed, abstracts. With maps it is known that readers take the edges between classes for real breaks in the data ([source](https://research.cs.queensu.ca/home/jstewart/papers/choro.pdf), search excerpt).

**Here.** From 30 to 31 minutes our map goes from dark green to pale blue. All pairs of neighbouring small tiles (about 300 m apart), 35 starts; "real jump" = at least 15 minutes and a fifth of the time.

| Distance from the place | Borders between two hues: under 5 min difference | real jump | Of the real jumps: no change of hue | no change at all |
|---|---|---|---|---|
| up to 30 km | 53% | 5% | 58% | 21% |
| 30 to 75 km | 48% | 3% | 75% | 21% |
| 75 to 200 km | 38% | 11% | 62% | 9% |

- **Half of the striking borders near the place are no obstacle,** just the point where 30 or 60 minutes are passed. That is true of every map with steps.
- **Real jumps are rare** (at most about 1 pair in 100) and mostly show as another shade of the same hue.
- **No proposal for the colours:** they are decided, and moving the borders to the jumps would give every place another scale. Whoever slides a finger across (idea 40) sees "58, 59, 61" and knows.

Program: `measure/words/edges.py`.

**Thought of and not tried**
- **Taxi drivers plan by neighbourhoods:** 26,000 streets, and what costs them time is changing from one part of the city to another, hardly the distance ([Griesbauer 2024](https://doi.org/10.1016/j.cognition.2024.106014), through PubMed, abstract). The page's search by regions does the same.
- **Looking near what was good:** people search close to good finds and where they know least ([Wu 2020](https://doi.org/10.1371/journal.pcbi.1008149), through PubMed, abstract). The map shows everything at once, so there is little to search; idea 22 tried the step to the side.
- **North on top:** people keep a new map in the head the way it was shown ([Muffato 2019](https://doi.org/10.1111/bjop.12432), through PubMed, abstract). The page cannot be turned, which is right.

## 42. In the sun

**What animals do.** Reindeer change their eyes with the season: more sensitive in the dark winter, at the price of sharpness ([Stokkan 2013](https://doi.org/10.1098/rspb.2013.2451), found through PubMed, abstract). A map on a phone is read in bed and at a sunny bus stop. The reading-maps session had written down as open whether the pale shades, which mean "short", vanish in the sun.

**Calculated** (`measure/words/sun.py`): reflected light lies over the screen like a veil. Colour difference CIEDE2000 between neighbouring steps of the scale; about 2 is just visible side by side, below about 5 it gets hard on a map.

| | tiles as today (68%) | tiles at 80% |
|---|---|---|
| indoors | 17 | 20 |
| in the shade (10,000 lux, screen 800 cd/m2) | 11 | 13 |
| full sun, very bright phone (50,000 lux, 1,500) | 7 | 8 |
| full sun, ordinary phone (600) | 4 | 5 |

- **The pale shades are not the weak point.** Against the land they keep a difference of 7 or more even in the worst case. The dark ones melt first: 12-18 h with 18-24 h, 4-5 h with 5-6 h.
- **Stronger tiles gain about one point.** No reason to reopen the decision for 68%.
- What helps in the sun is the number: tap, or slide (idea 40).

**Limits.** Calculated, not looked at. The glass is taken to throw back 4.5% of the light evenly; real glass mirrors the sky in patches. Limits for "hard to tell" are rules of thumb.

## 43. Does the page sleep?

**What animals do.** Birds and mammals in torpor get by with about a third of their resting energy, hibernators with 6% ([Ruf and Geiser 2015](https://doi.org/10.1111/brv.12137), found through PubMed, abstract).

**Measured** (`measure/idle.mjs`; the published trial page on a simulated phone, processor share over 10 seconds): no place 0.0%; with one place, 20 seconds after adding it, 4.4%; ten seconds later 0.1% and not one drawing call in 5 seconds. **Nothing to do.** Not looked at: memory at rest, many places, a real phone.

## 44. Fifteen shades, how many work?

**What animals do.** A nerve cell in the fly's eye has a limited range of signals and spends it where the brightnesses of its world are frequent, so that every signal is used about equally often ([Laughlin 1981](https://pubmed.ncbi.nlm.nih.gov/7303823/), found through PubMed, abstract).

**Here** (`measure/words/coding.py`; "in use" = as many equally frequent shades as would tell the same):

| View around the best spot | 1 place | 2 | 3 | 5 |
|---|---|---|---|---|
| 60 km | 5.9 | 2.5 | 2.5 | 2.2 |
| 150 km | 5.8 | 3.8 | 3.6 | 3.4 |
| 400 km | 6.3 | 4.6 | 4.2 | 3.8 |

For one place the scale is well spent. For groups drawn from all over the country almost nothing lies under one hour, so 5 of the 15 shades stand idle, and most tiles share two to four. That is the same finding as idea 38 by another road: the usual scale stays, the second view "Best areas in detail" is what groups need. No new proposal.

**Thought of and not tried:** the star-nosed mole decides by touch within about a quarter of a second whether something is food ([Catania 2005](https://doi.org/10.1038/nature03250), found through PubMed, abstract). The wait before sliding starts is 350 ms; shorter would catch swipes that begin slowly. Better tried on a real phone than calculated.

All abstracts below were found through PubMed; one paper was read in full.

## 45. A home for a round, not for single trips

**What animals do.** Bumblebees fly to several flowers in one round and find the best order after about 26 flights, having tried only some 20 of 120 orders ([Lihoreau 2012](https://doi.org/10.1371/journal.pbio.1001392), abstract). People do it too: work, nursery, shop, home. Our map adds up single trips there and back.

**Question.** Is the best home for three stops another one when all three are visited in one round?

**Calculated** (`measure/words/rounds.py`; Germany, Mon-Thu, daytime averages; 381 sets of three goals at most 45 km apart): the order of the homes is nearly the same (rank agreement 0.99). Whoever takes the best home by the usual average is on the way 2 minutes longer per round in the middle, 8 or more in one case of ten. The two best homes lie 7 km apart in the middle.

**So:** nothing to build. The usual map also serves a visitor who goes round.

**On the way: the order by eye.** For four to six German cities, the shortest round on the map, as the crow flies, is on average only 0.4 to 0.6% longer in time than the quickest; in one case of ten 11 to 20 minutes or more. So the button "Quickest round trip" (astro-physics, 23) saves hours against a careless order, but little against somebody who looks at the map. Its worth lies in the times of the legs. Seven cities were too few cases to say.

**Where it breaks down.** Average times, no waiting for a nursery that closes. Goals are the 80 larger stations and stops of my test set, not nurseries and shops. The search looked within 45 km east-west and north-south of the middle.

## 46. One base or moving on?

**What animals do.** Some monkeys have not one sleeping place but several, and sleep where the day ends. So they need not go back ([Teichroeb and Smeltzer 2018](https://doi.org/10.1371/journal.pone.0198076), full text; [Smith 2007](https://doi.org/10.1002/ajpa.20676), abstract, for tamarins).

**Here.** Somebody wants to see four towns on holiday. The page with the four towns shows where a good base is. Is a base a good idea at all?

**Calculated** (`measure/words/base.py`; 150 chance sets each, daytime averages, one town a day):

| Towns within about | towns | from the best base, there and back | staying in one of the towns | moving on, first to last |
|---|---|---|---|---|
| 60 km | 3 | 4.4 h | 4.4 h | 2.2 h |
| 120 km | 4 | 8.1 h | 8.3 h | 4.1 h |
| 250 km | 5 | 14.9 h | 15.6 h | 6.7 h |

(The first column is the distance from the town in the middle.)

- **Moving on halves the time on the way.** Packing is not counted, nor is the way to the first town and home from the last.
- **The best base is seldom much better than one of the towns themselves:** 10 to 40 minutes over the whole holiday, up to 20 for towns within 120 km. In a third to a half of the cases one of the towns is as good.

**For the page:** a possible example for "what is this good for": "Four towns, one holiday flat: enter the towns, and the map shows where to stay." For the owner to decide. The towns were drawn by chance; people choose sights nearer together or on one line.

## 47. First the other way

**What people and animals do.** People like the way that starts straight towards the goal, even when another is better ([Bailenson 2000](https://doi.org/10.3758/bf03213808), abstract), and more so with a full head ([Brunyé 2018](https://doi.org/10.1080/17470218.2017.1310268), abstract). A jumping spider of the genus Portia takes a detour to reach prey, even when it can no longer see it ([Cross and Jackson 2019](https://doi.org/10.1242/jeb.203463), abstract).

**Question.** How often does the quickest trip begin by going away from the goal? Such a time can look wrong to a visitor.

**Calculated** (`measure/words/away.c`, `away.py`; 20 goals, 20,000 homes, leaving 8:00 to 20:00 every 5 minutes). Share of departures whose first ride ends farther from the goal than home is, as the crow flies:

| Trip | more than 2 km | more than 5 km | more than 10 km |
|---|---|---|---|
| under 1 h | 2% | 0.2% | 0.1% |
| 1 to 2 h | 11% | 3% | 0.5% |
| 2 to 4 h | 20% | 9% | 4% |
| 4 to 8 h | 23% | 12% | 5% |

Examples: Arnstadt to Erlangen, 14 km farther at first; Bremen Borchsholt to Oldenburg, 12 km.

- **What it means for the map:** neighbours of a fast line can be slow, because they must first go back to the main station. For goals 40 to 80 km away such homes need 140 minutes in the middle, others 115. That is a difference between homes, not proof of a cause.
- **For the page:** nothing to build. If somebody asks "is this time wrong?" (astro-physics, 39), this is one of the honest answers.

**Where it breaks down.** Only the end of the first ride counts, not later loops. Among equally quick trips the program takes any one.

## 48. One trial trip

**What animals do.** Many birds, mammals and fish visit possible breeding places before they settle ([Ponchon 2026](https://doi.org/10.1002/ecy.70411), abstract). Young red kites in Switzerland looked mostly at country like that of their birth; when they settled, some chose the opposite ([Orgeret 2024](https://doi.org/10.1038/s41598-024-75815-1), abstract). People looking for a flat try the way to work once.

**Question.** Two homes, one trial trip to each: does it tell which is nearer in time on average?

**Calculated** (`measure/words/trialtrip.py`; 20 places, homes 20 to 120 minutes away, 8:00 to 20:00). Share of pairs where the trial points to the wrong home:

| Apart on the map | leaving at a chance minute | leaving for the connection | two such trips each |
|---|---|---|---|
| 5 to 10 min | 30% | 18% | 15% |
| 10 to 15 min | 19% | 8% | 6% |
| 15 to 20 min | 12% | 3% | 2% |
| 20 to 30 min | 6% | 1% | 0% |

- **A good sentence for "why this map":** it has made the trip at every minute of the day; a trial trip is one of them.
- It also says when a visitor need not worry: homes under 5 minutes apart are equal for everyday life.

**Where it breaks down.** Timetable only; a real trial trip also shows delays, crowding and the walk, which our map does not know. "Leaving for the connection" means the quickest one of the hour, which is kind to the trial. The map's own average counts as the truth here.

**Read without a find**
- Desert ants whose two compasses disagree walk in between, trusting both about equally ([Lebhardt and Ronacher 2014](https://doi.org/10.1007/s00359-013-0871-1), abstract). Close to the nest an ant starts by its inner compass and soon goes over to landmarks ([Yilmaz 2022](https://doi.org/10.3389/fnint.2022.914246), abstract). We have one source of times, so there is nothing to weigh.
- Bees judge distance by how much passes their eyes, so a narrow tunnel seems long to them ([Esch 2001](https://doi.org/10.1038/35079072), abstract). Several papers from this group have been under dispute since 2020 ([editorial 2025](https://doi.org/10.1007/s00359-025-01773-2), abstract), so I lean nothing on it. Minutes as they feel: idea 34.
- Taxi drivers in London plan by districts, and turns cost them time to think ([Griesbauer 2025](https://doi.org/10.1016/j.cognition.2024.106014), abstract): idea 3 in newer clothes. Walkers head for the direction of the goal and take another way back ([Bongiorno 2021](https://doi.org/10.1038/s43588-021-00130-y), abstract).
- Rats that know a place learn new things in it in one go ([Hasan 2019](https://doi.org/10.1096/fj.201900910R), abstract).

# Four questions a visitor might have

## 49. "I don't know the region at all. How do I get a feeling for it in two minutes?"

**What animals do.** A rat in a new place soon picks one or two home bases. It explores in trips from there, with only a limited number of stops before it goes back ([Golani 1993](https://doi.org/10.1016/s0166-4328(05)80263-3), found through PubMed, abstract). The new place is learnt from one point outwards.

**The idea.** The home base of a region is its main station. Is one map, from there, enough for a first feeling?

**Calculated** (`measure/words/region.py`; 16 German cities, 87 to 350 homes within 30 km each; 11 to 23 chance places within 30 km stand for "everywhere I might want to go"; Mon-Thu, 8:00 to 20:00). How well does one map put the homes in the order of their average time to all those places?

| One look at | rank agreement, middle of 16 cities | worst city |
|---|---|---|
| the map from the main station | 0.96 | 0.89 |
| the map from a chance place | 0.85 | 0.48 |
| only the distance to the main station | 0.91 | 0.70 |

- **Yes: one place, one map.** From its colours one could tell a home's average to the whole region to within 4 minutes (middle), 8 in nine of ten.
- **It says more than the distance** where valleys or borders shape the region: Freiburg 0.96 against 0.81, Erfurt 0.94 against 0.72, Saarbrücken 0.96 against 0.70. In Hanover or Leipzig distance alone does nearly as well.
- **For the page,** one sentence: **"New to a region? Enter its main station first. That one map shows which parts are well connected."** No new function.

**Would a visitor notice it, and miss it?** Notice: yes, if the sentence stands where the page is still empty. Miss: whoever knows no address there does not know what to type; that is where the sentence helps. My judgement, nobody was asked.

**Where it breaks down.** Osnabrück is weakest for the minutes (12 off in the middle). Regions with two centres (the Ruhr, Frankfurt with Mainz and Wiesbaden) were not tried. Places hardly served by day fell out, so remote corners look better than they are. A feeling for a region is more than its trains.

## 50. "We've been going back and forth between three places for a week"

**What animals do.** Scouts of a bee swarm that favour one nest site butt the dancers for another until they stop. A model shows that this ends the standstill between equally good sites ([Seeley 2012](https://doi.org/10.1126/science.1210361)). Ants and bees move once enough scouts have gathered at one site, not once all agree ([Visscher 2006](https://doi.org/10.1146/annurev.ento.51.110104.151025)).

**What people do.** They spend too much time on just those choices where little is at stake, because the options are nearly equal ([Oud 2016](https://doi.org/10.1098/rspb.2015.1439)). Others object that with small stakes this need not be unreasonable. (Abstracts; the objection only from a search excerpt.)

**Question.** What is really at stake between three such places on our map?

**Calculated** (`measure/words/three.py`; 400 chance groups per row; three places at least 5 km apart, all in the best colour):

| Group | best and second: average apart | under 5 min | drawing lots costs, on average | but for the person who feels it most |
|---|---|---|---|---|
| 2 in a region | 2 min | 90% | 2 min | 27 min |
| 3 in a region | 1 | 93% | 2 | 22 |
| 2 across the country | 4 | 54% | 6 | 93 |
| 3 across the country | 5 | 47% | 7 | 34 |
| 5 across the country | 5 | 49% | 6 | 43 |

- **The average is a tie, the people are not.** So the group argues about the wrong number. Nearly always somebody is more than 5 minutes better off at the second place (73 to 94%).
- **How to get out of the circle:** 1. If the averages lie within 5 minutes, stop comparing them. 2. Look at the lines per person instead: who gains, who loses, and whose turn is it? The card has them. 3. If nobody minds, take the one with the nicer café, or draw lots; that costs 2 to 7 minutes on average.
- **For the page,** one sentence in the explanation: **"Two places within 5 minutes of each other are equally good on average. Then look at who has the longer trip."** It names no place and makes no list. The "5 minutes" fits what the real delays gave (genetics-search, planned and real).

**Would a visitor notice it, and miss it?** As a sentence, only those who read explanations. As a line in the card when two places are compared ("on average equal; for Anna 25 min less, for Ben 20 more") a group would notice it at once. Several sessions have trials that compare two places; this line could go there. For the owner to decide.

**Where it breaks down.** All three places come from the best colour on purpose, so they are alike by design; a group may hold on to a worse one for good reasons. Time only. The person who feels it most is always the extreme one.

## 51. "The map says 48 minutes. Is that long or short for me?"

**What is known**
- Hardly anybody wants a way of zero minutes. In a survey of 1,300 employed people around San Francisco the wish was 16 minutes on average ([press release](https://www.ucdavis.edu/index%2ephp/news/commuting-may-have-its-merits), search excerpt); 52% had a longer way than they liked, 7% a shorter one ([Redmond and Mokhtarian 2001](https://link.springer.com/article/10.1023/A:1010366321778), abstract).
- People with a long way call a longer way ideal and bearable. Still, 97% of them had more than they wished for (Kunming, [He and Zhao 2016](https://doi.org/10.1016/j.iatssr.2016.08.001), abstract).
- Car drivers around Amsterdam thought public transport took 2.3 times as long as their car. About half of the gap was wrong perception, and it was smaller for those who use it ([van Exel and Rietveld 2010](https://doi.org/10.5198/jtlu.v2i3.15), abstract).
- In Germany 29% of employed people need 30 minutes or more to work ([bpb, 2024](https://www.bpb.de/themen/soziale-lage/demografischer-wandel/576748/pendelmobilitaet-in-deutschland-hintergruende-zahlen-und-folgen/), search excerpt; all means of travel).

**So there is no number that is long for everybody.** Two answers are honest:
- **Compare with a trip you know:** exists ("as long as to X", 6; trips you know on the time scale, medical imaging 5x).
- **Count how often.** 48 minutes there and back:

| How often | a year | in whole days |
|---|---|---|
| to work, 220 days | 352 h | 15 |
| two days a week, 100 days | 160 h | 7 |
| once a month | 19 h | 1 |
| four times a year | 6 h | a quarter |

**For the page:** nothing new. The table could serve as an example in an explanation of the weights ("how often?"). A line "that is 15 days a year" in the card would push: the same difference written on a larger scale counts for more (fair division, 15).

**Would a visitor notice it, and miss it?** The yearly figure: noticed, yes, and hardly forgotten; missed, no. I would leave it out.

## 52. "I'm moving. Which trips do I forget to think of?"

**What is known**
- People asked what matters to them in an important decision left out nearly half of what they later called important, and what was missing mattered almost as much ([Bond and others 2008](https://doi.org/10.1287/mnsc.1070.0754), abstract). **Names of categories helped,** and so did the warning that something is missing ([2010](https://doi.org/10.1287/deca.1100.0172), abstract by way of a search).
- With money it is the unusual that is forgotten: people predict from a typical week. Asking "why might it be different from usual?" made the predictions better (ten studies, 6,044 people, [Howard and others 2022](https://doi.org/10.1177/00222437211068025), abstract; also [Sussman and Alter 2012](https://doi.org/10.1086/665833), abstract).
- For trips I found no such study. The transfer is mine.

**Does forgetting cost anything on our map?** Less than one fears; the session on fair division has measured it (its sections 14 and 40). If the weights say how often, a rare trip hardly moves the best area, and from four places on most sets hold one that changes nothing. What a forgotten trip costs is the surprise: the parents are four hours away, and the map was never asked.

**For the page,** one line under the search field, for somebody with one place entered: **"Also think of: school or nursery, parents, friends, sports, doctor, airport."** Words, no buttons; nothing is entered for the visitor.

**Would a visitor notice it, and miss it?** Notice: yes, it stands where one is typing. Miss: hardly, but whoever thinks "oh, the parents" has got more out of the map. For meeting friends the line would be wrong and in the way; so perhaps only in the explanation or an example for moving. For the owner to decide.

**Where it breaks down.** Each added place dilutes the picture if the weights stay equal: with one friend entered the best home is mostly over an hour from work (fair division, 14). So the line belongs together with "how often", not without it.

# Four more questions

All numbers: Germany, Mon-Thu, average by day, `measure/words/four_more.py`. Nobody was asked; "would a visitor notice it" is my judgement.

## 53. "I only know that I want to move somewhere quieter. Where do I start?"

**What animals do.** Young animals that leave home often look for a place like the one they grew up in: squirrels ([Merrick and Koprowski 2016](https://doi.org/10.1098/rspb.2016.2106)), deer ([Hooven 2023](https://doi.org/10.1002/ece3.9794)). Young red kites first look at places like home, and then some settle in a quite different one ([Orgeret 2024](https://doi.org/10.1038/s41598-024-75815-1); all found through PubMed, abstracts). They start from what they know.

**What people do.** They search around fixed points of their life, most intensely close to them (Huff 1986, Los Angeles; search excerpt). Families who left Sweden's large cities are mostly content ([2024](https://doaj.org/article/6d950696249f4e8ba48ad5e61640c064), search excerpt). Nothing found on regret over the longer way.

**Calculated.** Quiet is taken as few residents within 1 km. 54 destinations in or near large towns; from which travel time do at least 3,000 people live with so few neighbours?

| Neighbours within 1 km | from the centre, middle of the towns | eight of ten towns |
|---|---|---|
| under 5,000 | 25 min | 21 to 31 |
| under 3,000 | 34 min | 28 to 42 |
| under 1,500, like a village | 51 min | 42 to 61 |

For comparison: half of all people in Germany have more than about 5,500 neighbours within 1 km, 18% fewer than 1,500. Of those 18%, 3% reach the nearest of the 54 destinations within an hour by public transport; of all people 41%.

**What it says.** Somewhat quieter costs little time. Really quiet costs about an hour each way, without a car.

**For the page,** one sentence: **"Looking for somewhere quieter? Enter the place you must still reach, set the longest trip you accept, and look along the edge."** The slider "Show tiles" does this already. The slider for few neighbours (trial `slide`) would show the quiet part directly.

**Would a visitor notice it, and miss it?** Notice: those with no destination in mind. Miss: yes, as the page asks for a place and they have only a wish.

**Where it breaks down.** Few neighbours is not quiet: a motorway, a railway or an airport is not in it. Whoever has a car has other times.

## 54. "One of us can't come for sure. Does the meeting place still fit?"

**Known already:** fair division, 26: from 8 people on one cancellation hardly matters, with 3 to 5 it often does. New is the question what to do about it beforehand.

**Calculated.** 400 chance groups per row, one person uncertain, the place by the best average. Minutes lost per person against the best place for those who are there:

| Group | Counted fully, does not come | Left out, comes after all | **Half a weight:** comes / does not |
|---|---|---|---|
| 3 across the country | 9 (over 15 min in 17%) | 35 (43%) | **1 / 4** |
| 4 | 11 (24%) | 10 (14%) | **2 / 2** |
| 5 | 4 (10%) | 11 (14%) | **1 / 2** |
| 6 | 4 (12%) | 8 (7%) | **1 / 1** |
| 8 | 2 (3%) | 2 (2%) | **0 / 0** |
| 3 in a region | 6 (11%) | 5 (6%) | **1 / 2** |
| 4 in a region | 4 (4%) | 2 (0%) | **1 / 0** |

- **Half a weight is a good answer to "maybe".** Whichever way it goes, almost nothing is lost. Over 15 minutes only in 0 to 5% of the groups.
- **It works on the page today:** the weight takes 0.5.

**For the page,** one sentence beside the weights: **"Not sure someone will come? Give them 0.5."**

**Would a visitor notice it, and miss it?** Notice: groups, and it explains at the same time what a weight is. Miss: hardly.

**Where it breaks down.** By the average only; "Longest trip" knows no weights, there the uncertain person counts fully or not at all. (Places without any connection were counted as 24 hours.)

## 55. "Our group meets every month. Always the same place, or should it move around?"

**What animals do.** Bats of one species always agree on one roost. In another, those who would lose by the common choice often split off and sleep elsewhere ([Fleischmann and Kerth 2014](https://ideas.repec.org/a/oup/beheco/v25y2014i5p1240-1247..html), search excerpt). A place that is always bad for the same ones costs members.

**Known already:** fair division, 2 (fair over all meetings together), 10 (visiting each other in turn), 32 (two regions). New here: take turns between two places that are **both** within 5 minutes of the best average (section 50).

**Calculated.** 400 groups per row, minutes per trip: average / the person with the longest trips over time.

| Group | Always the best average | Always "Short and fair" | Two such places in turn |
|---|---|---|---|
| 2 across the country | 113 / 192 | 120 / 135 | **114 / 142** |
| 2 in a region | 35 / 56 | 38 / 47 | **36 / 41** |
| 3 across the country | 129 / 237 | 141 / 198 | 130 / 232 |
| 3 in a region | 39 / 63 | 40 / 60 | 40 / 58 |
| 4 across the country | 137 / 258 | 142 / 223 | 138 / 239 |
| 6 across the country | 146 / 279 | 152 / 251 | 146 / 268 |

- **For two people, turns are the better answer:** the shortest average and nearly fair, or in a region even fairer than one fair place. In the middle case the two places are 106 km apart, in a region 26.
- **From three people on, turns within the tie bring little.** One fair place does more.

**For the page,** one sentence: **"You two meet often? Take turns between two places that are equally good on average: one is nearer to you, the other to me."** The trial `changes` shows which two belong together.

**Would a visitor notice it, and miss it?** Couples and pairs of friends, yes, but many do it anyway. No function.

**Where it breaks down.** Time only; a habit ("our café") is worth something too.

## 56. "I show the map to my parents. What do they not understand in the first minute?"

**What is known**
- **Reading a map ages well.** Older people learnt the layout of a place worse than young ones when walking through it, but equally well when they saw it from above ([Yamamoto and DeGirolamo 2012](https://doi.org/10.3389/fnagi.2012.00014), found through PubMed, abstract). So the map as such is not the problem.
- **Eyes and memory are:** small type, weak contrast, similar hues such as blue and violet or blue and green, and having to keep things in mind ([review by While and others 2024](https://arxiv.org/abs/2403.13173), only the passages on these points read).

**Looked at on the page** (phone size, two places, one tile tapped):

| Text | Size |
|---|---|
| the time ranges above the colours and the minutes below them | **10.5 pixels** |
| title of the legend, "Show tiles" | 11.5 |
| the card | 12.5 |
| names and buttons | 14 |

- **The key to all colours is written almost smallest of all.** Only the list of sources is smaller.
- **The colours hold.** With a rough model of an older, yellowed lens the closest pairs keep about the distance they have for young eyes (smallest 14.0 against 13.6 of 100). The closest pairs are pale violet and grey for old eyes, pale blue (30 to 40 minutes) and pale violet (6 to 8 hours) for young ones. On the map those two hardly ever lie side by side. My estimate, no measured eyes.
- **Larger type does not simply fit:** at 12.5 pixels "30 min" and "24 h" are cut off. The legend would have to be about 40 pixels wider; on a phone of 390 there is room.

![The legend now and with larger type: two labels are cut off](living-navigation/legend-larger.jpg)

**Proposal:** a wider legend on the phone with 12.5 pixels. A small repair for everybody, not a mode for older people.

**What they probably do not understand** (guess, for the owner to try with real parents): that a colour is a time and not a price or a crowd; "tile"; "on average by day". Ten language-model readers stumbled over words of this kind (`research/card-words.md`, branch `claude/research-reading-maps`). The best test costs a minute: give them the phone, say nothing, and ask "What does the green mean?"

**Would a visitor notice it, and miss it?** Nobody praises larger type; whoever cannot read it leaves.

# Four more questions, second round

All numbers: Germany, Mon-Thu, by day. Literature here only as search excerpts unless marked. Nobody was asked; "would a visitor notice it" is my judgement.

## 57. "I'm new in town and only know two places. Which third one should I get to know?"

**What is known**
- People driven along the same new route once a week for ten weeks learnt it in radically different ways, and many never joined separately learnt routes into one picture (Ishikawa and Montello 2006, told in [later work](https://pmc.ncbi.nlm.nih.gov/articles/PMC8354890)).
- Known places serve as anchors for the area around them (Couclelis and others 1987, from the same search).
- In a study from Copenhagen people went to a new place every 4 or 5 stops, and saw about 70% of all places only once ([2017](https://epjdatascience.springeropen.com/articles/10.1140/epjds/s13688-017-0129-1/figures/6)). Nothing found on people who had just moved.

**Correction (24 December).** The first version of this section said the main station adds little. That was wrong: a wrong factor in converting degrees to kilometres had moved every city about 6 km south, so a chance stop there was taken for the main station. All numbers here are new.

**Calculated.** Four cities, 70 stops in each as possible places, a home and a workplace 20 to 50 minutes apart. How many residents live within 30 minutes of a known place, and how many more with a third one (percentage points)?

| City | Two known | **the main station adds** | a chance place | the best of the others up to 45 min away |
|---|---|---|---|---|
| Berlin | 21% | **31** | 7 | 21 |
| Hamburg | 28% | **22** | 8 | 21 |
| Munich | 41% | **29** | 9 | 27 |
| Cologne | 31% | **21** | 7 | 21 |

By the time from the nearer of the two known places:

| | 0 to 15 min | 15 to 25 | 25 to 35 | 35 to 45 | over 45 |
|---|---|---|---|---|---|
| adds (four cities) | 2 to 5 | 4 to 8 | **6 to 11** | **9 to 10** | 5 to 7 |

- **The main station first:** it adds more than 98 to 100% of the other places (95 to 100% within 20 minutes). It fits section 49, "enter the main station".
- **After that, neither next door nor at the edge:** 25 to 45 minutes from the nearer of the two.

**For the page,** one sentence, better for a story than for the help: **"New in town? Get to know the area around the main station first. From nowhere else is so much of the city within half an hour."**

**Would a visitor notice it, and miss it?** Notice: a nice thought for a story about the map. Miss: no. People go where friends are.

**Where it breaks down.** "Opens" means within 30 minutes; whether anybody wants to go there is not in it. The best place of 70 is found by looking at all of them, so it is an upper limit; the second table is the fair one.

## 58. "With a pram, a wheelchair or a suitcase: which part of the time changes for me?"

**What is known**
- Luggage slows people little: 2 to 3% with a small bag, 10 to 14% with a large one, 3 to 8% with a trolley case (about 1,000 measurements in Shanghai's metro); another study saw no difference, a third, in a bus station, a much larger one. (All three from one search summary that does not say clearly which paper each number is from; [one of them](https://trid.trb.org/View/1130690).)
- Pushing a pram on the flat costs no more effort when walking, but clearly more uphill (found through PubMed: [Sandbakk 2020](https://doi.org/10.3389/fphys.2020.00574), abstract, 17 fit adults).
- For wheelchairs nothing useful found.

**Known already:** slow walking (section 30 and genetics, "Slow on foot"), longer changes (section 37). New is the split by changes, trips of 30 to 120 minutes, 20,000 homes to 80 stations:

| Changes on the trip | Share | 8 instead of 3 minutes per change | 12 instead of 3 |
|---|---|---|---|
| none | 4% | 0 | 0 |
| about 1 | 22% | +5 | +9 |
| about 1½ | 23% | +6 | +11 |
| about 2 | 23% | +9 | +16 |
| 2½ to 3 | 20% | +12 | +19 |

(Middle values; one trip in ten costs 10 to 18 minutes more in the middle column. The remaining 8% change now and then.)

- **The ride and the first wait stay the same.** Of a trip of 60 to 90 minutes only about 9 are on foot; 14% slower is 1 minute.
- **The changes are what counts:** about 5 minutes more for each one.

**For the page,** one sentence in the help: **"With a pram, a wheelchair or heavy luggage, count about 5 minutes more for each change. The ride stays the same."** The page does not say how many changes there are, but its times keep their order (section 37).

**Would a visitor notice it, and miss it?** Notice: those it concerns, at once; it says that somebody thought of them. Miss: yes, by them.

**Where it breaks down, and it must be said:** the page does not know steps, lifts or low floors. For a wheelchair a stop without a lift is no stop at all, and no number of minutes covers that. The sentence must not promise more: "Whether a stop has a lift is not in the map."

## 59. "The map is purple everywhere. What now?"

**What is known.** Animals that find nothing leave after a while and make a larger move instead of searching on the spot ([overview](https://pmc.ncbi.nlm.nih.gov/articles/PMC9796321/)). Shops whose search finds nothing lose people if the page offers no next step; tips alone do not help ([Baymard](https://baymard.com/blog/no-results-page)).

**How often?** Groups drawn from 80 stations all over Germany:

| Places | Tiles over 6 h (purple) | One colour on over 80% of the country |
|---|---|---|
| 1 | 53% | 0% of the maps |
| 2 | 58% | 2% |
| 4 | 67% | 14% |
| 6 | 72% | 24% |
| 8 | 77% | 42% |

- **It is normal and not a fault:** tiles far from a station are slow, and there are many of them. Only 38 to 62% of the residents live there.
- **The next step is on the page already:** "Show tiles" to the left. What stays longest is the area that is quickest for all.
- **But the far left shows nothing.** With 2 to 6 places the first position leaves about 1 square kilometre in the whole country, the second 8 to 16, the third 40 to 80. Zoomed out that cannot be seen. Whoever pulls the slider all the way finds an empty map: a dead end exactly where help was meant to be.

![Four places in the corners of Germany: all tiles, the first position of the slider, the fourth](living-navigation/purple.jpg)

**For the page**
- One sentence: **"Far for everybody? Pull 'Show tiles' to the left. What stays longest is quickest for you all."**
- When less than about 100 square kilometres are left in view, beside the time: **"hardly any tiles, a little more to the right"**. Not built. *Do not* cut off the first positions: whoever looks at a single city needs them.

**Would a visitor notice it, and miss it?** Yes: groups see this map first, and nothing tells them it is normal.

## 60. "I looked at it yesterday. What do I still remember, and what should the page remember for me?"

**What is known**
- What people still know of a list of results depends on what they clicked and where it stood (Teevan and others 2006, 119 people; [a later paper of the same author](https://people.csail.mit.edu/teevan/work/publications/papers/sigir07.pdf)). So: the towns they tapped, not the numbers.
- When something has changed since the last visit, an explanation is often enough to calm people (the same author, 2004).
- Data drawn as a map was remembered better than as a network diagram, still after four days ([Saket 2015](https://cns.iu.edu/docs/publications/2015-saket-recall.pdf)).

**What the page remembers today** (56b66084, simulated phone): places, weights, lists, direction, day, ticket, hours, and the slider. Not the view and the tapped spot; for the same tab the session on perception has a patch ("back at the same bar").

**One thing too many: the slider.** Four places, slider at the far left, page closed, opened the next day: the whole map is grey, no message. It looks broken. The direction and the day at least stand in the title.

**Repair** (`living-navigation/fresh-slider.patch`, 4 lines in `web/main.js`, for 56b66084): the slider comes back after a reload in the same tab, and stands at "all" on a new visit. Tried with two places: set to "within 5 h 30"; after a reload "within 5 h 30"; in a new tab "all". Other browsers were not tried and the page's other checks not run.

**It needs a decision:** `checks/site/switch_check.js` ("the time filter and Sunday stay") expects today's behaviour, so somebody wanted it. By reading the code, that line will fail with the repair and would have to change. The other way: keep the slider as it is and say beside it "set last time", so that the grey map is explained.

**What it should remember in addition,** a suggestion only: the last three spots tapped, as a quiet line in the panel, "Looked at last time: Erfurt, Fulda, Kassel". That is what people themselves remember. Only on the device, as with the places; the privacy page would need half a sentence. For a search that lasts weeks it would help; for a quick look it is clutter.

**Would a visitor notice it, and miss it?** The repair: only if it is missing. The last spots: those looking for a home, yes.

Programs: `measure/words/third_place.py` (with `felt.c`), `purple.py`, `slider_empty.py`.

# Four more questions, third round

Numbers: Germany, Mon-Thu, by day. Literature as search excerpts. Nobody was asked; "would a visitor notice it" is my judgement.

## 61. "I want to live between work and nature"

**The picture.** Many animals live at the edge of a wood: shelter on one side, food on the other. (General knowledge; two searches in PubMed found nothing fitting.)

**What the map lacks:** it does not know what is forest, lake or hill. Few neighbours (section 53) is no substitute, a field of maize has few neighbours too. In Germany the average way to a large, nearly untouched area is 22 km ([2022](https://idw-online.de/en/news806560)); a small green space is within 500 m for 93% of people in large cities ([DIW](https://www.diw.de/de/diw_01.c.783904.de/s_10241.html)).

**Can a visitor get there with what exists? Yes, with a stop.** Tried in the search of 56b66084: "Torfhaus", "Schliersee", "Feldberg", "Müggelsee" (with its lido) and "Bastei" all give stops. "Wanderparkplatz Torfhaus", "Nationalpark Eifel" and "Englischer Garten" gave nothing useful, but the address service could not be reached from the test machine; on the real page they may be found.

**But does it help?** Work in the city centre, plus a stop in the hills or by the water. Residents living within reach of both, from a sample (one home stands for about 4,100 residents):

| Work and nature | apart | 45 min to work, 60 to nature | 60 and 60 |
|---|---|---|---|
| Frankfurt and Hohemark (Taunus) | 49 min | 467,000 | 566,000 |
| Dresden and Bad Schandau | 105 | 41,000 | 57,000 |
| Berlin and Strausberg Nord | 80 | 49,000 | 82,000 |
| Hamburg and Lüneburg | 67 | 25,000 | 41,000 |
| Freiburg and Titisee | 55 | hardly any | 8,000 |
| Munich and Schliersee | 92 | none | 21,000 |
| Munich and Garmisch, Hanover and Goslar, Cologne and Heimbach, Stuttgart and Bad Urach, Dortmund and Winterberg, Leipzig and Bad Schandau | 102 to 209 | none | none |

- **Between work and the well-known hills there is mostly nothing.** Only where they begin at the edge of the city (Frankfurt) does the wish come true for many.
- With work counted five times and nature once, the best home is nearly always in the city, 1 to 2 hours from the hills. The map then says: live near work, go out at the weekend.
- **So enter the small nature:** the lake or wood you would really go to on a Tuesday evening, not the famous one.

**For the page,** one sentence: **"Work and nature? Enter the stop by the lake or wood you would go to after work as a second place."**

**Would a visitor notice it, and miss it?** Notice: as an example, yes. Miss: many will ask for "green" on the map; that would need a layer of its own (land use from OpenStreetMap). A question for the owner, not looked into.

**Limits.** The weekend timetable was not used, though most trips to the hills are then. Nature was chosen by me.

## 62. "I always take the same way. What would the map show me that I'd never have tried?"

**What is known.** In February 2014 a strike closed part of the London Underground for two days. Commuters had to try other ways, and about 5% stayed with the new one: they had not known it was better. More of them came from where the tube map distorts distances most ([Larcom, Rauch and Willems 2015](https://www.cam.ac.uk/research/news/london-tube-strike-produced-net-economic-benefit)). Pigeons keep to their own detour too (section 25).

**Honest answer: another way, no.** The map shows times, not ways. The closest thing is the trial "best stop" (section 25): in the country the nearest stop is 5 minutes or more slower than the best one for a fifth to a third of the homes.

**But another goal, yes.** From 20,000 homes to 80 large stations: where two or more of them are about an hour away, the nearest is 17 km off and the farthest 28 (middle values). For a quarter the farthest is at least twice as far as the nearest. Which one it is, distance does not tell.

**For the page,** one sentence: **"Set 'Show tiles' to the time of your usual trip. Everything still coloured is no further away."** It works today and answers "where have I never been, though it is as near as work?"

**Would a visitor notice it, and miss it?** Notice: yes, it is the quickest surprise the map has. Miss: hardly.

**Limits.** Only 80 stations, so real differences are larger rather than smaller. London had a dense network; how many would stay with a new way in Germany is not known.

## 63. "We move together, and each has a different idea"

**What animals do.** Baboons between two groups that pull in different directions take the middle while the angle is small. Above about 90 degrees they no longer compromise, they choose one side, usually that of the larger group. Rank hardly matters ([Strandburg-Peshkin and others 2015](https://pmc.ncbi.nlm.nih.gov/articles/PMC4801504); [press release](https://www.ox.ac.uk/node/44215)).

**Known already:** fair division, 62: a shared flat with "Short and fair", by kilometres. New: where does the middle end, and can one see it on the page?

**Calculated.** Pairs of 80 large stations. In how many pairs are there homes for at least 1,000 residents within the limit of **both**?

| The two places are apart | both within 30 min | both within 45 | both within 60 |
|---|---|---|---|
| 15 to 30 min | 100% | 100% | 100% |
| 30 to 45 | 81% | 100% | 100% |
| 45 to 60 | 11% | 97% | 100% |
| 60 to 75 | 0 | 66% | 96% |
| 75 to 90 | 0 | 16% | 76% |
| 90 to 105 | 0 | 0 | 51% |
| 105 to 120 | 0 | 0 | 10% |
| over 120 | 0 | 0 | 0 |

- **Rule of thumb: both limits added, less a quarter of an hour.** 45 and 45 make 75 minutes. If the two places are further apart, there is practically no middle.
- **Then compromise is the wrong question.** Like the baboons: choose a side, or change a limit or a goal.
- **One tap shows it:** enter one place, tap the other, read the time.

**For the page,** one sentence: **"Two workplaces? Enter one and tap the other. More than 75 minutes apart, and hardly any home is within 45 minutes of both."**

**Would a visitor notice it, and miss it?** Yes. It saves couples and flatmates weeks of looking for something that does not exist. The map shows the same as an empty picture; the sentence says why.

**Limits.** Large stations; for two workplaces away from the railway the middle ends sooner. Whether a flat there is free or affordable is not in it. With three people the pair furthest apart decides first, and it can only get harder.

## 64. "Which single number should I remember and tell somebody else?"

**What is known.** In a chain of people retelling a message, figures kept their meaning; words for probabilities drifted further with every step ([poster, 2021](https://dlab.sauder.ubc.ca/sjdm/presentations/2021-Poster-Salmen-Karolin-Retelling-Uncertainty-SerialRep~.pdf)). In another study the surprise of a story survived when its facts did not ([2018](https://www.frontiersin.org/articles/10.3389/fpsyg.2018.02210/full)). Nothing found on round against exact numbers. The bees' dance is section 28.

**Not the average.** The best of 80 stations for groups from anywhere in Germany, 3,000 groups each: how far is each person's own time from the average the map shows?

| People | middle | the one furthest off | more than 30 min off |
|---|---|---|---|
| 2 | 60 min | 60 | 76% of the people |
| 3 | 80 | 111 | 78% |
| 4 | 70 | 125 | 77% |
| 6 | 67 | 146 | 76% |

- **The average is good for choosing and bad for telling.** It is hardly anybody's time. Who hears "2 h 28 on average" takes it for their own.
- **Pass on the time of the person you are talking to,** with the name of the place, rounded: "Erfurt, about 2¾ hours for you." The rounding is my suggestion; a single trip differs by more than that from the average anyway (section 48).
- **To remember for yourself: the place, not the number** (section 60). The number is back after one tap.

**For the page,** one sentence: **"Telling the others? Give each their own time. The average is nobody's trip."** The card has the times already, and the copied text of section 28 puts each on its own.

**Would a visitor notice it, and miss it?** Notice: whoever organises a meeting. Miss: no, but somebody will be annoyed about the "2 h 28" that turned into 4.

**Limits.** Groups from all over the country; in one region the gaps are smaller. Whether listeners really take the average for their own time was not tested.

Program: `measure/words/four_c.py` (with `felt.c`).

# Two batches from the field

## 65. When the map in the head is wrong

**How do they notice, how do they repair it?**
- **Ships' crews measure one thing too many.** Two bearings give a position, but nobody would see a mistake. So they take a third. If one is wrong, the small triangle on the chart grows, and the error shows by itself (Hutchins, about a navy ship; [search excerpt](https://escholarship.org/content/qt1g5440tv/qt1g5440tv.pdf?t=sgq33s)).
- **Birds need experience for it.** Reed warblers were made to believe, by a turned magnetic field, that they were in Scotland. Adults changed course by 151 degrees, which would have been right. Young ones on their first migration lost all direction: they had no map yet to compare with (found through PubMed: [Chernetsov and others 2017](https://doi.org/10.1016/j.cub.2017.07.024), abstract).
- **Taxi drivers** find it hard to change a map they know well: see 66.

**The common point:** an error is noticed only by somebody with a second source. For our visitors that is a trip they know by heart. It is the first thing many will try.

**Calculated: what happens then?** 80 stations, 20,000 homes, Mon-Thu, 8:00 to 20:00. The map's average against the usual trip, as one knows it from the timetable (the middle one of the day, without the wait before leaving):

| The map says | more than the usual trip: middle (eight of ten) | more than the quickest of the day |
|---|---|---|
| 15 to 30 min | 3 (1 to 7) | 5 |
| 30 to 45 | 6 (2 to 12) | 9 |
| 45 to 60 | 8 (4 to 15) | 13 |
| 60 to 90 | 12 (6 to 20) | 18 |
| 90 to 120 | 15 (9 to 25) | 23 |

**So the map fails the very test by which people decide whether to trust it,** although it is right.

**Transfer,** one sentence, near the first result or in the help: **"Try a trip you know. The map says a little more, because it counts the wait for the next departure: about 10 minutes on a trip of an hour."**

- The trial "Waiting for the departure" (games and film) shows both times on the card. This is one more reason for it.
- Whoever is new in a region cannot notice errors at all, like the young warblers. For them the card must name known gaps, and it does ("Town buses are missing in some towns").

**Would a visitor notice it?** Yes, at the first tap on their own way to work. **Would they miss it?** Yes: without it they think the map is wrong and leave.

**Limits.** Nobody was watched doing it; that people test with a known trip is my assumption. The table counts trips to large stations.

Program: `measure/words/known_trip.py`.

## 66. How two maps become one

**What is known** (all found through PubMed, abstracts)
- **Rats** in two equal rooms joined by a corridor: at first the grid cells drew the same map twice, one for each room. With long experience one map across both came about ([Carpenter and others 2015](https://doi.org/10.1016/j.cub.2015.02.037)).
- **London taxi drivers** learnt an unknown town better than other people. But a new district that had to be fitted into their London they learnt clearly worse than that town ([Woollett and Maguire 2010](https://doi.org/10.1016/j.jenvp.2010.03.003)).
- **Germans** overestimate distances between a city in the east and one in the west, 15 years after reunification, more so if they dislike it ([Carbon and Leder 2005](https://doi.org/10.3758/bf03196767)).

**So:** maps join slowly, through going back and forth, and a border stays in the head for long.

**Is the border only in the head?** Six towns near a border, on the trial page (56b66084), average by day, straight-line distances rounded:

| From | across the border | same side, about as far |
|---|---|---|
| Aachen | Maastricht 29 km: 1 h 19; Verviers 26 km: 1 h 09 | Düren 28 km: 51 min |
| Saarbrücken | Forbach 9 km: 37 min | Völklingen 10 km: 29 min |
| Saarbrücken | Metz 61 km: 1 h 38 | Kaiserslautern 61 km: 1 h 11 |
| Trier | Luxembourg 41 km: 1 h 30 | Wittlich 32 km: 50 min |
| Freiburg | Colmar 38 km: 1 h 50 | Offenburg 54 km: 1 h 00 |
| Flensburg | Kolding 80 km: 2 h 20 | Kiel 68 km: 2 h 08 |
| Kehl | Strasbourg 6 km: 35 min | Offenburg 15 km: 50 min |

- **Mostly it is in the timetable too.** Where the distance is about equal (the first three rows), the way across takes 8 to 28 minutes longer. From Freiburg the nearer town across the Rhine takes 50 minutes more.
- **Flensburg and Kehl show hardly any border.**
- Section 35 found about 9 minutes for the former border inside Germany.

**Transfer,** for a story and not for the page: **"Is the border only in your head? Tap a town on the other side, then one as far away on yours."** With the trial `changes` the card says the difference by itself. It works because the map does what a brain needs years for: both countries in one picture with one scale.

**Would a visitor notice it?** Those who live near a border, yes; for journalists it is a ready story. **Would they miss it?** No.

**City and region: nothing to build.** What joins the two is the corridor, here the main station, and section 49 says to enter it. The trial "Your places when zoomed out: a dot" keeps one known point in view while zooming; that fits what is known, without proof that it helps.

**Limits.** Seven comparisons, chosen by me, no sample. A missing cross-border bus in our data would look like a border.

## 67. When animals stop searching, and what makes them content

Section 32 has the basic rule (leave when the place gives less than the surroundings). New here: searching with little time.

**What is known** (found through PubMed, abstracts)
- **Ants that look for a new nest** decide either fast or well. One thing gives both: colonies that could explore the nest sites for a week *before* they had to move were faster, chose better and stayed together better ([Stroeymeyt and others 2010](https://doi.org/10.1371/journal.pone.0013059)).
- **People who see one offer after another** and cannot go back lower their demands step by step, about evenly, as the end comes nearer ([Baumann and others 2020](https://doi.org/10.1073/pnas.2002312117)). Whoever looks for a flat does the same.

**First transfer: look around before you must.** "Moving next year? Look at the map together now. When a flat comes up, you will know at once whether it lies well." It needs no function: two places and a link to share exist. It fits the start page or a message to people who move.
- **Notice:** as a sentence, yes. **Miss:** no; it is a reason to come, not a part of the page.

**Second transfer: which demand to lower first?** The session on fair division has shown that ten more minutes can double the homes, and triple them for two workplaces within 10 km (its section 65). Not yet looked at: workplaces far apart, the case of couples who search longest.

Trial: Germany, Mon-Thu, average by day with the wait; 94 pairs of stations 15 to 60 km apart; residents stand for homes. Middle values:

| Both may travel at most | Residents within reach | with ten minutes more for both |
|---|---|---|
| 45 min | 58,000 | **5.2 times** |
| 50 min | 158,000 | 3.3 times |
| 60 min | 495,000 | 2.3 times |
| 75 min | 1,539,000 | 1.7 times |
| one workplace only, 45 min | 774,000 | 1.5 times |

- In 14 of the 94 pairs there is next to nothing within 45 minutes (under 1,000 residents), and something within 55 in all 14.
- **If only one of the two gives way by ten minutes,** that gives 3.0 times the homes if it is the right one, 1.7 times if the other. Five minutes from each give 2.6 times.

![Frankfurt and Wiesbaden: both within 45 minutes, a few spots; both within 55 minutes, nine times the residents](living-navigation/ten-more.jpg)

**A sentence:** "Two workplaces in two cities? Ten more minutes for each of you can mean five times as many homes to choose from." With the picture it explains at once what the map is for.
- **Notice:** the picture, yes. **Miss:** on the page no, because whoever moves the slider sees it. In a story or in the help it is worth its place.

**Limits.** Residents are not free flats. Only stations with a time to more than half of the inhabited tiles count (39 of 80); the pairs lie mostly in the Rhine and Ruhr area. Pairs with under 1,000 residents within the lower limit are left out of the "times", which makes them rather too small.

Programs: `measure/words/hours.py`, `ten_more.py`.

## 68. How large is an hour?

**Do animals navigate by time?** Mostly not, and that is the first answer (found through PubMed, abstracts):
- **Desert ants count steps.** With longer legs (stilts) or shorter ones (stumps) they misjudged how far they had walked ([Wittlinger and others 2006](https://doi.org/10.1126/science.1126912)).
- **Bees code the distance as a duration** in the dance, but each bee has a scale of her own. Dancer and follower can be up to 50% apart ([Schürch and others 2016](https://doi.org/10.1242/jeb.134874)).
- **In rats running on the spot** most grid cells signalled a mixture of distance and time ([Kraus and others 2015](https://doi.org/10.1016/j.neuron.2015.09.031)).
- **Where time is what counts, animals keep a deadline, not a distance.** Springtails on a salt marsh go underground at least an hour before the tide returns ([Foster and Moreton 1981](https://doi.org/10.1007/BF00348049)). For us that is the last trip home (section 27).
- **People** seem to feel travel time in proportion: a model of car trips in 24 Italian cities works with a scale like that ([Gallotti and others 2015](https://arxiv.org/abs/1510.00074), search excerpt). Ten minutes more matter at 20, hardly at 200.

**What this says about the colour scale.** Its borders are 15, 30, 40, 50, 60, 90 minutes, then 2, 3, 4, 5, 6, 8, 12 and 18 hours. Each is 1.2 to 2 times the one before. So the steps already grow with the time, as it is felt. **Nothing to change.**

**How large is an hour on the map?** 39 stations, all inhabited tiles that are about so many minutes away; straight-line distance, middle value:

| Minutes | 30 | 60 | 120 | 180 | 240 | 300 | 360 |
|---|---|---|---|---|---|---|---|
| km | 6 | 19 | 62 | 122 | 182 | 246 | 303 |

**The first hour takes you about 20 km, the second about 40 more, every later one about 60.** The wait, the walk and the bus sit in the first hour, the fast train in the later ones. On the map the area out to one hour is therefore about a tenth of the area out to two.

**Transfer,** one sentence for explaining: **"The first hour takes you about 20 kilometres, later ones about 60 each. That is why the map is no set of circles with equal gaps."**
- **Notice:** as a story, yes. **Miss:** on the page, no.

**Tried and dropped: "kilometres as minutes, plus an hour".** It fits the table above, but not single trips: at 100 to 200 km only 41% come within 30 minutes of it. The session on medical imaging has the better rule, which asks for the size of the town at each end (its section 5zd).

**No second transfer.** The bees' private scales support section 65: a minute on the map means something only beside a trip one knows.

Program: `measure/words/hours.py`.

## 69. Look ahead at the fork, for free

**What animals do.** A rat at a fork looks back and forth, and its place cells run ahead along each of the few ways in front of it ([Redish 2016](https://doi.org/10.1038/nrn.2015.30)). People in a virtual maze pause and turn in the same way when a choice is hard ([Huynh 2021](https://doi.org/10.3389/fnbeh.2021.586159)). When people prepare food, the eyes usually reach the next object before the hand does anything with it ([Land and Hayhoe 2001](https://doi.org/10.1016/s0042-6989(01)00102-x)). (PubMed, abstracts only.)

**What was there.** The session on music, magic and waiting has the other direction ready beforehand (its section 6), but not on phones, because of data, battery and memory. Section 4 here starts with the tapped tile. Open was: what does a guess cost on a phone, and when is the moment to guess?

**1. What does the next press load?** Trial page, one place (Kassel), whole Germany, no limit on the line, one run each:

| Press | loaded | complete, phone size | laptop size |
|---|---|---|---|
| first place | about 25 MB | 6 to 7 s | 6 s |
| other direction | **0** | 7 s | 5 s |
| Friday, Saturday, Sunday | **0** | 6 s | 4 to 5 s |
| "D-Ticket only" | 1.3 MB | 6 s | 5 s |
| back again | 0 | under 1 s | under 1 s |

Every timetable file holds both directions and all four kinds of day. So guessing direction or day costs **no mobile data at all**, only battery and memory. "D-Ticket only" is the one press that should not be guessed on a mobile line.

**2. When to guess?** Not at the last moment: from the pointer on a button to the click there is only a fraction of a second (search excerpts, no proper study found). On a phone the switches lie in the folded panel. **Opening the panel is the glance at the fork.** Trial: opening it starts the search for the other direction; on a computer, the pointer on a direction or a day starts that one. In this first form with up to three places, only when the map is complete, one at a time; whatever is really asked for goes first.

One place, seconds from the press to the complete map (all runs):

| | as now | guessed 0.5 s before | 1 s | 2.5 s | 5 s |
|---|---|---|---|---|---|
| direction, phone size | 6.0 / 5.6 | 4.9 / 4.5 | 4.7 / 4.2 | 6.2 / 2.2 | 2.1 / 1.6 |
| day, phone size | 5.9 / 4.8 | 3.5 / 3.8 | 4.0 / 3.3 | 3.8 / 1.5 | 1.8 / 1.4 |
| direction, laptop | 4.5 / 5.2 | 4.3 / 3.6 | 3.3 / 2.7 | 1.9 / 2.8 | 1.9 / 1.8 |
| day, laptop | 4.2 / 4.7 | 3.2 / 2.8 | 2.8 / 3.3 | 1.3 / 1.5 | 1.7 / 1.6 |

- **The gain is about as long as the guess is ahead,** at most 3 to 4 s. The rest is the step from stations to tiles. One phone run gained nothing (6.2 s).
- **On a real phone only the row "direction" counts:** opening the panel guesses the other direction, never a day. The day row shows what a phone could do if it guessed on.
- **Wrong guess** (the panel is opened, 1.5 s later Saturday is pressed): phone size 4.7 / 5.4 instead of 5.3 / 5.5 s; laptop 4.3 / 5.0 instead of 5.1 / 5.0 s. No slower.
- **Three places,** 2.5 s before: direction, phone size 18.1 / 16.7 instead of 21.4 / 20.2 s; day 14.4 / 15.2 instead of 19.1 / 17.6 s; direction, laptop 11.2 / 12.4 instead of 13.2 / 15.8 s; day 9.6 / 11.3 instead of 12.9 / 14.7 s. Only the first of the three is ready by then.
- **Same values** at 4,599 and 4,679 points. With three places 3 to 6 points still changed in the seconds after "complete"; that happens on the page as it is too, and in the end both agree.

**Would a visitor notice it, and miss it?** Notice: probably, a few seconds less at a press many will try. Nobody would name the cause.

**Where it breaks down.** Nobody knows how often a visitor who opens the panel presses "direction"; many open it to add a place. Then a phone has calculated some seconds for nothing. On a computer the pointer comes late, and there the other session's way (guess as soon as the map stands) is better. Phone size in Chromium, no real phone. Between opening and pressing I assume about 2.5 s.

**What it costs** (phone size, whole Germany in view, page of 24 December a9e27331; computing is the sum over all processor cores; memory is that of the page's own process; two to four runs each). "All" is the first form above, "in view" searches only the regions in view and leaves the others for after the press:

| One place | as now | guess: all | guess: in view |
|---|---|---|---|
| computing when the panel is opened | 0.2 to 0.8 s | 12 to 16 s | **6 to 7 s** |
| computing for the press after it | 28 to 30 s | 16 to 17 s | 18 to 19 s |
| most memory while guessing | 660 to 750 MB | 1,090 to 1,150 MB | **950 to 990 MB** |
| most memory after the press | 1,050 to 1,090 MB | 1,210 to 1,430 MB | 1,090 to 1,140 MB |
| press to complete map, guessed 6 s before | 5.1 to 6.6 s | 1.4 to 2.4 s | **1.3 s** |

- **For scale:** the first map itself peaks at 990 to 1,110 MB, so the guess "in view" stays below what the phone has just managed.
- **A right guess costs no extra computing** (about 25 instead of 28 to 30 s in all). A wrong or unused one wastes 6 to 7 s, about a quarter of one press.
- **Three places:** with "all", 12 s of computing in the first 6 s and about 40 instead of 6 to 9 s when all three are guessed; peak 1,120 to 1,210 instead of 670 to 860 MB; and the press still took 15 to 17 instead of 21 to 23 s. **Not worth it: one place only.**
- **Unused guess:** given up after 20 s. Afterwards the memory at rest is 580 to 620 MB instead of 480 to 490 (one run each way); pressing then takes as long as now.
- **Never against a search the visitor asked for:** the panel opened during the first search starts no guess at all, with one and with three places. "Sunday" pressed during a guess ended the guess at once.
- **Not measured:** battery, a real phone, Safari's own memory limits.

**To build:** `patches/look-ahead.patch`, now in the form "in view", one place only, given up after 20 s (about 25 lines, made for a9e27331; tried as the same change on that state's packed trial page). It is the phone's rule for the existing trial "ahead". Program: `measure/next-press/`.

## 70. The right scouts first: in which order a list is calculated

**What animals do.** Sticklebacks in larger groups ignore one fish that sets off, but follow two ([Ward 2008](https://doi.org/10.1073/pnas.0710344105)). Rock ants carry the whole nest over once enough scouts have met in the new one, and too low a number brings errors and a slower move ([Franks 2009](https://doi.org/10.1098/rstb.2008.0224)). Such rules let a group trade speed against certainty ([Sumpter and Pratt 2009](https://doi.org/10.1098/rstb.2008.0204)). (PubMed, abstracts only.) They work because the first few are a fair sample of all.

**Here.** A list is calculated place by place, and the map shows the average of those that are finished. The first few are the scouts. Now the place nearest the middle comes first, then the others as they stand in the list, which can be three in the north, one after the other. Section 3 had tried the outermost first and found nothing better; **that conclusion was too early.**

**Another order:** always take next the place with which the finished ones, together, lie most like the whole list, weights included. (In statistics: the smallest energy distance. Known there; new only for this purpose.) It costs nothing: no data, no noticeable time.

**Calculated** (`measure/words/quorum.py`; Germany, Mon-Thu, 42 places that reach at least half of the inhabited tiles; about 110 chance lists per row; tiles without a connection to all places left out, so remote corners are missing):

| 8 places, finished | right hour on the map: now | new order | best tile of the picture is worse by, in 9 of 10 lists at most: now | new order |
|---|---|---|---|---|
| 2 | 40% | 50% | 63 min | 47 min |
| 3 | 52% | **64%** | 26 | 11 |
| 4 | 59% | **73%** | 34 | 16 |
| 6 | 76% | 82% | 9 | 3 |
| **with weights 1 to 5:** 3 | 47% | **69%** | 43 | 21 |
| 4 | 57% | **75%** | 36 | 16 |

**When is the first answer good enough?** With the new order after about half of the list: the best area hardly moves any more. Not before; after one place in eight the map still points to a tile 8 to 17 minutes worse than the best in the middle case, however one sorts.

**In the page** (ten chance lists of large towns, whole Germany in view, one run each; lists of 8 at laptop size, of 5 at phone size; half of them with weights):

| | now | new order |
|---|---|---|
| right hour when half the time is over | 34% (19 to 68) | **56% (26 to 75)** |
| 70% of the map right after | 33 s | **26 s** |
| best tile of the picture within 10 min of the true one, for good, after | 29 s | **19 s** |
| finished after | 39 s | 39 s |

Nine of ten lists were better at half time, one worse (26 instead of 34%). The best tile settled later in two of the ten. My measuring slows the page, so only the comparison counts, not the seconds. The final values are the same in all ten.

**Second, smaller: which part of the map first?** The page starts in the middle of the view. For one place the session on waiting starts with the region around it. For several: the part where distance alone lets one expect the shortest average. With places all over Germany the best tile then lies in the 1st or 2nd of 185 parts of 50 km (middle case; 9 of 10 lists within 13), against the 17th to 20th from the middle of the places (`parts.py`). **In the page** that helps only two places: Rostock and Berlin, best area after 6.3 to 7.2 instead of 8.7 to 9.6 s (laptop), 10.4 to 11.5 instead of 13.4 to 14.2 s (phone size), four runs each; the end between 0.9 s sooner and 1.0 s later. With four places nothing is gained, because the last place decides and it comes last anyway. If the page ever calculates several places together, this order becomes worth more.

**Would a visitor notice it, and miss it?** The order of the list: yes, whoever opens a link with eight places sees a map that changes less and points to the right area ten seconds sooner.

**Where it breaks down.** Only for lists that arrive as a whole (a link, a kept list, another day or direction), not for places added one by one. Long lists (above 12, on phones 6) are calculated in another way. The order does not yet consider which places are finished already. Only Germany, only chance lists; a group that lives in one town gains nothing. The half-finished picture stays half-finished: the heading must go on saying how many places count.

**To build:** `patches/list-order.patch` (one function in `web/main.js`) and `patches/best-part-first.patch` (six lines in `web/regionmap.js`, contains the "own area first" of the other session for one place). Both apply to bf719b06 and were tried on 56b66084.

## 71. Forget the edges first

**What brains do.** A theory of replay says: memories are called up in the order of their use, that is how likely they are needed and how much they then help ([Mattar and Daw 2018](https://doi.org/10.1038/s41593-018-0232-z)). A review argues that forgetting is no fault: letting go of what is outdated, and of single details, helps to decide well ([Richards and Frankland 2017](https://doi.org/10.1016/j.neuron.2017.04.037)). (PubMed, abstracts only.)

**Question.** What does the page forget, and does somebody need it right afterwards?

**Found.** Finished searches are put into the browser's store so that going back is quick. On a phone it may hold 200 MB. That was plenty for one country. With 22 countries one place in one direction on one day takes 22 to 27 MB, so the store is full after **8 or 9 searches**. In memory a phone keeps six. With three places that is two to three views; there are eight (two directions, four kinds of day).

**Trial** (`measure/next-press/back.js`; page a9e27331, phone size, three places, whole Germany, no limit on the line; two runs as now, one with 400 MB):

| Going back to a view calculated before | store 200 MB, as now | store 400 MB |
|---|---|---|
| straight back | 0.4 s | 0.4 s |
| after one other view | 4.7 and 4.8 s | 3.7 s |
| "to", Saturday, four presses later | **10.9 and 11.4 s** | 4.1 s |
| "to", Mon-Thu, five presses later | **17.9 and 18.2 s** | 5.6 s |
| for comparison: a view never seen before | 15 to 18 s | 16 to 18 s |

So after a few presses the page has forgotten everything but the last views and calculates them from the start.

**How often?** Simulated: ten presses, half on the direction, half on a day, chosen at random. Of the returns to a view seen before, this many are still in the store, with 23 MB for each search:

| Places | store as now | twice the room, or searches half as large |
|---|---|---|
| 1 | 100% | 100% |
| 2 | 85% | 100% |
| 3 | 60% | 94% |
| 4 | 60% | 86% |
| 5 | none | 72% |

The six in memory come on top; for three places those are two views, which the store holds too. Nobody knows how visitors really press.

**What to forget?** Of the 23 to 27 MB only **11 to 13 MB** belong to regions the view of all Germany needs, and 6 to 7.5 MB for the Frankfurt region at zoom 9 (`share.js`). The rest is Spain, Norway and so on. **So the rule from the brain would be: when room is short, old searches first lose the regions far from the view, and only then go as a whole.**

**How to build it.**
1. Simplest: 400 instead of 200 MB (`keptMegabytes`, one number). It takes room on the visitor's phone; the page already never takes more than half of what the browser still allows. A decision for the owner.
2. Better: shed the outer regions. The session on regions already has searches kept in part, and the page then searches only what the view lacks. This rule would use the same form. For several places that session still searches everything for all but the last, so the finding stays true there.

**Would a visitor notice it, and miss it?** Yes: whoever compares "to" and "from" or weekday and Saturday with a few friends waits 18 s again for a map that was there a minute ago.

**Where it breaks down.** Values are the same either way; only waiting is at stake. Chromium only; Safari gives and clears storage by its own rules. A shed region has to be calculated again when somebody zooms out. Computers have 600 MB and 40 searches in memory; there it does not show.

## 72. Marks on visited flowers, and searching near a find: nothing new

**From the field.** Bumblebees leave scent on flowers and pass by those just visited ([Goulson 1998](https://doi.org/10.1006/anbe.1997.0570)). A slime mould has no brain and finds its way out of a trap because it avoids where it has been ([Reid 2012](https://doi.org/10.1073/pnas.1215037109)). Human eyes return less readily to places already searched, most of all when the search is hard ([Li 2023](https://doi.org/10.3758/s13414-022-02605-0)). After a find, animals from worms to people search closely around it ([Dorfman 2022](https://doi.org/10.1111/brv.12883)). (PubMed, abstracts only.)

- **Marks on tiles tapped before:** the session on games and film has exactly that, with a trial (its idea 41, "The trail"). The slime mould and the eyes are one more reason for it, nothing more.
- **After a tap people zoom in there. Is the page ready?** Four places at zoom 10.3 (`zoom.js`): complete 0.2 to 0.3 s after landing, laptop and phone size; at 8 Mbit/s 1.8 to 2.1 s. Fetching the fine tiles at the tap would save those two seconds, and cost 1.2 to 2.7 MB of mobile data every time somebody taps and does not zoom. **Not worth it.**

## 73. Has the page outgrown its other limits?

**From the field.** An animal that grows cannot keep the lung of a small one. The lungs measured in mice and people have some reserve, in the leaf-eared mouse more than twice the need when grown, close to none while growing ([Canals 2010](https://pubmed.ncbi.nlm.nih.gov/21157634/), [Weibel 1994](https://pubmed.ncbi.nlm.nih.gov/8134807/); PubMed, abstracts only). Section 71 found a limit that the page had outgrown when it went from one country to 22. So: what reserve do the others have?

**Trial** (`measure/next-press/tour.js`, with counters written into a copy of the page; page bf030026, phone size, no limit on the line, one run each). Germany, Spain, Norway, Berlin, Munich, Paris, Madrid, and some of them again.

| Limit on phones | Used | Allowed | What happens beyond it |
|---|---|---|---|
| largest tiles in memory | **40 MB** | 50 MB | the farthest go first and are calculated again |
| finer tiles in memory | 31 MB after four cities | 50 MB | the oldest go first |
| regions of the timetables | 50 | 255 | the page stops with a message |
| different rows of change times | 39 | 255 | not checked by the page |
| kept searches | full after 8 or 9 | 200 MB | section 71 |

- **Nothing was thrown away on the whole tour**, with one and with three places. With much more room three places were no quicker (first visits 0.4 to 3.7 s instead of 0.4 to 3.8). The limits are right today.
- **Next to be reached: the largest tiles.** They grow with every country; the number of places does not matter. About a quarter more tiles than now and the limit is reached. Played through with one place by lowering it to 32 MB: 116 pieces were thrown away right after the first map, and wide views took longer: Germany 2.4 instead of 0.8 s, Spain 0.8 instead of 0.3, Norway 1.0 instead of 0.4. Every view still became complete, only later.

**What to do:** nothing now. When the next countries come, run `tour.js` with the counters again, and raise `coarseMegabytes` by what the new tiles need, if a phone's memory allows it.

**Limits.** One run each, Chromium, no real phone. The rows of change times are counted for the sets loaded in this test (Germany's and Paris and Lyon).

## 74. Better than what I have: the page can do it already

**From the field.** Bumblebees remember of two flowers which was the better one, and forget within an hour how good each was. People and starlings remember both ([Solvi 2022](https://doi.org/10.7554/eLife.78525); PubMed, abstract only).

**On the map.** Whoever thinks of moving does not ask "how many minutes?" but "is it less than from my home now?". The colours answer the first question. How well do they answer the second?

**Trial** (`measure/words/refhome.py`). Trips of Germany, Mon-Thu, 39 goals, one to four of them drawn by lot; a present home drawn by lot among the residents; all inhabited places within 30 km. "Better" is at least 5 minutes shorter on average.

| Goals | People living better, within 30 km | Of these, in the same colour as the present home |
|---|---|---|
| 1 | 48% | 54% |
| 2 | 44% | 69% |
| 3 | 40% | 70% |
| 4 | 50% | 61% |

(Middle of 212 to 329 draws. Most of these homes are far from the goals, 4 to 5 hours, where one colour covers an hour or more. For homes under 90 minutes from one goal it is 21%.)

**So the colours alone hide about half of the better homes.** But the page has the answer: "Where is it quicker than here?" on every card. Nothing to build. The figures are a reason to keep that button easy to find.

**Looked at in the same batch and left:**
- Taxi drivers plan by neighbourhoods and hesitate at their borders ([Griesbauer 2025](https://doi.org/10.1016/j.cognition.2024.106014)): the search already works by regions.
- Brain cells that answer to edges and sudden steps ([Wang and Bicanski 2026](https://doi.org/10.1016/j.cub.2026.10.063)): lines where neighbours differ are in the notes of the genetics session ("hidden borders").
- A group finds its way better than one animal ([Berdahl 2018](https://doi.org/10.1098/rstb.2017.0009)): a large tile could show more than the time of one spot in it. The closest form, starting where the residents are, was dropped by the owner.

- Judging from a few samples, as animals do with a patch of food: a first map from a few hours of the day. The session on astronomy has measured it (its idea 2: 4 hours instead of 16, search 38% shorter, 92% right for one place).

**Is the field worked out?** For this page, yes, as far as I can see. The neighbouring field, signs, is in `signs.md`. Of the last four sections two came from measuring the page, and the other two led to things that exist.

# Check of the conversion factor (24 December)

The fault in section 57 came from comparing two sources with different factors: positions stored with 111.32 km per degree, my own towns with 111.2. All programs in `living-navigation/measure` were searched for it.

- **Only `third_place.py` and `four_c.py` compared positions from both.** Both are repaired, and everything printed from them comes from the repaired runs.
- All others use one source and one factor for each comparison, often 111.2, or 70 km per degree of longitude for the whole country. Distances are then off by about 0.1% north to south, and by up to 9% east to west in the far north and south. That moves no place and only blurs the edges of distance classes such as "within 60 km".
- Checked by reading the code, not by running everything again.
