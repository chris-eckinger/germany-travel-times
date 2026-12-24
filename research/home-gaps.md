# Buses missing at the visitor's own place

Research note, 24 December 2026. **Proposal, not built.** Seen on the trial page of the interface branch (`904e32e7`), at laptop size.

**What happens.** The card names the gaps of the country that was **tapped**. When the gap is at the visitor's **own place**, it touches every time on the map, but no other card says so:

| Own place | Times from there to Prague | What the Prague card says about gaps |
|---|---|---|
| Terchová, a Slovak village; its buses are missing | 10 h 11 | nothing |
| Žilina, the nearest city, with trains | 6 h 07 | nothing |

The card also calls the village "Kraľovany zast.", the station it is reached from. The 4 h 04 between the two are probably mostly the walk that stands in for the missing bus; how long the real bus takes was not found.

Tapping Dresden from Terchová is worse: the card says "Germany: Town buses are missing in some towns, for example Delmenhorst", which has nothing to do with this trip, and is silent about the Slovak buses, which have.

The sentence on Slovakia does stand on the card **before** the place is added, and when the place itself is tapped. A place added by the search was not tried.

**The trial `gaps=near` solves part of it:** it looks at both ends of the trip, but only for the towns on its lists. For a country with a sentence of its own (Slovakia, Spain, Iceland) it still looks at the tapped end only. It does remove the wrong sentence about Germany.

**Proposal.** In `gaps=near`, also say it for the own place, on every card, in one line:

> Regional buses around Kraľovany zast. are missing on this map. Real trips are often much quicker.

- Only for countries where the missing thing is buses on land: Slovakia, Spain, Iceland. Not for missing ships or single trains (Finland, Belgium), or the line stands everywhere and nobody reads it.
- Better only where the place is far from every stop, say over 2 km: in Bratislava, whose own transport is in, the line would be wrong. Whether the page can tell cheaply was not looked at.

**Would a visitor notice and miss it?** Somebody who lives there notices at once that 10 hours is wrong, and may stop trusting the page. A friend planning for the group does not notice, and takes the village for that far away. My judgement; no visitors were asked.

**Does it change the best meeting place?** Probably little: a walk at the start of every trip adds about the same everywhere, so the order of the spots stays. With "Longest trip" or "Fair to all" it does matter, because that one person then counts as the one with the longest way. Reasoned, not measured.

**Against it:** few visitors live there; one more line on the card; it goes away by itself once the buses are in.

**Not proposed: a pattern or a hint on the map for countries with gaps.** The tapped card names them already. No study was found on whether readers take a jump in colour at a border for a real difference or for missing data. Closest: readers tend to take the lines between classes for real breaks ([paper on class borders](https://research.cs.queensu.ca/home/jstewart/papers/choro.pdf), search result only).

**Searched.** Web: English (choropleth, border discontinuity, missing data, user study), German (Grenzeffekt, Erreichbarkeit, Fahrplandaten, Datenlücke), Slovak (cestovný poriadok, for the real bus). Script: [`home_gap.cjs`](home-gaps/home_gap.cjs).
