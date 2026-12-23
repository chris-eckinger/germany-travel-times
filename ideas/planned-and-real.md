# Planned against real travel times

The map calculates with the timetable: every vehicle on time, every change caught. How wrong is that, and does it matter for what the map is for? First look, 23 December 2026.

## What the literature found

| Source | Read | Finding |
|---|---|---|
| [On the accuracy of schedule-based GTFS for measuring accessibility](https://doi.org/10.5198/jtlu.2019.1502) (2019) | abstract | Four North American operators, five days as really driven: where service is good, 5 to 15% less can be reached than the timetable says. Where it is poor, the figures scatter more. The errors lie in patterns, not evenly |
| [rt2gtfs](https://arxiv.org/abs/2603.11477) (2026) | search for its figures, not the whole text | Buses in Great Britain from live positions: in 79% of the areas the real journey takes longer than planned |
| [Easy-to-use measures under travel time uncertainty](https://doi.org/10.1016/j.tbs.2025.101054) (2025) | abstract | Columbus, Ohio: the timetable overstates what can be reached by about 11% |
| [Roadworks and delays, Finland](https://doi.org/10.1016/j.trpro.2024.12.166) (2025) | abstract | A delay of 3 minutes seldom costs more than 3 minutes. Where people depend on changes, even 2 minutes can break the connection |
| [The price of robustness in timetable information](https://doi.org/10.4230/oasics.atmos.2011.76) (2011) | abstract | German long-distance trains: journeys that survive every delay are far too slow; a modest reserve costs little |

## Trial: every change takes longer

`trials/rules/tight_changes.mjs`: Germany, Monday to Thursday, 6 to 21 h, 8 places and 6,000 tiles drawn by residents, to the place. No real delays: only the change time was raised, everywhere by the same amount.

| | 4 minutes more per change | 10 minutes more per change |
|---|---|---|
| Journey takes longer by (middle of all) | 6% | 13% |
| For 1 in 10 at least | 12% | 22% |
| Journeys of 90 to 180 minutes, middle | 11 minutes | 23 minutes |
| Order of the tiles for one place (1 = the same) | 0.991 to 0.996 | 0.980 to 0.992 |
| Which of two places is quicker for a tile changes in | 2.4% of the cases | 3.4% |

**So the times are optimistic, but the picture holds.** Which area is better off and which of two places is closer hardly depends on tight connections. For comparing places the timetable is good enough; as a promise for one journey it is not.

## What could come of it

- **A sentence on the page** (suggestion, for the owner to decide): "Times are by timetable. With delays journeys take longer, but the comparison between places hardly changes."
- **Not worth it now:** a switch "with a reserve for changes". It would need a second set of all prepared results, for a picture that looks nearly the same.

**Limits.** One seed, one direction, 8 places, mostly long journeys. The same extra time everywhere; real delays differ by region and operator, and that could shift the picture more. Cancelled trips are not in it. Real German delays would need live data, not looked for yet.
