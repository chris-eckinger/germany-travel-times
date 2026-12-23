# Hidden borders

From genetics: where do neighbours differ more than their distance explains? There it shows mountains or rivers that kept populations apart ("migration surfaces", "barriers"). Here the same calculation runs on travel times. Programs: `trials/hidden-borders/`. Tried on 23 December 2026 with the German weekday timetable, 4,590 places, 129,056 pairs 4 to 40 km apart, average over the day, door to door.

## What came out

Each place's own level (good or bad connections in general) and the distance are taken out first. What is left:

| Journey crosses | longer by |
|---|---|
| a county line within a state | 8.5% |
| a state line | 15.1% |
| the old border between east and west | 19.9% |
| control: the county map turned and shifted, 40 times | 0.2% (from -0.5 to 1.0%) |

**The map.** The calculation gets only positions and travel times, no rivers and no borders. It still draws the Elbe, the lower Weser and the crossings to the islands, and 84% of its costliest pieces lie on county lines (of all pieces: 36%). It explains 32% of what is left over in pairs it had not seen.

![Hidden borders](../trials/hidden-borders/map.png)

## What it found: ferries that are not in our timetables

The costliest border of all is Glückstadt-Wischhafen on the Elbe. A car ferry crosses there about every half hour, all year, according to its operator. It is not in the German source timetable, so the map sends people round by Hamburg. The same goes for Brake-Sandstedt on the Weser (ninth on the list). Looking for others by name: Bingen-Rüdesheim and Boppard-Filsen on the Rhine have no direct trip either. St. Goar-St. Goarshausen has no ship, but a bus line that names both.

The source has 43 ship lines, so some ferries are there and others are not. What this costs is being measured next.

## What it could be good for

1. **Finding what is missing (true travel times).** A costly border without a mountain or a river is a question to the timetable. With 21 countries, the national borders are the place to look.
2. **A picture (a suggestion only):** the map above, for people who like to discover things.

## Limits

- "Longer than the distance explains" is not "the fault of the border". Counties often end where few people live, and at hills and rivers; there a journey would be slower anyway. The control only shows that lines drawn at random do nothing.
- Straight distance, not road distance.
- Only pairs under 28 km go into the map; one place per 9 km square.
- The ends of the costliest pieces are named after the nearest stop.

## Read for this

- "Visualizing spatial population structure with estimated effective migration surfaces", https://doi.org/10.1038/ng.3464 (abstract); "Fast and flexible estimation of effective migration surfaces", https://doi.org/10.7554/eLife.61927 (full text, in parts). From PubMed.
- "Geographic patterns of (genetic, morphologic, linguistic) variation: how barriers can be detected by using Monmonier's algorithm", https://doi.org/10.1353/hub.2004.0034 (abstract).
- Wombling, the search for steep edges in maps: https://doi.org/10.1111/j.1538-4632.2005.00624.x and https://doi.org/10.1198/016214506000000041 (abstracts).
- "Do provincial lines make regions or follow them?", arXiv 2612.02010 (most pages): 57 to 71 trips across the line where 100 would be expected at equal driving time. It turns its maps as a control too, and asks for timetable data to tell whether services break off at the line. The table above is such an answer for Germany.
- "Public transport in Eurometropolis Lille-Kortrijk-Tournai: is the border effect still visible?" (abstract); "Quantifying barriers of urban mobility", https://doi.org/10.1016/j.cities.2025.106322 (abstract). No German study of bus lines ending at county lines was found.
