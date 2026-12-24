# Ideas from nautical charts: known gaps and the limit slider

24 December 2026. Looked at first: no note on the other branches deals with nautical charts. Neighbours: "Missing town buses: say it where they are missing" (`ideas/astro-physics.md`, section 29), "How wrong is a map with a gap?" (`ideas/genetics-search.md`), "A place just beyond the chosen time" (`research/time-limit.md`).

**In short.** Where the town buses are missing in our data, "Show tiles within 30 min" turns 29% of the residents grey who are really inside. The sentence on the card does not cover this, because nobody taps a grey tile. It concerns few towns, so it is a small thing. Suggestion: one more half-sentence on the card, no new layer.

## The principle at sea

A nautical chart says for each area how well it was surveyed, from "every obstacle found" to "not assessed". For years this was a layer of stars that the officer switches on. The stars covered the depths, stood out most where the survey was good, and few could remember them; they are being replaced ([Kastrisios and Ware 2025](https://doi.org/10.1080/23729333.2025.2555018), full text read). The authors then go a step further: a better symbol is not enough, the quality has to go into **the check that decides**. The search for dangers along a route takes the chart as exact unless the officer allows for its errors by hand. In their new methods the safety zone grows by itself where the survey is poor.

Their comparison of symbols, 94 answers from professionals and 26 students in a laboratory: patterns one can count (one line, two lines, dots in groups) were liked best and read with the fewest errors. See-through colours were the slowest to read and had very many errors.

## What it means here

Our known gaps stand in sentences. Our "check that decides" is the slider "Show tiles within ...", and it takes every time as exact. In a town without its buses the time shown is too long, so the slider hides tiles that are really inside.

## Trial

`nautical-charts/limits.mjs`, built on `trials/hidden-town-buses/hidden.mjs` of the branch `claude/ideas-genetics-search`: 20 German towns that have their buses in the data, homes within 5 km of the station, weekday, average of 6 to 22 o'clock. The town buses are taken out, then the same limit is set with and without them. The city is one bigger city for each town, chosen by hand.

| Limit | Residents really inside | Of these turned grey |
|---|---|---|
| own station, 15 min | 16% | 7% |
| own station, 20 min | 30% | 18% |
| **own station, 30 min** | 66% | **29%** (6% in Schweinfurt to 48% in Greifswald) |
| own station, 45 min | 96% | 16% |
| next big city, 60 min | 4% | 12% |
| next big city, 90 min | 38% | 14% |
| next big city, 120 min | 70% | 4% |

**A margin helps, at a price.** If the slider lets tiles in such towns pass with 3 minutes more (1 to 2 km from the station) or 10 minutes more (beyond), most come back: at 30 minutes 24 of the 29. But for every 100 residents really inside, 12 are then shown who are not. The margins come from averages of the same 20 towns, so in other towns it will work somewhat less well.

## Suggestion

- **Not** a pattern or a layer on the map: seven countries carry a gap, and for most of them nobody knows where exactly.
- **Not** the margin: the colour would say "inside" while the card says 36 minutes.
- **Perhaps**, in the trial `gaps=near`, when a limit is set and the tile is only a little over it: "... real trips are 0 to 15 minutes quicker, **so this may be within your 30 min**." (Why "0 to 15": `court-evidence.md`.)
- It does not change the advice of `research/time-limit.md` to keep the limit sharp in general. There the time is right and the limit strict; here the time itself is wrong.

**Would a visitor miss it?** Hardly: it is about 31 known towns, and 11 of them are to get their buses. Its value is as a rule for later: **a known error belongs into every place where the page decides by itself**, not only into the text beside it. Until now that is this slider; a list of best places, if it ever comes, would be the next.

## Where the comparison breaks

- At sea the error is dangerous and goes both ways. Here a missing bus only makes times too long, and the harm is a home not looked at.
- Officers are trained and still misread the stars. Our visitors have no training at all.

## Limits of the trial

German towns only; other countries may have more or fewer buses. The page's slider also works on averages of several places, where one gap weighs less; not tried. Whoever is left without a bus walks. No person was asked.

## Read, open

| Source | How far read |
|---|---|
| [Kastrisios and Ware 2025](https://doi.org/10.1080/23729333.2025.2555018), licence CC BY-NC-ND: nothing of it is shown here | full text, not the figures |
| [Zhang and others 2020](https://arxiv.org/abs/2002.08577), shop search: in about 62,000 visits the price filter set did not cover the price finally paid in 43% | full text; their gain from a soft limit was simulated, not tried with people |
| [Gospić and others 2026](https://doi.org/10.1016/j.trpro.2026.12.097): the quality classes are often misunderstood and hardly used in decisions | abstract |
| [Burenkov and others 2020](https://doi.org/10.31653/2306-5761.30.2020.16-26): wrong use of the classes is among the most common mistakes in setting the safety depth | abstract |
| Investigation of the grounding of the Nova Cura, 2017 | could not be loaded |
