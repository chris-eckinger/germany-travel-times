# Does the north look too big?

Research note, 24 December 2026. Like nearly all web maps, ours stretches the land the farther north it lies. An area near Tromsø is drawn about 5 times as large as an equal one near Athens, near Stockholm 2.4 times, near Berlin 1.7 times (calculated from the latitude). Does that mislead visitors, now that all of Europe is coloured?

**In short: no change proposed.** People do take drawn areas at face value. But our page asks "how long to this place?", not "how much land?".

| Finding | Source | How good |
|---|---|---|
| Whoever estimates coloured areas on such a world map does not correct for the stretching. 50% called the enlarged northern colour the greater threat, against 17% on a map with true areas | [Lumley & Sieber 2019](https://ceur-ws.org/Vol-2323/SKI-Canada-2019-7-1-5.pdf), English | Online experiment, 113 usable answers from the USA. World map, five wide bands. The authors name flaws: the two pictures also differed in shape. Read in full |
| Both groups thought their map equally suitable for judging areas; most kept their estimate after an explanation | the same | the same |
| What people remember of the size of countries is hardly shaped by this kind of map | [Lapon and others 2020](https://doi.org/10.3390/ijgi9040196), more than 130,000 people worldwide; [Battersby & Montello 2009](https://doi.org/10.1080/00045600802683734), English | Large, but about memory, not about reading a map in view. Abstracts only |
| It does shape what people believe about directions between far-apart cities | [Montello & Battersby 2021](https://doi.org/10.1080/24694452.2021.1931001), English | Students at two universities, abstract only |
| Comparing two far-apart details by zooming in and out leads to many more errors than seeing both at once | [Plumlee & Ware 2006](https://doi.org/10.1145/1165734.1165736), English | Two experiments with patterns, not travel maps. Abstract only |
| In September 2026 the UN General Assembly encouraged states, schools and technology firms to move away from this kind of map; not binding | [Xinhua, 5 September 2026](https://www.news.cn/world/20260905/9a52306d3fd849abbc989c97bd42457d/c.html), Chinese | One news report; the resolution itself was not read. The report speaks of world maps and does not say whether web or regional maps are meant |

## What it means for the page (own judgement)

- **Colour, card and filter are not affected.** They show the time to a place, however large its tile is drawn.
- **What can mislead is the first impression of all Europe:** slow northern Scandinavia fills more of the picture than it does of the land. That matters to somebody asking how much of Europe is within reach. Neither main use asks that, and close up the effect disappears.
- **Two far-apart towns** can be compared without zooming back and forth: both are in view when zoomed out, and the times are on the cards.
- **If the page ever states a share of the land within reach,** it must be calculated from true areas and not from the picture.

## Dropped: a round Earth instead of the flat map

The map software can draw one, and at the scale of Europe the sizes would be nearly right. Against it: our tiles are painted by our own code for the flat map, so this would be a larger rebuild with new risks on phones, for something few visitors would notice and hardly any would miss.

## Searched

OpenAlex, by meaning, English: web maps and judged area and distance; comparing far-apart regions while zooming; globe against flat map. Web, Chinese (墨卡托投影 网络地图 面积 距离 误判 认知 实验) and German (Mercatorprojektion, Flächenverzerrung, Webkarten, Nutzerstudie). A German bachelor's thesis from Stuttgart on the same question could not be downloaded. No study tested a map of Europe alone, or one of travel times.
