# Ideas from earthquakes, weather and climate

23 December 2026. Four ideas and one combination with another session's idea, each tried on the published German data. One works well, one a little, two failed. Programs: `ideas/earth-weather/`. `SPEC.md` ranks above this note.

**How the field thinks.** Never calculate everything at full effort. Calculate a few well-chosen cases, measure at a few points how wrong that is, and correct with the measurement. A quick estimate counts only if it beats simply showing the old picture.

## 1. A few places stand for many, checked at control tiles (works for long lists)

**Principle.** Weather services run their expensive regional model for a few representatives of a large group of forecasts, each weighted by how many it stands for. Earthquake researchers calculate with a changing part of their sources and keep a control group to see whether that is good enough.

**Sources**
- [Accelerated full-waveform inversion using dynamic mini-batches](https://doi.org/10.1093/gji/ggaa079) (2020), abstract only: sources chosen spread out, control group, about 20% of the computing for a comparable result in its examples.
- [Validation of COSMO-LEPS](https://npg.copernicus.org/articles/12/527/2005/) (2005), passages on the method only: representative members, weighted by the size of their group.
- Source and receiver can be swapped, used for corrections of travel times: search summaries only, no paper read.

**Here (a literal method, joined from three of the field's tricks).** One search in the *opposite* direction from a map tile gives the value of all 49 places at that tile. So:
1. Search from 16 control tiles spread over the map, in the opposite direction. These need no step from stations to tiles.
2. From these numbers alone, choose 12 or 16 of the 49 places and fit their weights (0.2 s in Python).
3. Calculate only those places, as a shorter list with uneven weights. Nothing else in the calculation changes.

Swapping the ends was checked on 27,648 hourly values: one differs, by 1 minute.

**Result, ESN list of 49, all 1,619,098 tiles, default parts of the day**

| View | Places | Same colour as exact | Two or more steps off | Mean error | 99% within | Largest |
|---|---|---|---|---|---|---|
| Mon-Thu, to | 12 | 96.7% | 0.000% | 3.4 min | 12 min | 27 min |
| Mon-Thu, to | 16 | 97.2% | 0.000% | 2.6 min | 11 min | 24 min |
| Saturday, from | 12 | 96.7% | 0.000% | 3.7 min | 15 min | 48 min |
| Saturday, from | 16 | 97.7% | 0.000% | 2.6 min | 11 min | 48 min |

In all four the best tile of the map was the right one, and 94 to 96% of the best 1,000 tiles were the same.
For scale: painting the whole map in its commonest colour gets 55% (Mon-Thu) and 49% (Saturday). These two used slightly different hours (6 to 24).

**Computing time**, native, all processes added up, one run each on a noisy machine, control searches included:

| View | All 49 | 12 places | 16 places |
|---|---|---|---|
| Mon-Thu, to | 103 s | 28 s | 34 s |
| Saturday, from | 55 s | 18 s | 22 s |

Two of the 49 places share a tile with another one, and the trial calculated them twice. The page would need 47 searches, so take 4% off the first column.

**Other draws** (every 81st tile, 8 random sets of control tiles each, hours 6 to 24, both views):

| List | 8 places, 8 control | 12 places, 16 control | 16 places, 16 control |
|---|---|---|---|
| ESN 49 | 94.3 to 94.7% (worst 91.3) | 96.9 to 97.5% (worst 96.0) | 98.0 to 98.1% (worst 97.6) |
| 47 random tiles | 96.1 to 96.9% (worst 95.3) | 98.0 to 98.1% (worst 97.4) | 98.4 to 98.6% (worst 98.0) |

D-Ticket only (Mon-Thu, from), 12 places and 16 control: 98.7% (ESN) and 98.8% (random), worst 98.4.

**The number needed hardly grows with the list.** 12 places and 8 control tiles: 97.8 to 98.1% for 25 and for 30 random tiles, 96.0 to 96.1% (worst 94.4) for the first 30 of the ESN list. So the gain begins at about 25 places and grows from there.

For comparison, the plain mean of the first 16 places in today's order: about 80% for both lists.

**Error known beforehand, roughly.** The control tiles say how large the mean error will be, but too kindly, because the places were chosen with them: the real one was 1.0 to 1.9 times as large in the draws with 16 control tiles, 1.3 to 2.2 times in the full runs. Multiply by 2.5 before showing it (with only 8 control tiles up to 3.7 times, so use 16). Taking the places by map position alone gives an honest figure (0.7 to 1.3 times with 16 control tiles) and about 1 to 3 points fewer equal colours.

**Where it ends**
- **Short lists: no.** With 8 to 14 places, 4 places and 4 control tiles gave 91 to 95%; calculating 8 places outright is as good or better in most.
- **"No connection"** cannot be estimated. A tile is brown when any one place is out of reach; 12 places miss that on 0.03 to 0.5% of the tiles, and with D-Ticket only on 1.5% (ESN) to 7.5% (random tiles). There this has to be found out separately before it can be used.
- **Times per place** (the card of a tile) do not exist for the places left out. One search from the tapped tile gives them all.
- **Gain with regions.** Eight places go into one search there, so 49 are 7 bundles, and 16 + 16 are still 4. The step to tiles falls from 49 to 16. Not measured.
- **Not tested:** other countries, Friday and Sunday, very uneven weights in this final form (weights of 1 to 5 were fine in an earlier one), the page, a phone.

**The comparison breaks down** where waves are smooth and our times jump. It still works because the mean over many places and hours smooths the jumps. For one place it would not.

## 1b. Together with the station sums (works)

The session on genetics and web search adds up the times of all places *per station* and does the step to the tiles only once. Its sum can be made from the 12 chosen places as well. ESN 49, Mon-Thu, to, 20,000 tiles in 10 stretches, same colour as exact:

| | From all 49 places | From 12 chosen places |
|---|---|---|
| Station sum, one step to the tiles | 93.7% | 93.2% |
| ... corrected with every 64th tile exact | 95.5% | 95.5% |
| ... corrected with every 16th tile exact | 96.8% | 96.9% |

"Exact" was the mean of all 49 in both columns, and these two rows count only the tiles that were not exact.

**The whole chain** (`chain.py`), where the corrected tiles too come only from the 12 places, all 20,000 tiles counted: 96.0% with every 16th tile worked out (mean error 4.0 min, 99% within 20, largest 79), 94.7% with every 64th. Working out every tile from the 12 places gives 97.5% on the same tiles (mean 2.5, largest 9). So the station sums save tile steps and cost 1.5 points and larger single errors. The time of the chain was not measured.

**How to spread a correction.** Weather models spread it along the flow, not by distance alone. Tried with every 16th tile exact, counting only the others: along the tile list 95.7%, from the 6 nearest tiles 96.7%, the same with tiles of the same best station counting 8 times 96.8%. So the step from the list to the map brings most of it.

## 2. The night later (works a little)

**Principle.** A forecast is run only as far as somebody needs it. The night has weight 0 at first, yet the search looks 24 hours into tomorrow to get it right.

Ten places, 19,989 tiles, hours 6 to 19 with their default weights; search time from one run each, so rough:

| Rides of tomorrow used | Another colour, to / from | Worst place | Search time, to / from |
|---|---|---|---|
| all | - | - | 0.89 / 0.68 s |
| until 12:00 | 0.26 / 0.22% | 2.0% | 0.76 / 0.55 s |
| until 8:00 | 4.7 / 5.7% | 25% | 0.52 / 0.51 s |
| until 6:00 | 21 / 25% | 45% | 0.46 / 0.45 s |

Noon is the sensible limit: 15 to 20% of the search saved, no value too fast. The night then has to be calculated when somebody asks for it. A small gain for one more special case.

## 3. Yesterday's forecast: show a finished view for another one (failed)

**Principle.** Meteorologists measure every forecast against the laziest one: tomorrow will be like today. Here: until Saturday is calculated, show Monday-Thursday.

Same colour as the exact picture, every 81st tile, 6 to 22 h, "from" on Mon-Thu standing for:

| | One place, middle (worst) of 96 | ESN 49 | 47 random tiles |
|---|---|---|---|
| Friday | 91% (89) | 92.5% | 94.6% |
| Mon-Thu, other direction | 85% (74) | 89.4% | 93.3% |
| Saturday | 84% (61) | 86.8% | 88.3% |

Eight control tiles did not repair it, except for one list on Saturday (92%). So below 95% almost everywhere, and wrong by a mean of 10 to 29 minutes. What remains is the measuring stick: a quick estimate of another view must beat these numbers.

## 4. Store only the difference to a similar result (failed)

**Principle.** Many runs that resemble each other are stored as one run plus small differences.

24 places, 20,000 tiles in 10 stretches, steps of 3 minutes, estimated bits per value with a simple predictor like the page's: 2.33 alone, 2.49 as the difference to the *best* of the 23 others. It helped 5 of 24 places, and 2% in all. Neighbouring hours and tiles already say more than another place does. The size itself cannot be compared with the page's own format, which predicts better and allows more loss.

## Searched

English, Chinese and Japanese: travel-time tables and their compression, swapping source and station, choosing representatives, correcting a cheap model with few expensive runs, coarse inner loops in weather analysis, how many bits of a weather field are real. In Chinese, a summary of a paper on packing travel-time tables with a guaranteed error was found, but its page did not open. In Japanese, nothing usable on these questions.

## Running it

Needs the folder written by `trials/search/export_inputs.mjs` (branch `claude/research-search`) as `in/`, `places.txt` with the tile numbers of the list, and the three C programs compiled from the project folder with `trials/search/inputs.h` on the include path. `run.sh KIND DIRECTION` makes the full comparison (kind 0 to 3; 0 to, 1 from); `plan.py` holds the method; `many_draws.py` reads the output of `sample.c`; `combo.c` and `combo.py` belong to 1b, `night_later.py` to 2. `inputs2.h` is the search session's `inputs.h` with switches for D-Ticket only (`DT`) and the limit into tomorrow (`TOM`). The scripts are trial code, as they were run.
