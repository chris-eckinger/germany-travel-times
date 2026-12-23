# Reading the map when all of Europe is coloured

The page that draws by regions starts with every country coloured. What does that make easier or harder to read, and what would help? Seen on `claude/always-on-tiles` at `f4af225`, with Berlin alone and with Berlin, Köln and München.

Pictures, now and with the two trials: [phone](europe-view/phone.jpg), [laptop](europe-view/laptop.jpg) (own screenshots).

## Two trials

Both are in [zoomed-out.patch](europe-view/zoomed-out.patch), which applies to `f4af225` (`git apply research/europe-view/zoomed-out.patch`). Both are off by default. Link: `#trials=1&dots=on&legendwords=clearer`.

**1. A dot at each of your places while the map is zoomed out.** The traced tile that marks a place is too small to see there, so nothing marks it at all.
- Same dark colour as the traced tile, with a white edge. It fades out between zoom 10 and 10.5; from there the traced tile takes over.
- Names of towns move above or below the dot instead of lying under it. For this the page changes where the background map puts names, only while there are dots. As a side effect a few more or other town names appear.
- More than 12 places get smaller dots. Tried with the list of 49 sections.
- **This touches a decision of the owner** (20 December: no badge, traced tile outline, dark markers). That was made when the map showed Germany only. It is a proposal, not a correction.

**2. Clearer words in the legend.**

| | Now | Trial |
|---|---|---|
| several places | From your places, Mon–Thu | Average from 3 places, Mon–Thu |
| one place, short name | From your places, Mon–Thu | From Berlin Hbf, Mon–Thu |
| grey | not connected yet. | or without colour: no travel times here yet. |

Not covered: a grey country that has times of its own but no link to the visitor's places is also "no travel times here yet". That is true for those places, but less exact than "not connected".

## What readers did

Five fresh language-model helpers played first-time visitors, each with its own pictures. **They are not people**, and they saw still pictures, not the page. This shows what a picture says, not how visitors behave. Each version had only two or three readers.

| Question | As now (2 phone, 1 laptop) | With the trials (1 phone, 1 laptop) |
|---|---|---|
| Where do the trips start? (three places) | Both phone readers: cannot tell. Laptop: from the list and the town names, "no markers on the map" | Laptop: all three at once. Phone: Berlin and München; the third dot has no town name at that zoom, "Cologne or Düsseldorf" |
| Whose time is the colour? | Both phone readers guessed the longest trip (**wrong**). Laptop: average | Both: average |
| Norway, Switzerland, Poland? | All: probably no data. Doubts: "no trains go there", "you can't get there", "Poland is green, so it's quick" | Both: no travel times yet, read from the legend. Both still stumbled over the two looks, grey and plain map |

So the dots and "Average from 3 places" each removed a real misreading on the phone. The grey line helped a little; two looks for "nothing" remain.

**The same in all five, with or without the trials**
- **Pale violet (6 to 8 h) first looked nearer than dark red (4 to 6 h).** All five got it right after reading the legend, and all five put it among the most annoying points.
- "Show tiles" and its slider were not understood.
- All would have liked the best places to be named. `SPEC.md` rules out a shortlist, so nothing is proposed.
- Four of the five said that nothing tells them the map can be tapped. The pictures cannot show whether people simply try it.

## About the colours: a finding, no request

The ranges with hard breaks are the owner's decision. They are good for reading off a value. The price shows at the border between two ranges, where the longer time is the paler one. The zoomed-out map now has many such borders.

Evidence:
- Without a legend, 95 to 97% of the answers in a study with 214 people took the darker colour on a light map for the larger value; two thirds called themselves map experts ([Schiewe 2024](https://doi.org/10.1007/s42489-024-00171-z), English, read in full).
- With 544 people, one-hue scales were ordered easily and rainbow scales were not, but rainbow scales did well for reading off single values ([Gołębiowska & Çöltekin 2020](https://doi.org/10.1109/tvcg.2020.3035823), English, abstract only). That second half speaks for the present scale.
- With a legend people still answer faster when dark means more ([Silverman and others 2016](https://doi.org/10.1167/16.12.628), English, conference abstract).

None of these tested a scale made of several ranges like ours. If the owner ever reopens the scale, this border is the place to look.

## "Whom does it suit best?" (idea of another session)

One fresh helper read the right-hand map of `ideas/fair-division/who_longest.jpg` on `claude/ideas-fair-division`.
- Right: strong blue around Hamburg means that Hamburg has the shortest trip. Pale does not mean a good meeting place, "fair, not quick". The most equal areas were found.
- Unclear: "apart" (between which trips?), the title ("what is *it*?"), white looks like "no data" but is the fairest, and the order of the ten legend entries.
- Missing for a decision: how long the trips are.

My judgement: it answers "who gains here?" well, but it cannot stand alone as a map for choosing. As the card already lists every trip, a visitor would hardly miss it. It was not compared side by side with "Fair to all".

## Time maps that bend the map

Such maps move places so that distance is time.
- In a Dutch rail study (40 people in the laboratory, 88 online) they did better than maps with times written along the lines, above all for questions about time ([Ullah and others 2016](https://doi.org/10.1515/geo-2016-0035), English, read in full).
- Limits: most participants worked with geodata, online they chose their map themselves (55, 12 and 21 people), and **coloured areas like ours were not among the maps compared**. When a task said "distance", many went wrong.
- For several starting places people needed one bent map per place.

Not proposed: the page's main use has several places, and a bent map would lose the towns people look for.

## What was searched

- OpenAlex, by meaning, English: travel-time map user study; uncertainty of travel time; missing data on maps; own position and landmarks off the screen; projection and legend; direction of colour scales.
- OpenAlex, Chinese: 等时圈, 出行时间, 时间地图 with 可视化, 认知, 眼动. Japanese: 所要時間, 時間距離, 等時間 with 地図. Nothing that fits.
- Web: Chinese (same terms), German "Erreichbarkeitskarte, Reisezeitkarte, Verständlichkeit, Nutzerstudie, Isochronen", French "carte isochrone, anamorphose, compréhension", Dutch "reistijdkaart, isochronenkaart, begrijpelijkheid, gebruikersonderzoek". No user study in Chinese, French or Dutch.
- German: a thesis at TU Berlin compared time maps with 40 people; about three quarters preferred plain circles, not representative ([Wilke 2013](https://doi.org/10.14279/depositonce-3755), abstract only).

No study in any of these languages tested a map like ours: coloured areas, public transport, several starting places. The searches were short, one or two per language, so this is no proof that none exists.

Also useful for the dots: Google Maps shrinks saved pins to small dots when zoomed out instead of removing them ([9to5Google, February 2025](https://9to5google.com/2025/02/07/google-maps-dot-pins-test/), a news report on a test, English). It also says that a changing mix of pins and dots confused some users; here all places change at the same zoom.
