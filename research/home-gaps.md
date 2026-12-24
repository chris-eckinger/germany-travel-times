# Buses missing at the visitor's own place

Research note, 24 December 2026. **Agreed by the lead for the trial `gaps=near`; a small patch is ready, not yet built in (see the end).** Seen on the trial page of the interface branch (`904e32e7`), at laptop size.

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

> Regional buses around Kraľovany zast. are missing on this map. Real trips can be much quicker.

- It comes when the walk from the own place to its nearest stop is 30 minutes or more. The page knows that walk already from its calculation; nothing more is loaded.
- **Corrected: only Slovakia, not Spain and Iceland.** A long walk alone does not show that a bus is missing; in many places there is none. So the page also has to know that a country's regional buses are missing everywhere. In Iceland the country buses are in the data, my first version of this note was wrong there. In Spain some regions have them and others not. The mark is one word in `web/coverage.js`; another country gets it when its file says the same.
- In Slovakia it concerns many: 1.93 of 5.8 million residents live more than an hour's walk from any stop in the data (`countries/slovakia.md`).

**Would a visitor notice and miss it?** Somebody who lives there notices at once that 10 hours is wrong, and may stop trusting the page. A friend planning for the group does not notice, and takes the village for that far away. My judgement; no visitors were asked.

**Does it change the best meeting place?** Probably little: a walk at the start of every trip adds about the same everywhere, so the order of the spots stays. With "Longest trip" or "Fair to all" it does matter, because that one person then counts as the one with the longest way. Reasoned, not measured.

**Against it:** it concerns one country so far; a place added by tapping bears the name of its nearest stop, which can be hours away ("Kraľovany zast." for Terchová); one more line on the card; it goes away by itself once the buses are in.

**Not proposed: a pattern or a hint on the map for countries with gaps.** The tapped card names them already. No study was found on whether readers take a jump in colour at a border for a real difference or for missing data. Closest: readers tend to take the lines between classes for real breaks ([paper on class borders](https://research.cs.queensu.ca/home/jstewart/papers/choro.pdf), search result only).

**Searched.** Web: English (choropleth, border discontinuity, missing data, user study), German (Grenzeffekt, Erreichbarkeit, Fahrplandaten, Datenlücke), Slovak (cestovný poriadok, for the real bus). Script: [`home_gap.cjs`](home-gaps/home_gap.cjs).

**Patch.** [`own_place_gap_615d28e5.patch`](home-gaps/own_place_gap_615d28e5.patch) for `web/` of `claude/equal-countries-ui` at `615d28e5`: 13 lines in three files, nothing changes while the trial is off. Tried in the packed trial page with [`home_line_check.cjs`](home-gaps/home_line_check.cjs), phone and laptop, five kinds of own places and one run with the trial off, three tapped spots each: 36 of 36 (the line only for the village, never two sentences, nothing too wide, no script errors). Not tried: together with the other trials, with places from the search, with ready-made lists.
