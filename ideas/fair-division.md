# Ideas from fair division, voting and negotiation

Working note, 23 December 2026. `SPEC.md` ranks above it. Nothing here is on the page. Programs: `fair-division/`.

## In short

| | Idea | Kind | Trial | State |
|---|---|---|---|---|
| 1 | **"Is there a place that is quicker for everybody?"** Colour each tile by that, without any rule for what is fair | method, bold | leaves about 1% of the residents' homes as sensible meeting places | works; proposed as a trial |
| 2 | **Next time:** the map remembers where the group met last and evens it out | method | with 3 or 4 places, the longest trip falls by another 20 min for 2 to 5 min more on average | works; proposed for later |
| 3 | **What "Fairness %" and "Short and fair" really say** | advice to the running trial | three weak points of the per cent, none of "Short and fair" | sent to the session that builds it |
| 4 | **Hours together** on a day out instead of minutes on the way | inspiration | leads to the same places as "Longest trip" | no new map; perhaps a line in the card |
| 5 | **Who has the longest trip?** One colour per person | inspiration | picture only | open |
| 6 | **Weights as "how often a week"** (where to live) | inspiration | the one example tried gave the same tile | open |

**How the field thinks.** First take away what nobody wants. What is left is a matter of opinion, and there people should see who gains and who loses. Fairness is judged over a series of meetings rather than one.

![Four cities, four maps](fair-division/four-cities.jpg)

*Hamburg, Berlin, Köln, München; own calculation, inhabited tiles only.*

## 1. Is there a place that is quicker for everybody?

**Principle.** Negotiators often settle on something although another solution would be better for all sides. Mediators therefore ask, after the agreement: "Is there anything that would suit you both better?" Economists call the places that pass this test efficient.

**Sources**
- [Gettinger and others 2016](https://doi.org/10.1007/s11573-016-0809-5), summary only: negotiators often accept agreements that leave gains for both sides unused, and a second round seldom repairs it.
- [An online negotiation study](https://core.ac.uk/download/33897387.pdf), search excerpt only: 318 participants (60.2%) ended with such an agreement.
- [Sharifzadeh and Shahabi 2006](https://infolab.usc.edu/csci599/Fall2009/papers/The%20Spatial%20Skyline%20Queries.pdf), search excerpt only: the same question for points on a map, by straight-line distance.

**Here.** For each tile: is there another one that is quicker for *every* person, and by how many minutes at least? No rule for fairness is needed, so nobody can object to it. Every rule tried below picks its best place from what is left.

**Trial.** 80 random groups per row out of 18 German stations, Mon–Thu, 6 to 20 h, 785,379 inhabited tiles. Medians.

| Places | Residents living where nobody could be spared more than 10 min | ... more than 30 min | A familiar station of a city where none of them lives: could everybody be at least 10 min quicker elsewhere? |
|---|---|---|---|
| 2 | 0.2% | 4% | in 89% of cases |
| 3 | 0.6% | 9% | 76% |
| 4 | 1.0% | 12% | 69% |
| 6 | 1.7% | 19% | 52% |

Five stations around Frankfurt give the same picture (0.3 to 0.5%, and 2 to 3%).

For the four cities, 58 of the 785,379 tiles are beaten by none. Allowing 10 minutes, the places lie along the railway: Berlin, Magdeburg, Uelzen, Hannover, the Ruhr, Fulda, Würzburg, Nürnberg, Frankfurt. This is no single best tile but a map of what is worth discussing.

**On the page, two forms:**
- a map of its own: "Quicker for everybody elsewhere? no / by up to 30 min / by up to 1 h / by more";
- smaller: in the card of a tile, "Everybody could be at least 25 min quicker elsewhere", and in "Compare with here" a frame around the tiles that are quicker for everybody.

**Against it.** It knows travel time only: a friend's garden may be worth the 25 minutes. Every member's own station always counts as sensible, because that person cannot do better, so it does not replace a fairness figure. With many places nearly everything passes. It needs each place's own times, which the page holds for up to 12 places (6 on phones). The test program needs about a quarter of a second per group for everything in this note together (two threads, native); in the browser it was not tried. The words were not tried on readers.

## 2. Next time

**Principle.** A group that meets every month need not be fair each time, only over the year. Rules for repeated votes keep a memory: who lost last time counts more this time.

**Sources**
- [Lackner 2020](https://doi.org/10.1609/aaai.v34i02.5584), abstract only: voting rules with a memory can give guarantees over time that single votes cannot.
- [Conitzer, Freeman and Shah 2017](https://arxiv.org/abs/1611.04034), search excerpt only: fairness across several joint decisions instead of in each.
- [Barile and others 2023](https://link.springer.com/content/pdf/10.1007/s11257-023-09363-0.pdf), read by the session on reading maps: in one of two studies, taking turns was seen as fairer than sparing the worst-off.

**Trial.** The same groups meet six times. Average trip / trip of whoever travels most in total, minutes per meeting (means):

| Places | Always the best average | Always "Short and fair" | "Short and fair" for all meetings so far together |
|---|---|---|---|
| 2 | 148 / 238 | 156 / 169 | 156 / **159** |
| 3 | 172 / 276 | 183 / 233 | 188 / **213** |
| 4 | 181 / 315 | 188 / 270 | 190 / **250** |
| 6 | 196 / 330 | 202 / 299 | 204 / **286** |

Around Frankfurt (3 places): 31 / 44, 31 / 44, 32 / 39.

The four cities would meet in Fulda, then Erfurt, then Fulda again. After one meeting in Berlin the fair area moves west and south, away from Berlin (fourth map).

**On the page:** a button in the tile card, "We met here", and the map then shows the fair places for next time. It needs the times of one tile per past meeting, kept on the device.

**Against it.** Another thing to understand, useful only to groups that return. Attendance changes from month to month. The gain over a fair place each time is moderate; the big step is from "average" to "fair".

## 3. What the two figures on trial really say

For the session that builds "Fairness %" and "Short and fair". The formulas are my own derivation; the programs agree with that session's figures (Berlin 3 h 12 and 60%, Fulda 3 h 26 and 95%).

**"Short and fair" is sound**
- With equal weights it is a plain rule: the longest trip counts most, the shortest least. **Two places: three quarters the longer trip, one quarter the shorter.** Three: 5, 3 and 1 ninths. Four: 7, 5, 3 and 1 sixteenths.
- **Everyone far away is no problem:** one hour more for all adds exactly one hour. This is the property that specialists ask of a measure for burdens ([Sheriff and Maguire 2020](https://doi.org/10.1111/risa.13562), abstract; [Horton and others](https://arxiv.org/abs/2401.15452), relevant pages read).
- **It makes two other proposals unnecessary.** Squaring the times (note on living things) and the measure those specialists recommend end at nearly the same places:

| Average / longest trip, means in min | 2 places | 3 | 4 | 6 |
|---|---|---|---|---|
| Average | 148 / 238 | 172 / 276 | 181 / 315 | 196 / 330 |
| **Short and fair** | 156 / 169 | 183 / 233 | 188 / 270 | 202 / 299 |
| Squared | 154 / 176 | 179 / 244 | 187 / 270 | 200 / 304 |
| Recommended by the specialists (Kolm-Pollak, scale 1 h) | 156 / 169 | 187 / 228 | 194 / 256 | 209 / 285 |
| Longest trip | 159 / 168 | 192 / 225 | 201 / 252 | 215 / 280 |

**The per cent has three weak points**
1. **Far away looks fair.** 5 h and 6 h give the same per cent as 50 and 60 min. For the four cities, 92% of the residents with a fairness of 90% or more live over one hour above the best average. The literature names exactly this fault of the Gini coefficient ([Horton and others](https://arxiv.org/abs/2401.15452), section 2.2). *Advice:* on the fairness map, fade what is far above the best average, or what fails idea 1.
2. **The scale starts elsewhere for each group.** The lowest possible value is the smallest share of the weights: 50% for two equal places, 25% for four, 17% if one place counts five times and the other once. So changing a weight moves the per cent even where no trip changes. *Advice:* no comparison between groups, and no word like "good" at a fixed per cent.
3. **For two places the per cent says less than the difference.** *Advice:* "38 min apart" in the card. For more places, too, the longest and the shortest trip are easier to argue about.

**Weights** then mean "counts as so many people", not "is that important". A place of weight 2 is treated like two people from the same place, in both figures.

## 4. Hours together

**Principle.** Time geography asks how long people can be in one place together before everyone has to go home ([Neutens and others 2008](https://doi.org/10.1016/j.compenvurbsys.2008.06.001), search excerpt only).

**Trial.** Nobody leaves before 8, everybody is home by 22. 60 groups per row out of 12 stations, both directions, hourly averages; so the figures are rough, and cautious for people who plan their train.

| Places | Best tile | At the best average | At "Short and fair" | At the shortest longest trip |
|---|---|---|---|---|
| 2 | 7.4 h | 5.1 h | 7.3 h | 7.4 h |
| 3 | 5.4 h | 3.9 h | 5.4 h | 5.4 h |
| 4 | 5.1 h | 3.6 h | 4.7 h | 5.1 h |
| 6 | 4.7 h | 1.6 h | 3.2 h | 4.7 h |

**What it shows.** At most 1% of the groups would lose over an hour by simply taking the shortest longest trip, so a map of its own is not worth it. But it is a good reason for that switch: whoever travels longest decides how long all are together, and the best average costs 61 to 85% of the groups over an hour. A line in the card, "About 5 h together on a day out", may say more than any per cent. It needs both directions, so twice the calculation. It does not fit weekends with a night's stay.

## 5. Who has the longest trip?

One colour per person (third map). The borders are the places where two people travel equally long; a group sees at once in whose favour a proposal is. Tried as a picture only. Against it: up to six more colours on a page that already has five ranges of them, and it says nothing about how long the trips are.

## 6. Weights as "how often a week"

Someone looking for a home goes to work five times a week and to the family once a month. "Weight 5" and "weight 0.25" say that badly; "5 × a week" and "1 × a month" say it plainly, and the card could name the sum: "7.8 h a week on the way". People with long commutes report lower well-being, and seem not to be compensated for it ([Stutzer and Frey 2008](https://www.diw.de/de/diw_01.c.782042.de/s_2950.html), search excerpt only). No new calculation is needed.
The one example tried (jobs in Frankfurt and Darmstadt, family in Hamburg) gave the same best tile with equal weights and with real frequencies. So the use lies in the words, and that is not shown.

## Looked at and dropped

- **Asking for resistance instead of approval** ([systemic consensing](https://www.wb-web.de/file/download/c93b2a9c-d8c4-b634-d7ca-d29580be9617/methoden_top_ha_systemischeskonsensieren_final_20151014.pdf), excerpt): everyone rates each proposal from 0 to 10 and the least total resistance wins. It needs input from every person; our times already say most of it.
- **Several equally good offers at once** ([Leonardelli and others 2019](https://ideas.repec.org/a/eee/jobhdp/v152y2019icp64-83.html), search excerpt: six experiments, better results for both sides). It speaks for a map and against a single best tile, and changes nothing.
- **All but one agree (quorum):** already failed in the note on living things.

## Limits

Only 23 stations, mostly of large cities, five of them around Frankfurt; places are drawn at random, not as real groups form. Germany alone, Mon–Thu. No person and no reader has seen any of this. Real friends do not seem to avoid unequal trips much (see `research/reading-maps/sources-meeting.md`), so a fairness map should stay a choice beside the average.

## Running it

In `fair-division/`; needs `numpy`, `matplotlib`, a C compiler and Playwright.

1. `node collect_times.js ../../docs <folder>/from` and `DIRECTION=to node collect_times.js ../../docs <folder>/to Hamburg Berlin ...` (about 10 s a station; split the stations between two or three runs). Move `lat.i32`, `lon.i32`, `residents.u32` from `from/` up into `<folder>`.
2. `python3 prepare.py <folder> <numbers>`
3. `cc -O3 -march=native -fopenmp groups.c -lm -o groups`, then `./groups <numbers>/times.f32 <numbers>/residents.u32 23 785379 80 7 0 18` and, around Frankfurt, `... 20 7 18 22` (ideas 1 to 3, about a minute)
4. `python3 together.py <folder>` (idea 4), `python3 pictures.py <numbers> four-cities.jpg` (pictures, the four cities, idea 6)
