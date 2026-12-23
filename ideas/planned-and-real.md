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

**So the times are optimistic, but the picture holds.** (First trial, equal extra time for all; the next section uses real delays.) Which area is better off and which of two places is closer hardly depends on tight connections. For comparing places the timetable is good enough; as a promise for one journey it is not.

## Trial: with the real delays of the railway and of buses

`trials/real-delays/`: every trip of an ordinary weekday got the whole delay history of a real trip: same kind of transport, nearby, about as long (trains: also at a similar hour), cancelled trips included. Then the unchanged engine calculated. Control: with zero delay for everyone the result is the timetable's, to the last value.

**Open sources, no account needed**

| Source | Licence | Used |
|---|---|---|
| Archive of all train stops of Deutsche Bahn's open interface (`piebro/deutsche-bahn-data`, Hugging Face) | CC BY 4.0 | Mondays to Thursdays of November 2026, 433,000 rides |
| Live feed of gtfs.de, buses and trams of most regions | CC BY-SA 4.0 | One afternoon, 23 December 2026, 29,000 trips |

There is no open archive for buses that I found; the live feed would have to be collected over weeks.

**How late they are at the end of the trip**

| | Middle | 1 in 10 at least | Cancelled |
|---|---|---|---|
| Long-distance trains | 9 min | 53 min | 2.7% |
| Regional trains | 1 min | 13 min | 2.4% |
| S-Bahn | 1 min | 10 min | 2.9% |
| Buses and trams | 1 min | 5 min | 1.3% |

**What that does to the map** (300 places in 150 pairs 5 to 20 km apart, 600 destinations, all drawn by residents, 6 to 21 h, mean of three such days)

- Journeys take 14 minutes longer in the middle, 3.6%. 1 in 10 takes at least 34 minutes longer.
- **Which of two neighbouring places is quicker on average changes in 8 of 150 pairs. In all 8 the timetable had them at most 5 minutes apart.** Of the 128 pairs with 5 minutes or more between them, one changed.
- For a single destination the quicker of the two places changes in 5.3% of the cases, 1.4% where the timetable gap was 10 minutes or more.
- The order of all 300 places stays nearly the same (0.997, where 1 is unchanged).
- Places differ all the same: 9 minutes longer for the best tenth, 25 for the worst, 71 at most. These hang on one tight connection; when it breaks, every destination gets later at once. One pair that was equal by timetable (1 minute) ends up 31 minutes apart.
- By region: 4% longer in the west and south, under 3% in the north and east.
- Late alone, each kind adds: long-distance trains 9 minutes, regional trains 7, buses and trams 1, S-Bahn 1. The few long-distance trains matter most, because most destinations of a place are far away.

**Answer: yes, the choice between two places holds with real, uneven delays too. Under about 5 minutes the map's difference is a tie.**

## What could come of it

- **A sentence on the page** (suggestion, for the owner to decide): "Times are by timetable. With delays journeys take a little longer; which place is quicker hardly ever changes. Differences under 5 minutes are a tie."
- **Not worth it now:** a switch "with delays". It would need a second set of all prepared results, for a picture that looks nearly the same.
- **Perhaps later:** a mark for places that hang on one tight connection. That is where the timetable misleads.

**Limits.** To the place only, not from it. The traveller of the trial knows all delays beforehand and takes the best way; real people lose more. Delays of different trips are independent here; in reality a disturbed line delays many at once. Buses from one afternoon before Christmas. For trams and the U-Bahn the delays of buses and the S-Bahn stand in part. The archive names train stops without positions; only the 60 to 80% of rides with at least one stop found by name could be used.
