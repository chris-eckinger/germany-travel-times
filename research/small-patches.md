# Is a small patch in the best colour overlooked, and does it matter?

Research note, 24 December 2026. **Dropped: it happens, but costs little.** Nothing to change on the page.

**What is known.** On coloured maps small areas are found less often than large ones. Among 219 people, mostly map experts, asked for the highest values on a map of a country they did not know, 61 and 76% found the small area, 94% the large one ([Schiewe 2023](https://doi.org/10.1007/s42489-022-00127-1), English, read in full; no legend shown). In Germany, where they knew the shapes, the gap was small or absent. For the *lowest* values, which is what our visitors look for, small areas were found better than large ones: 87 and 91% against 58 and about 65%. So the finding from 2019 in [reading-maps.md](reading-maps.md) (30 to 40% missed) should not be carried over to our map as it stands: here the best places are the lowest values.

**What it means here.** 300 random groups of three, homes in German towns up to 400 km apart, times to the spot by day, in a view that just holds the homes and the best spot:

| | Phone | Laptop |
|---|---|---|
| All areas in the best colour together smaller than about 14 × 14 pixels | 21% of groups | 15% |
| Whoever overlooks such a small one loses at least, typical group | 7 minutes | 4 minutes |
| the same, one group in ten | 13 minutes | 10 minutes |
| The best spot is not in the largest area of its colour | 18% | 19% |
| Going by the largest area instead loses, typical group | 4 minutes | 5 minutes |

**Why so little:** an area is small when the best time lies just under a border of the colour scale. The next colour then begins only a few minutes later. Where the best colour covers much, overlooking it would cost half an hour, but nobody overlooks it.

**Limits.** Areas were counted in cells of 8 pixels from inhabited tiles, not from pictures of the page; the page also colours empty land, so its areas are larger. "At least" means: the time where the next colour begins. Homes are towns, not drawn by residents. Germany, one timetable.

**Map skills, looked for and not used.** Practised readers are faster ([Dong and others 2018](https://doi.org/10.3390/ijgi7090337), 32 students in Beijing, abstract only). Filled areas in colour were the easiest and most accurate of three kinds of map ([Słomska-Przech & Gołębiowska 2021](https://doi.org/10.3390/ijgi10020069), 366 people, abstract only), which speaks for the map as it is. No study was found of untrained adults choosing a place on a travel-time map.

**Searched.** OpenAlex, by meaning, English, three times (map skills of untrained readers; choosing where to live or meet; small areas on coloured maps). Web: Japanese (読図能力, 主題図, 階級区分図), Chinese (专题地图, 眼动实验, 新手, 专家), German (Kartenkompetenz, Choroplethenkarte). Script: [`patches.py`](small-patches/patches.py).
