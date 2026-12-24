# Ideas from the spread of epidemics and rumours

Working note, begun 24 December 2026. `SPEC.md` ranks above it. Nothing here is on the page. Programs: `epidemics/`.

## In short

| | Idea | Kind | Result | State |
|---|---|---|---|---|
| 1 | **Effective distance:** measured along the main routes, a chaotic spread becomes a circle | answer to a question | our minutes *are* such a distance already; as a quick estimate it is clearly worse than the table of stations | dropped |
| 2 | **Who is reached last?** In a group mostly the same person, at all good places | finding, better decisions | three people from all of Germany: the same person has the longest trip at every place within 15 min of the best in 74% of the groups; another one last costs everybody 28 min | a sentence on the tile's card could say it; suggestion |
| 3 | **Forecast from the first few cases:** which calculated tiles tell most about the rest? | method, finding | ten well-chosen tiles give all others to 8 min; the best-linked places are the worst choice | for the sessions on estimates; not a speed-up by itself |
| 4 | **Finding the origin:** how many travel times give away where somebody lives? | rule for anything shared | one time: about 200,000 residents fit; three times to the minute: about 450 | rule: share one spot, or round |
| 5 | **The influenza of 1889 took the train** | story, tested | the French dates agree only weakly with today's travel times | dropped |
| 6 | **How France shrank:** hours from Paris in 1782, 1814, 1834, 1900 and today | picture, story | Nice: 221 hours in 1782, 17 h 28 in 1900, 5 h 46 today; Calais gained least since 1900 (3 h 15, now 2 h 24) | picture for the launch or a post, owner decides |

**How the field thinks.** An outbreak looks chaotic on a map because people do not travel evenly in all directions. Measured by how closely places are linked, it becomes a simple wave: the closely linked are reached first, the edge last, almost wherever it begins. So the field asks less "how far?" than "how well linked is this place in general?".

## 1. Effective distance: does it give a cheap estimate or a better order?

**Principle.** Two places are close if a large share of the travellers leaving one goes to the other: distance = 1 minus the logarithm of that share, added up along the shortest chain ([Brockmann and Helbing 2013](https://doi.org/10.1126/science.1245200), abstract). On this scale epidemics spread at an even speed.

**A warning from the field itself.** [Jamieson-Lane and Blasius 2020](https://arxiv.org/abs/2004.05557) (main parts read) could not repeat the very good fit of 2013: about half of the differences in arrival explained for the influenza of 2009, about a fifth for SARS. Their example also shows that a single shortest chain misses places reached by many weak ones.

**What it means here.** Effective distance replaces kilometres by a shortest chain through the network. The page's search already does exactly that, in minutes and with real departures. So nothing is gained for the search itself. What could carry over is the consequence: if each place has a general "how well linked", then time = share of the start + share of the tile + something for the distance.

**Test** (`own_share.py`, `last_reached.py`; 1,200 places and up to 12,000 homes drawn by residents, Germany, Mon-Thu average).
- A home's own share, learnt from two separate halves of the places: correlation 0.999, 1.5 minutes apart in the middle. This confirms what the note on weather found (section 5 there: 0.99, five places are enough).
- Over 100 km, distance alone explains 57% of the differences in minutes, with the two shares 94%.
- **As an estimate it is still too rough:** over 60 km the middle error is 23 minutes, one in ten is off by 56 or more.

| Quick estimate | Stored per tile | Middle error, far trips |
|---|---|---|
| **two shares and the distance** (here) | one number | 23 min |
| main stations as outlets of a river basin (`earth-weather.md`, 26) | station and minutes | 2 min with 800 stations, before the table |
| one stop of the shared table and extra minutes (`astro-physics.md`, 44) | stop and minutes | 94% right colours |

The rows were measured on different samples; the distance between 23 and 2 minutes is large enough all the same.

**Why it loses.** The two others say *through which station* a tile is reached. The share says only how well it is linked in general and forgets the direction: a home on the line to München is near for München and not for Hamburg.

**A better order?** Not tried. The order "most doubtful first" brought 0.2 to 0.4 points (`astro-physics.md`, 46), and a rougher estimate cannot do better. **Dropped.**

**Where the comparison breaks.** An illness needs many travellers, a visitor needs one connection. A rare direct train counts little for an epidemic and everything for the visitor.

## 2. Who is reached last?

**Principle.** The edge of a network is reached late from wherever a wave begins. In a group that means: one person may have the longest trip at every sensible place, and no further looking changes it.

**Test** (`last_reached.py`). 3,000 groups per row, homes drawn by residents, 1,200 possible meeting places, trips home, Mon-Thu average.

| Group | Same person last at every place within 15 min of the best average | Within 30 min | Another person last costs everybody on average (middle) | The longest trip then changes by |
|---|---|---|---|---|
| 3 people, homes within 100 km of the first | 60% | 29% | 20 min | 0 min |
| 6 people, the same | 56% | 29% | 18 min | +1 min |
| 2 people, all of Germany | 23% | 3% | 9 min | +2 min |
| **3 people, all of Germany** | **74%** | 48% | **28 min** | -30 min |
| 6 people, the same | 60% | 32% | 19 min | -18 min |

- **From three people on, the longest trip mostly belongs to one person**, whichever good place is chosen.
- **Within a region the swap is no gain:** the nearest place where somebody else is last costs everybody about 20 minutes, and the longest trip is as long as before, only for another person.
- **Across the country it is one:** with three people the longest trip gets 30 minutes shorter for 28 minutes more on average. What such a trade costs in general is in `fair-division.md`, section 56.
- In a region it is mostly the person whose home is badly linked in general (71% with three people), not somebody the place treats badly. Across Germany this holds for only 46%: there the direction counts.

**What it means here.** A group that looks for a fairer place may be looking for something that does not exist. The page has all the times in memory to say so. Smallest form, on the card, from three places on, only when true: "Hamburg has the longest trip at all good places." Then the talk can move on to what does help: a later start, a lift from the station, taking turns.

**Difference to what exists.** "Who has the longest trip?" (`fair-division.md`, 5) asks the same per tile, as a map with one colour per person, which must be read. New here is how rarely the answer changes among the good places, what a change costs, and that one sentence can replace the map.

**Where it breaks down.** It can sound like blame: "you live too far out". The words have to speak of the place, not the person. "All good places" needs a limit (15 minutes here, my choice).

**Limits.** 1,200 meeting places are few inside a region, so the price of a swap is somewhat too high there, and groups within 30 km are left out of the table for that reason. The place looked at is the *cheapest* one where another person is last, not the fairest one.

**Would a visitor notice it, and miss it?** Notice yes, one line. Miss it probably not. It is worth a trial with readers only together with the difference per person on the card.

## 3. Forecast from the first few cases: which tiles tell most about the rest?

**Principle.** From the first places reached one forecasts the others, because the same places are always early or late together. Which places to watch is a question of its own.

**Test** (`first_cases.py`). Germany, Mon-Thu average, 6,000 tiles drawn by residents. Learnt from 800 starts, judged on 400 others, only tiles over 60 km from the start. For a new start the exact times at a few tiles are known, all others are estimated from them.

| Tiles known | Chosen one after the other: middle error (worst tenth from) | Drawn by residents | The best-linked ones |
|---|---|---|---|
| 1 | 66 min (172) | 73 (183) | 69 (170) |
| 3 | 23 min (68) | 37 (121) | 70 (170) |
| 5 | 13 min (44) | 21 (79) | 63 (160) |
| **10** | **8 min (26)** | 11 (45) | **63 (157)** |
| 20 | 6 min (18) | 6 (23) | 26 (83) |
| 100 | 3 min (10) | 3 (10) | 12 (49) |

- **Choosing well pays off up to about ten tiles.** From 20 on, drawing by residents is nearly as good.
- **The best-linked places are the worst choice.** Most of them lie close together around Frankfurt and all say the same. The ten chosen ones are spread over the country, one per region: near Mannheim, Minden, Halle, Ingolstadt, Hamburg, Köln, Würzburg, the Black Forest, Dresden, Oldenburg.
- The field is divided here. For the cholera in South Africa well-linked observers found the origin better than random ones ([Li and others 2020](https://arxiv.org/abs/2011.00138), main parts). [Colman and others 2019](https://doi.org/10.1371/journal.pcbi.1007517) advise spreading them out where a network falls into regions. Our map behaves like the second case.

**What it means here.** `earth-weather.md`, 1d, already describes the country with 16 to 32 patterns, without any search. New is only the choice: *spread out, one after the other, never by importance*. This should hold for every place where few points stand for many: control tiles, landmarks, prepared stations. Whoever took the busiest stations can check that quickly.

**Not a speed-up by itself.** One search gives a place's times to all tiles at once; ten tiles cost nearly as much as all.

**Limits.** Average over the day only. Near the start, under 60 km, not judged. Minutes, not right colours.

## 4. Finding the origin: how many travel times give away where somebody lives?

**Principle.** From the arrival times at a few observers one works back to where an outbreak began. The same works with a person: whoever knows how long somebody travels to a few known places can look for the home that fits. Dating services that showed only distances were tricked in this way ([Polakis and others 2015](https://doi.org/10.1145/2810103.2813605), abstract).

**Test** (`find_the_origin.py`). 300 homes drawn by residents among all inhabited tiles of Germany, the times to 23 large cities (Overall average); the known cities are drawn at random. Counted are the residents of all tiles whose times fit.

| Known times | to the minute | in steps of 5 min | in steps of 15 min |
|---|---|---|---|
| 1 | 203,000 | 959,000 | 2,906,000 |
| 2 | 1,400 | 30,000 | 242,000 |
| **3** | **450** | 5,500 | **61,000** |
| 8 | 350 | 1,800 | 14,000 |

Middle of the 300 homes. With three times to the minute, half of the residents who fit live in the home's own tile.

**What it means here.** `SPEC.md`: a visitor's places stay on their device. A picture of one card is harmless in this respect. A list "our five best towns, with everybody's minutes" is not: it holds the homes to within a village, even without names of streets. Rule for everything that is meant to be passed on: **one spot with minutes, or several spots rounded to 15 minutes, or only the average.** Friends know each other's homes anyway; the rule is for groups, forums and public pages.

**Limits.** One has to know which view the times come from (day, hours, direction). The whole country counts as possible; whoever knows the region needs fewer times.

## 5. The influenza of 1889 took the train (a story that does not hold)

**The hope.** A picture for the launch: the influenza reached the cities in the order of today's travel times, not of kilometres. [Turquan 1893](https://www.numdam.org/item/JSFS_1893__34__80_0/) (French, the passage and its table) gives the day on which deaths began to rise in 38 cities after Paris and writes that the epidemic "gained the main centres by the railway lines".

**Test** (`influenza_1889.py`, page's engine, time to the middle of Paris).

| Order of the dates compared with | Agreement of the ranks | 95% range |
|---|---|---|
| kilometres to Paris | +0.22 | -0.10 to +0.49 |
| today's minutes to Paris | +0.31 | +0.01 to +0.57 |
| size of the city today | 0.27 (larger = earlier) | -0.06 to +0.56 |

Avignon follows Paris after one day, Versailles after six, Lille after nineteen. The minutes are ahead of the kilometres, but by far less than the uncertainty. **Dropped:** the railway sentence rests on a table that hardly shows it. Today's timetable is also a poor stand-in for that of 1889, and the beginning of a rise in deaths is hard to date. [Le Goff 2011](https://doi.org/10.4402/genus-368) (abstract) had communes instead of cities in Switzerland and found the railway only after telling the companies apart.

## 6. How France shrank (picture)

![France in hours from Paris](epidemics/from_paris.png)

**Principle.** News travelled as fast as people did until the telegraph. A French ministry drew this in 1888: every town in its true direction from Paris, but as far out as the trip took in hours. The faster the trips, the smaller the country. The picture repeats the drawing and adds today.

**Sources.** *Album de statistique graphique de 1888*, plate 8 (Ministère des Travaux Publics, Paris; [scan](https://archive.org/details/dr_acceleration-des-voyages-en-france-depuis-200-ans-baisse-de-prix-des-voyag-12519016)), and the same for 1900 ([scan](https://archive.org/details/dr_acceleration-des-voyages-en-france-depuis-1814-acceleration-of-travels-in-12526035)). Read in the original, the printed tables, not measured from the map. They name as sources the royal almanacs and railway timetables. The scans carry a licence that forbids commercial use; only the figures are used here, the drawing is our own.

**Today** (`shortest.c`, `from_paris.py`; for the shortest trips `old-time-maps/stations.c`): the page's joined timetable of France for Thursday, 7 January 2027 (SNCF, regions, cities and operators, via [transport.data.gouv.fr](https://transport.data.gouv.fr/), ODbL 1.0; walks © OpenStreetMap contributors, ODbL). The shortest trip of that day from station to station, from the best of six main stations in Paris, changes included, without the wait before the start, like the old figures. (Until 24 December the walks at both ends were in it, 5 to 18 minutes too many.) The average with waiting goes to the town's middle and keeps the walks.

| Town | 1650 | 1782 | 1834 | 1854 | 1887 | 1900 | today, shortest | today, average with waiting |
|---|---|---|---|---|---|---|---|---|
| Lille | 105 h | 42 h | 22 h | 4:50 | 3:50 | 3:07 | 1:03 | 2:12 |
| Strasbourg | 218 h | 108 h | 47 h | 10:40 | 8:49 | 7:19 | 1:45 | 2:59 |
| Nice | 438 h | 221 h | 98 h | 65:30 | 18:24 | 17:28 | 5:46 | 9:59 |
| Marseille | 359 h | 184 h | 80 h | 38:20 | 13:58 | 11:44 | 3:04 | 4:29 |
| Brest | 270 h | 175 h | 61 h | 36:00 | 13:31 | 10:40 | 3:29 | 5:14 |
| **Le Havre** | 97 h | 52 h | 17 h | 5:15 | 4:10 | 3:00 | **1:59** | **3:27** |

- **The coach became about two and a half times as fast from 1782 to 1834**, before any railway: 1.6 times by 1814 and 1.5 times again by 1834, for the middle town.
- **Since 1900 the trips have become 2.7 times as fast** (middle of 15 towns), but very unevenly: Strasbourg 4.2 times, Le Havre 1.5 and Calais 1.4 times.
- **To Le Havre, somebody who starts at any moment today needs longer on average (3:27) than the train of 1900 took (3:00).** This compares two different things, a trip with waiting and walks and one without; it shows how much waiting weighs, not that the train was better then.

**What it means here.** A story that says in one picture what the page is about: distance is time. It leads to the page's own peculiarity, that waiting counts. No function.

**A second country.** Great Britain would work as well: a study of 2026 has the timetables of London's coaches for 136 towns in 1836 ([Hotham 2026](https://doi.org/10.5281/zenodo.24105504), abstract: twelve hours from London reached 5% of the country in 1750, 19% in the 1830s and 97% today). The terms of the old timetables have to be read before use. Nothing comparable was found for Germany with one search; books on the mail coach exist but not online.

**Limits.** The old figures are the ministry's choice of trains and coaches, probably fast ones. Genève is on the old map and left out here, because Swiss timetables are not cleared; Forbach is missing in 1900. Today's shortest trip is looked for every 5 minutes, so it can be up to 5 minutes too long, and building works could not be ruled out: single searches found none for this day on the 15 lines, and most pages of the railway refuse automated reading. Corsica is not on the map. The outline joins 15 towns only.

## Looked at and dropped

- **Sentinel places** (few places that tell about all others; [Leskovec and others 2007](https://doi.org/10.1145/1281192.1281239), abstract): the same question as "which 8 places stand for a long list?" (`astro-physics.md`, 5d and 5e, tried there). One thought remains open: [Colman and others 2019](https://doi.org/10.1371/journal.pcbi.1007517) (abstract) advise spreading the sentinels over the regions where a network falls into parts, and choosing the hubs where a few places dominate.

- **Neighbours in step.** Epidemics run in step where many people commute, and big towns lead the small ones around them ([Viboud and others 2006](https://doi.org/10.1126/science.1125237), abstract; [Grenfell and others 2001](https://doi.org/10.1038/414716a), title only). On the map: where do neighbours stop behaving alike? Found four times already (`hidden-borders.md`; `living-navigation.md`, 41; `earth-weather.md`, 7; `games-film.md`, 25). Not repeated.
- **Many paths instead of one.** Counting all paths forecasts the arrival better than the shortest alone ([Iannelli and others 2017](https://doi.org/10.1103/physreve.95.012313), abstract). For a visitor this is the second way when the first fails: `living-navigation.md`, 13, and `genetics-search.md` ("Two harmless failures"). Not repeated.
- **Many starts at once** is the nearest of many places (`fair-division.md`, `nearest_of_many.png`). Not repeated.
- **Ring vaccination** (work around the known case first) is "sharpen where a colour could still change" (`games-film.md`, 3) and "calculate only what changed" (session on regions). Not repeated.

## Map of the reading

| Branch | Read | Open |
|---|---|---|
| Effective distance | Brockmann and Helbing 2013 (abstract), Jamieson-Lane and Blasius 2020 (main parts), [Klamser and others 2023](https://arxiv.org/abs/2304.12087) (main parts: each country seems to have its own pull, whatever the origin) | [Gautreau and others 2007](https://arxiv.org/abs/0801.1846), [Iannelli and others 2017](https://arxiv.org/abs/1608.06201) (many paths instead of one) |
| Sentinels | Leskovec 2007, Colman 2019, [Christakis and Fowler 2010](https://doi.org/10.1371/journal.pone.0012948) (abstracts: friends of randomly chosen people fall ill 14 days earlier) | [a review of finding the origin 2026](https://arxiv.org/abs/2611.34652) |
| History | Turquan 1893 (French, one passage); abstracts: [Valleron and others 2010](https://doi.org/10.1073/pnas.1000886107) (1889, round the earth in four months), [Le Goff 2011](https://doi.org/10.4402/genus-368), plague and trade routes in Europe ([Yue and others 2017](https://doi.org/10.1038/s41598-017-13481-2)), Pacific islands spared in 1918 by closing their harbours ([McLeod and others 2008](https://doi.org/10.3201/eid1403.07-0927)), the country less hard hit than towns in New Zealand ([McSweeny and others 2007](https://openalex.org/W2434011558)) | cholera and the railway in the Cher 1849 (French); German sources: nothing found with one search |
| China | abstracts: fast trains and planes from Wuhan ([Zhu and Guo 2021](https://doi.org/10.1016/j.tmaid.2021.102097)); one Chinese search gave English papers only | sources in Chinese |
| Rumours and news | abstracts: about 20% never hear a rumour ([Sudbury 1985](https://doi.org/10.1017/s0021900200037906)); post and news became three times as fast from 1820 to 1860, before the telegraph ([Kaukiainen 2001](https://doi.org/10.1017/s1361491601000016)) | the rumours of the Great Fear of 1789 in France ([Zapperi and others 2025](https://doi.org/10.1038/s41586-025-09392-2), title only) |
| Ring vaccination | abstract: fewer doses per case avoided than vaccinating everybody ([Halloran and others 2002](https://doi.org/10.1126/science.1074674)) | what it means here: after a change of timetable, calculate only around the change; already with the session on regions |

## Running it

1. `own_share.py <folder>` and `last_reached.py <folder>`: the folder holds the homes, workplaces and times of `workplaces.c` (`fair-division.md`, "Running it", point 56); under a minute each.
2. `first_cases.py <folder>`: the same folder. `find_the_origin.py <numbers>`: the folder with the times to 23 cities (`fair-division.md`, "Running it"). A minute each.
3. `influenza_1889.py`: three steps, in its first lines; needs the engine inputs with France and the GeoNames file of France.
4. `shortest.c`: `cc -O3 -march=native shortest.c -lm -o shortest`, with `inputs.h` beside it (see `fair-division.md`, "Running it", point 7). Then the three steps in the first lines of `from_paris.py`, then `from_paris_picture.py` (with `FR.o` of `old-time-maps/stations.c`).
