# Buses missing at the visitor's own place

Research note, 24 December 2026. **Agreed by the lead for the trial `gaps=near`; a small patch was handed to the interface session for the step after the fourth list (see the end).** Seen on the trial page of the interface branch (`904e32e7`), at laptop size.

**What happens.** The card names the gaps of the country that was **tapped**. When the gap is at the visitor's **own place**, it touches every time on the map, but no other card says so:

| Own place | Times from there to Prague | What the Prague card says about gaps |
|---|---|---|
| Terchová, a Slovak village; its buses are missing | 10 h 11 | nothing |
| Žilina, the nearest city, with trains | 6 h 07 | nothing |

The card also calls the village "Kraľovany zast.", the station it is reached from. The 4 h 04 between the two are probably mostly the walk that stands in for the missing bus; how long the real bus takes was not found.

Tapping Dresden from Terchová is worse: the card says "Germany: Town buses are missing in some towns, for example Delmenhorst", which has nothing to do with this trip, and is silent about the Slovak buses, which have.

The sentence on Slovakia does stand on the card **before** the place is added, and when the place itself is tapped. A place added by the search was not tried.

**The trial `gaps=near` solves part of it:** it looks at both ends of the trip, but only for the towns on its lists. For a country with a sentence of its own (Slovakia, Spain, Iceland) it still looks at the tapped end only. It does remove the wrong sentence about Germany.

**The line.** In `gaps=near`, on every card, in place of the sentence about the tapped country (never two such sentences):

> Regional buses around your place are missing on this map. Real trips can be much quicker.

With several places, their labels from the places list stand there instead of "your place"; from four affected places on, two labels and "2 more".

- It comes when the walk from the own place to its nearest stop is 30 minutes or more. The page knows that walk already from its calculation; nothing more is loaded.
- **Corrected: only Slovakia, not Spain and Iceland.** A long walk alone does not show that a bus is missing; in many places there is none. So the page also has to know that a country's regional buses are missing everywhere. In Iceland the country buses are in the data, my first version of this note was wrong there. In Spain some regions have them and others not.
- **Where the mark lives:** `regional_buses_missing` in `countries.json`, right above the country's notes; `package_countries.py` passes it on to the page's file. Any country can carry it. Whoever brings Slovakia's buses in has to change the note there anyway and takes the mark out with it; nothing does that by itself.
- In Slovakia it concerns many: 1.93 of 5.8 million residents live more than an hour's walk from any stop in the data (`countries/slovakia.md`).

**Would a visitor notice and miss it?** Somebody who lives there notices at once that 10 hours is wrong, and may stop trusting the page. A friend planning for the group does not notice, and takes the village for that far away. My judgement; no visitors were asked.

**Does it change the best meeting place? With "on average" hardly, with "Longest trip" often.** (An earlier version of this note said "probably little" for the first and only guessed the second.) 200 random groups of three German towns up to 400 km apart; one person's trips made longer by a walk that stands in for a missing bus; spots near that home are still reached straight on foot:

| | Best spot loses 10 minutes or more, walk 30 min too long | the same, 60 min too long |
|---|---|---|
| On average | 0% of groups | 5% |
| Fair to all | 1% | 10% |
| Longest trip | 21% | 48% |

"Loses" is counted in each view's own measure, with the true times. The spot moves towards the person whose bus is missing: with 60 minutes and "Longest trip" that person travels 18 minutes less than with the true best spot in the typical group. Limits: made-up gaps in German data, no Slovak homes; the walk is the same for every trip; one timetable. Script: [`one_long_walk.py`](home-gaps/one_long_walk.py), on the times of [`times_to_spots.mjs`](after-the-spot/times_to_spots.mjs).

**Against it:** it concerns one country so far; with several places, one added by tapping bears the name of its nearest stop, which can be hours away ("Kraľovany zast." for Terchová; from the search it is "Terchová"); one more line on the card; it goes away by itself once the buses are in.

**Not proposed: a pattern or a hint on the map for countries with gaps.** The tapped card names them already. No study was found on whether readers take a jump in colour at a border for a real difference or for missing data. Closest: readers tend to take the lines between classes for real breaks ([paper on class borders](https://research.cs.queensu.ca/home/jstewart/papers/choro.pdf), search result only).

**Searched.** Web: English (choropleth, border discontinuity, missing data, user study), German (Grenzeffekt, Erreichbarkeit, Fahrplandaten, Datenlücke), Slovak (cestovný poriadok, for the real bus). Script: [`home_gap.cjs`](home-gaps/home_gap.cjs).

**Patch.** [`own_place_gap.patch`](home-gaps/own_place_gap.patch) for `claude/equal-countries-ui`: `web/main.js`, `web/regionmap.js`, `countries.json`, `package_countries.py`. Nothing changes while the trial is off. The published `countries.json` needs the mark too: by packing Slovakia again, or by hand.

**Tried** in the packed trial page at `615d28e5` with [`home_line_check.cjs`](home-gaps/home_line_check.cjs), phone and laptop, eleven cases with three tapped spots each: one and two villages, cities, Brno, a place from the search (with a stand-in for the address service), a ready-made list, the same list with a village added, the trial off. 65 of 66 at first; the 66th looked at the card before it had any times. Watched second by second, the line comes with the times or a little before them; the check now waits for them, and that case passes. Not tried: together with the other trials, the packing of Slovakia itself.
