# How people read travel-time maps, and what this page can learn from it

Research and design note, 23 December 2026. Everything here is a proposal; nothing on the page has been changed by it.
**Evidence** (what a source or a measurement says) and **judgement** (what I make of it) are kept apart.

## In short

1. **Nobody has tested a map like this one.** No user study of a travel-time map from several starting places was found, in any language searched. All advice below is carried over from neighbouring fields.
2. **For a group, the average hides what a group argues about: who travels how long.** In our own data the place with the best average is, in most groups, simply somebody's home station.
3. **The night moves the map more than readers are likely to expect.** It counts one sixth, yet changes the colour step for 21–74% of the residents within two hours.
4. Loading in steps, fixed colours, coloured areas and few controls, as the page already has them, fit the evidence.

## The proposals, largest gain first (order: judgement)

| | Proposal | Use | Effort | Evidence |
|---|---|---|---|---|
| 1 | Each person's own time in the tile card, for any list | both | medium | good, indirect |
| 2 | Switch "Average / Longest trip" | meeting | small after 1 | mixed; own measurement clear |
| 3 | "Overall" without the night, night shown beside it | living | small | own measurement; reading of it untested |
| 4 | Bold: "Compare with here" | living | medium | weak |
| 5 | Five colour tones that colour-blind readers can tell apart | both | small | simulation only |

**Proposals 1 and 2 can be tried:** the interface session has built them on the branch `claude/equal-countries-ui` (link part `#trials=1&several=each`).

All pictures show real timetable data (Mon–Thu, from the places). Those for 4 show the trial itself; the others come from a separate working copy that is not published and has not been through the site checks.

### 1. Each person's own time, for any number of places

![Phone: bars per person](reading-maps/several-phone.jpg)

- **What:** a tapped tile lists everyone's time as a short bar, longest first. Today that works for short lists only (three places on a laptop); for longer ones the page keeps just the sum.
- **Evidence:** In a workshop study (33 people), 60% of those shown concrete trips said it helped them think about their own travel, against 17% with a reach map; usability 70 against 57 points ([Stewart & Zegras 2022](https://doi.org/10.5198/jtlu.2022.1760), English, partly read). People find it too hard to judge fairness without numbers ([Dokoupil & Peska 2025](https://doi.org/10.1145/3699682.3728335), English, abstract only). Tools that show each person's time: Rightmove (UK), Where2Meet, PinMusubi (Japan), 贝壳 (China, two workplaces).
- **How:** one number per place, tile and part of the day is kept while a result passes into the sum. Measured with four places in Germany: 52 MB, about 0.2–0.4 s per place.
- **Against:** memory grows by 13 MB per place, which matters on phones; 20 places would need 260 MB, so there must be a limit. More than about eight bars no longer fit a phone.

### 2. "Average" or "Longest trip"

![Laptop: average and longest trip](reading-maps/several-laptop.jpg)

- **What:** a switch for two or more places. The average stays the default. "Longest trip" colours each tile by the time of whoever travels longest. The page should not call either one "fair".
- **Own measurement** (12 stations; all 66 pairs, 220 random groups each of 3 to 6 places):

  | Places | Best average is at someone's own station | Longest trip there → at the best tile for it (medians) | Average rises by |
  |---|---|---|---|
  | 2 | 82% | 5 h 02 → 3 h 07 | 14 min |
  | 3 | 63% | 4 h 59 → 3 h 59 | 21 min |
  | 4 | 60% | 5 h 30 → 4 h 28 | 21 min |
  | 5 | 52% | 5 h 38 → 4 h 44 | 20 min |
  | 6 | 58% | 5 h 48 → 5 h 15 | 20 min |

  Example Hamburg, Berlin, Köln, München: the best average is Berlin's main station, with 6 h 19 for the traveller from Köln. Fulda costs 17 minutes more on average, and the longest trip falls to 4 h 06.
  How to repeat it: [`collect_times.js`](reading-maps/measure/collect_times.js), then [`average_or_longest.py`](reading-maps/measure/average_or_longest.py).
- **Limits:** mostly big cities, overlapping groups, Germany only, all tiles counted including empty ones.
  The interface session's trial was compared with a calculation of its own: the four cities above, Mon–Thu, "Overall" and "Evening", all 1,619,098 tiles. The largest difference is 0.008 minutes.
- **Evidence for the average as default:** real restaurant trips in Tokyo (57 people, 101 groups) fit the average best and the longest trip worst ([Han et al. 2023](https://arxiv.org/pdf/2302.11400), English, main tables read); habitual meeting places of pairs in Zurich point the same way ([Ji et al. 2024](https://doi.org/10.3929/ethz-b-000689219), English, partly read).
- **Evidence against that:** a Japanese paper on 216 groups finds both rules equally good ([都市計画論文集 59(3), 2024](https://www.jstage.jst.go.jp/article/journalcpij/59/3/59_6010/_article/-char/ja/), Japanese, main tables read). Asked directly, 315 people preferred equal shares even at a higher total ([Arentze 2015](https://ideas.repec.org/a/eee/jotrge/v48y2015icp76-84.html), English, abstract only).
- **Calculated elsewhere:** in a study of ride-sharing meeting points the two rules chose the same place in only 29–59% of cases ([Czioska et al. 2017](https://arxiv.org/pdf/1709.08489), English, relevant parts read).
- **Against:** one more switch; weights do not count in "Longest trip"; one person far away decides the whole map. While results are still arriving, the map shows the longest of those that are in, and should say so.

### 3. The night, shown beside the day

![Laptop: with and without the night](reading-maps/night-laptop.jpg)
![Phone: with and without the night](reading-maps/night-phone.jpg)

- **What:** "Overall" counts morning, day and evening; the tile card adds one line for the night. The visitor can still weight the night. The interface session has since built it as a trial (`#trials=1&night=apart`).
- **Own measurement** (12 stations, one place each): with the night at one sixth, "Overall" is 11–17 min longer (median) than without; the colour step differs for 8–27% of all residents, and for 21–74% of those within two hours.
- **Evidence:** no study of 24-hour averages was found. People take an average for a typical single case and underestimate the spread ([Zhang et al. 2023](https://doi.org/10.1073/pnas.2302491120), English, abstract only). A plain list of example trips was understood best among eight ways of showing varying times (30 interviews, [Tseng et al. 2009](https://doi.org/10.1016/s1755-5345(13)70002-2), English, read in full).
- **Against:** the owner wants all 24 hours kept and the visitor to choose; this only changes the default. Places without night service would no longer look worse, so the line in the card has to be there. The legend already says "nights included". Ready-made lists hold all hours, so they would still work.

### 4. Bold: "Compare with here"

![Laptop: compared with Darmstadt](reading-maps/compare-laptop.jpg)
![Phone: compared with Darmstadt](reading-maps/compare-phone.jpg)

- **What:** tap the present home, press "Compare with here", and the map shows how many minutes shorter or longer every other tile is. Blue is shorter, orange longer, near white about the same. A badge "here" marks the tile; the legend names it and its time.
- **To try:** built on this branch, link part `#trials=1&compare=on`; described in `web/README.md`.
- **Colours:** nine steps with borders at 10, 30, 60 and 120 minutes. In simulated red-blind, green-blind and blue-blind vision the smallest difference between two steps is 11.5, and 23 between any shorter and any longer step. Teal against brown was tried and dropped: a red-blind reader could hardly tell it from the grey for "no connection" (3.8). Tiles beyond 24 hours stay grey in a comparison, because their brown on the normal map is too close to the steps for "longer".
- **Why (judgement):** someone moving house asks "better or worse than now?". None of the tools looked at offers this.
- **Evidence, indirect:** movers judge a commute by the one they are used to ([Simonsohn 2006](https://repository.upenn.edu/oid_papers/268/), English, abstract only). In a randomised trial with about 280 real movers, a personal reach map went with shorter trips afterwards ([Guo & Peeta](https://www.purdue.edu/discoverypark/cav/nextrans/completed-projects/docs/159PUY2.2_Summary%20and%20Final%20Technical%20Report.pdf), English, partly read), but that map did not compare.
- **Added on 24 December 2026, more direct:** when four hospitals in Montreal moved to one site, 1,140 of their staff rated their way to work. Their former commute explained the ratings somewhat better than the time they called ideal, and a minute longer than before weighed about twice as much as a minute shorter ([Ma et al. 2021](https://doi.org/10.1016/j.trd.2021.103046), English, method, results and discussion read). Limits: the workplace moved, not the home; people recalled the earlier time three years later; 18% answered; the gain in fit was small. An experiment with new students at two universities also found homes closer by after information on housing and reach ([Rodríguez & Rogers 2014](https://doi.org/10.1068/b120032p), English, abstract only; the figures given are for one of the two).
- **Does a long commute make people unhappy? Mixed.** German panel data say yes ([Stutzer & Frey 2008](https://doi.org/10.1111/j.1467-9442.2008.00542.x), abstract only); over 26,000 workers in England had less satisfaction with their free time, but not with life as a whole, unless the long commute lasted all six waves ([Clark et al. 2019](https://doi.org/10.1007/s11116-019-09983-9), abstract only). So the page should give times and no judgement such as "too long", as it does now. No study was found that shows whether people choosing a home by public transport go by the average, the worst days or how often it runs. Searched: OpenAlex by meaning (English, two searches), web in English, German (Pendeln, Lebenszufriedenheit, Wohnortwahl), Chinese (通勤时间, 容忍阈值, 满意度), Japanese (住まい選び, 通勤時間, 後悔, 終電).
- **Against:** a second colour scale, which can be confused with the first; around a well-connected home most of the map is orange, though the steps up to two hours still show where the good places are; farther away, seen zoomed out, everything beyond two hours longer is one dark brown (Prague or Leipzig as "here" show it), so the comparison helps within a region rather than across the country; blue and orange also occur in the scale of travel times; no direct test exists.

### 5. Tones that colour-blind readers can tell apart

**Closed on 23 December 2026:** the owner keeps the scale. Tones may look alike as long as at least one step lies between them; only neighbouring steps have to be told apart.

![Laptop: tones now and proposed](reading-maps/tones-laptop.jpg)
![Phone: tones now and proposed](reading-maps/tones-phone.jpg)

- **What:** same five ranges, same hues, same pale-to-strong rule, slightly different tones. The scale is decided, so this is a proposal only.
- **Own measurement:** for a red-blind reader 30–40 min and 6–8 h are practically one colour today (difference 0.6; second simulation 0.2). With the proposed tones the smallest difference is 12.6 or more in all three simulated types, and 19.6 instead of 16.5 for normal vision.
- **Against:** `web/README.md` (still describing the earlier four-colour scale) names a weak spot of this kind and accepts it, because other ranges always lie between the two on the map. That holds here too. In the region pictured, the change brings a red-blind reader nothing, and the two yellow steps move closer together. Pale yellow also turns greenish. This is a simulation, not a test with people.
- **Tones:** `#b8f396–#2a832e`, `#84acc1–#1d2c54`, `#cec159–#c97507`, `#f2af9e–#450612`, `#bfbfff–#260458`.

## What the research says about the page as it is

- **Colour scale that starts pale in every range.** For: read more accurately than common scales, 53 people ([Braun et al. 2022](https://arxiv.org/abs/2207.12399), read in full). Against: scales with many hues are poorer for ranking places, 414 students ([Chen et al. 2025](https://doi.org/10.1080/15230406.2025.2474770), Chinese team, abstract only). No reason strong enough to reopen the decision.
- **Loading in steps.** Better than a blank wait: 24 students worked nearly as well as with instant results ([Zgraggen et al. 2016](https://doi.org/10.1109/tvcg.2016.2607714), read in full). First coarse tiles, then fine ones, is the safe kind of step; first some of the hours or places is not, because the early picture is a different answer (judgement).
- **Phones.** Search at the bottom helped, and more corners filled with buttons did worse, though differences were small, 120 people ([Horbiński et al. 2021](https://doi.org/10.3390/ijgi10030134), partly read). Most people cannot reach the upper corners well ([Rymarkiewicz & Medyńska-Gulij 2026](https://doi.org/10.1080/15230406.2026.2771881), abstract only).
- **Time filter.** Sliders beat bar charts for simple range questions on a map, and lost to them for comparing and weighing up ([Li & North 2003](https://doi.org/10.1109/infvis.2003.1249020), English, abstract only). In a booking experiment with 1,492 people, those who filtered by price chose cheaper rooms and reacted less to higher prices, because they saw fewer of them; they also more often chose nothing ([Loosschilder et al. 2016](https://doi.org/10.1057/s41272-016-0074-9), English, main results read; people chose for themselves whether to filter, so this is no proof of cause). Whether readers of a travel-time map take the edge of a filter for a hard limit was not tested in anything found. Judgement: "all" as the start, as now, and tiles beyond the edge greyed rather than gone, are the careful choices.
- **Zoomed out.** Small areas with extreme values were missed by 30–40% of 260 readers without a legend ([Schiewe 2019](https://link.springer.com/article/10.1007/s42489-019-00026-y), read in full); for the lowest values, which count here, a later study found the opposite, and on our map little is lost ([small-patches.md](small-patches.md)). In our own check, the way hexagons are painted when zoomed out never moved a pixel by two or more colour steps from the typical resident's value. That was the older page; the page of 23 December colours a zoomed-out cell by its first tile alone, measured in [europe-view.md](europe-view.md#does-a-good-place-vanish-when-the-map-is-zoomed-out).

**Seen along the way:** in an emulated phone, a tap opened the tile card and also the small hover box with the same text. The interface session has corrected it since.

## Dropped, and why

- **Slider between average and longest trip:** one old London app had it, no evaluation found; a switch is enough.
- **Spread shown in colour:** readers cannot order two-variable colours without help.
- **"9 of 10 departures", percentages, intervals:** often misread.
- **Placeholder screens and clever progress bars:** small or contradictory effects.
- **Stretched maps (cartograms):** no clear form for several starting places.
- **List of best places, colours that rescale to the view:** against decisions made, and the evidence does not ask for them.
- **Another way of averaging when zoomed out:** the check above found no need.

## How good this is

- Most sources are small or neighbouring studies; many were readable only as abstracts. Each entry in the source lists says which.
- Tools were judged by their public pages, not by using them; "not found" does not mean "does not exist".
- CNKI and CiNii could not be searched directly. Chinese searches found tools and colour studies, but no user study on meeting places or travel-time maps.
- A test with five to ten people would settle more than further reading: find a good meeting place; say what the colour means; say who travels longest.

## Source lists and search logs

- [Reading maps: colours, averages, hexagons](reading-maps/sources-reading.md)
- [Choosing a meeting place, and tools for it](reading-maps/sources-meeting.md)
- [Choosing where to live, comparable tools, phones, loading](reading-maps/sources-living-tools-phones-loading.md)

Languages searched: English, Chinese, Japanese, German, Dutch, French. The words used are in the logs.
Map in the pictures: © OpenStreetMap contributors, OpenFreeMap, OpenMapTiles.
