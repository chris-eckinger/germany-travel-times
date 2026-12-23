# Do people read an average rightly?

Begun on 23 December 2026. Our times are means over the day and, with several places, over the places too. In [window-legend.md](window-legend.md) seven fresh language-model helpers (not people) read the legend. Most of them added unasked that "average" is easy to overlook, or can be taken for everybody's own trip.

## What was found

| Source | Kind | What it says for us |
|---|---|---|
| [Fernandes et al. 2018](https://doi.org/10.1145/3173574.3173718), English, **abstract only** | experiment with payment for good decisions | People deciding when to catch a bus did better with 50 dots, each one possible arrival, than with a single time: 97% of the best possible result, 5 points more. Ranges in words helped less, and depended on which range was given |
| [Kay et al. 2016](https://doi.org/10.1145/2858036.2858558), English, **abstract only** | survey and experiment | The same dots, made for phones. Estimates scatter less than with a smooth curve |
| [Koval et al. 2024](https://doi.org/10.1109/TVCG.2024.3388517), English, results and discussion searched, not read line by line | 16 people | Possible trips as moving dots on a map, with a plot of the arrival times. People found the average, the best and the worst case. Judging from the moving dots alone was hard |
| [Korporaal et al. 2020](https://doi.org/10.3389/fcomp.2020.00032), English, **abstract only** | experiment with a map | Showing uncertainty did not make decisions more accurate, but people avoided uncertain places, even at a cost in distance |
| [Kübler et al. 2019](https://doi.org/10.1080/24694452.2019.1644992), English, **abstract only** | house buying on maps with natural hazards | People chose other houses when uncertainty was shown, and how it was drawn mattered too |
| [Guo 2011](https://doi.org/10.1016/j.tra.2011.04.001), English, **only a search summary** | 18,894 trips on the London Underground | Distance on the drawn map weighed about twice as much for the choice of route as travel time |

## My judgement

- Nobody seems to have tested whether visitors understand that a time on a map is a mean over the day. That is a gap, not a proof in either direction.
- The good results are for **one trip at a time** (when does my bus come?). They speak for showing the spread on the card of a tapped tile, not on the map.
- On the map, a second message beside the time would change choices without making them more accurate (Korporaal). That is evidence against colouring the spread too.
- Nothing here calls for a change now. The wording of the card is with the owner.

## What was searched

OpenAlex, by meaning: understanding of average travel or waiting times, single value against range; uncertainty on area and travel-time maps, user studies. By words: bus arrival / transit / travel time with uncertainty, display, quantile, interval. Web, German: "Reisezeit Durchschnitt Schwankung Darstellung Karte Nutzerstudie Verständlichkeit ÖPNV Erreichbarkeit Unsicherheit"; no study with readers found. Web, Chinese: "出行时间 不确定性 地图 可视化 用户实验 可达性 平均值 理解"; it led to Koval et al. and to a calculation for Shenzhen ([2022](https://www.dqxxkx.cn/CN/abstract/article/1560-8999/52826), only a search summary) according to which leaving out the variation of travel times makes places look better reachable than they are. Not yet searched: French, Dutch, Japanese.
