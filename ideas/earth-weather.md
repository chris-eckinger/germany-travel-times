# Ideas from earthquakes, weather and climate

23 December 2026. Three ideas, each tried on the published German data. One works, two failed. Programs: `ideas/earth-weather/`. `SPEC.md` ranks above this note.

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

**Other draws** (every 81st tile, 8 random sets of control tiles each, hours 6 to 24, both views):

| List | 8 places, 8 control | 12 places, 16 control | 16 places, 16 control |
|---|---|---|---|
| ESN 49 | 94.3 to 94.7% (worst 91.3) | 96.9 to 97.5% (worst 96.0) | 98.0 to 98.1% (worst 97.6) |
| 47 random tiles | 96.1 to 96.9% (worst 95.3) | 98.0 to 98.1% (worst 97.4) | 98.4 to 98.6% (worst 98.0) |

For comparison, the plain mean of the first 16 places in today's order: about 80% for both lists.

**Error known beforehand, roughly.** The control tiles say how large the mean error will be, but too kindly, because the places were chosen with them: the real one was 1.0 to 1.9 times as large in the draws with 16 control tiles, 1.3 to 2.2 times in the full runs. Multiply by 2.5 before showing it. Taking the places by map position alone gives an honest figure (0.7 to 1.3 times with 16 control tiles) and about 1 to 3 points fewer equal colours.

**Where it ends**
- **Short lists: no.** With 8 to 14 places, 4 places and 4 control tiles gave 91 to 95%; calculating 8 places outright is as good or better in most. Worth it from about 25 places (an estimate, not measured between 20 and 47).
- **"No connection"** cannot be estimated. A tile is brown when any one place is out of reach; 12 places miss that on 0.03 to 0.5% of the tiles.
- **Times per place** (the card of a tile) do not exist for the places left out. One search from the tapped tile gives them all.
- **Gain with regions.** Eight places go into one search there, so 49 are 7 bundles, and 16 + 16 are still 4. The step to tiles falls from 49 to 16. Not measured.
- **Not tested:** other countries, D-Ticket only, Friday and Sunday, very uneven weights in this final form (weights of 1 to 5 were fine in an earlier one), the page, a phone.

**The comparison breaks down** where waves are smooth and our times jump. It still works because the mean over many places and hours smooths the jumps. For one place it would not.

## 2. Yesterday's forecast: show a finished view for another one (failed)

**Principle.** Meteorologists measure every forecast against the laziest one: tomorrow will be like today. Here: until Saturday is calculated, show Monday-Thursday.

Same colour as the exact picture, every 81st tile, 6 to 22 h, "from" on Mon-Thu standing for:

| | One place, middle (worst) of 96 | ESN 49 | 47 random tiles |
|---|---|---|---|
| Friday | 91% (89) | 92.5% | 94.6% |
| Mon-Thu, other direction | 85% (74) | 89.4% | 93.3% |
| Saturday | 84% (61) | 86.8% | 88.3% |

Eight control tiles did not repair it, except for one list on Saturday (92%). So below 95% almost everywhere, and wrong by a mean of 10 to 29 minutes. What remains is the measuring stick: a quick estimate of another view must beat these numbers.

## 3. Store only the difference to a similar result (failed)

**Principle.** Many runs that resemble each other are stored as one run plus small differences.

24 places, 20,000 tiles in 10 stretches, steps of 3 minutes, estimated bits per value with a simple predictor like the page's: 2.33 alone, 2.49 as the difference to the *best* of the 23 others. It helped 5 of 24 places, and 2% in all. Neighbouring hours and tiles already say more than another place does. The size itself cannot be compared with the page's own format, which predicts better and allows more loss.

## Searched

English, Chinese and Japanese: travel-time tables and their compression, swapping source and station, choosing representatives, correcting a cheap model with few expensive runs, coarse inner loops in weather analysis, how many bits of a weather field are real. In Chinese, a summary of a paper on packing travel-time tables with a guaranteed error was found, but its page did not open. In Japanese, nothing usable on these questions.

## Running it

Needs the folder written by `trials/search/export_inputs.mjs` (branch `claude/research-search`) as `in/`, `places.txt` with the tile numbers of the list, and the three C programs compiled from the project folder with `trials/search/inputs.h` on the include path. `run.sh KIND DIRECTION` makes the full comparison (kind 0 to 3; 0 to, 1 from); `plan.py` holds the method; `many_draws.py` reads the output of `sample.c`.
