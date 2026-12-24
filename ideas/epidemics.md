# Ideas from the spread of epidemics and rumours

Working note, begun 24 December 2026. `SPEC.md` ranks above it. Nothing here is on the page. Programs: `epidemics/`.

## In short

| | Idea | Kind | Result | State |
|---|---|---|---|---|
| 1 | **Effective distance:** measured along the main routes, a chaotic spread becomes a circle | answer to a question | our minutes *are* such a distance already; as a quick estimate it is clearly worse than the table of stations | dropped |
| 2 | **Who is reached last?** In a group mostly the same person, at all good places | finding, better decisions | three people from all of Germany: the same person has the longest trip at every place within 15 min of the best in 74% of the groups; another one last costs everybody 28 min | a sentence on the tile's card could say it; suggestion |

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

## Looked at and dropped

- **Sentinel places** (few places that tell about all others; [Leskovec and others 2007](https://doi.org/10.1145/1281192.1281239), abstract): the same question as "which 8 places stand for a long list?" (`astro-physics.md`, 5d and 5e, tried there). One thought remains open: [Colman and others 2019](https://doi.org/10.1371/journal.pcbi.1007517) (abstract) advise spreading the sentinels over the regions where a network falls into parts, and choosing the hubs where a few places dominate.

## Map of the reading

| Branch | Read | Open |
|---|---|---|
| Effective distance | Brockmann and Helbing 2013 (abstract), Jamieson-Lane and Blasius 2020 (main parts), [Klamser and others 2023](https://arxiv.org/abs/2304.12087) (main parts: each country seems to have its own pull, whatever the origin) | [Gautreau and others 2007](https://arxiv.org/abs/0801.1846), [Iannelli and others 2017](https://arxiv.org/abs/1608.06201) (many paths instead of one) |
| Sentinels | Leskovec 2007, Colman 2019, [Christakis and Fowler 2010](https://doi.org/10.1371/journal.pone.0012948) (abstracts: friends of randomly chosen people fall ill 14 days earlier) | finding the origin of a wave from a few sensors ([Paluch and others 2020](https://doi.org/10.1016/j.future.2020.06.023)) |
| History | abstracts: plague and trade routes in Europe ([Yue and others 2017](https://doi.org/10.1038/s41598-017-13481-2)); influenza of 1889 along the Swiss railways ([Le Goff 2011](https://doi.org/10.4402/genus-368)): the railway explains it only if the companies are told apart | places reached last in 1918; German, Chinese and French sources |
| Rumours, ring vaccination, forecasts from the first cases | nothing yet | all |

## Running it

1. `own_share.py <folder>` and `last_reached.py <folder>`: the folder holds the homes, workplaces and times of `workplaces.c` (`fair-division.md`, "Running it", point 56); under a minute each.
