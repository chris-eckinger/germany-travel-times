# Which change times was a timetable planned for?

From genetics. 23 December 2026. Nothing here is on the page.

**In short.** A timetable shows by itself how much time its planners allow for a change of trains. Germany's change times on our map fit its timetable. **Czechia's are too long:** its timetable plans many changes of 3 and 4 minutes, and our map needs 5 to 8. **France's at small stations look too short.** All numbers here come from the timetables the map already uses.

## The idea

Geneticists find out which genes are vital without any experiment. They count how often each gene is found broken in many people and compare with chance. Where far fewer are broken than chance would give, the gene is needed ([The mutational constraint spectrum](https://doi.org/10.1038/s41586-020-2308-7), found in PubMed, 2020, abstract read).

**Here.** If trains knew nothing of each other, the wait for the next train in another direction would be 1 minute as often as 9. Minutes that are too short to change are avoided, planned connections pile up just after them. So: waits counted, divided by what chance would give.

## What the timetables say

Train to train, weekday, trains that come every half hour to two hours, stations with our value for small stations (5 minutes). 1 = as often as by chance:

| Wait in minutes | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
|---|---|---|---|---|---|---|---|---|---|
| **Czechia**, 649 stations | 0.47 | 0.79 | 1.21 | **1.78** | **1.81** | 1.58 | 1.38 | 1.30 | 1.25 |
| Germany, 1,627 | 0.73 | 0.76 | 0.77 | 0.97 | 1.20 | 1.32 | 1.42 | 1.30 | 1.12 |
| Netherlands, 129 | 0.52 | 0.37 | 0.63 | 1.06 | 1.12 | 1.35 | 1.35 | 0.97 | 0.89 |
| Slovakia, 127 | 0.56 | 0.54 | 1.10 | 0.78 | 0.95 | 1.71 | 1.61 | 1.01 | 1.74 |
| France, 823 | 0.53 | 0.66 | 0.66 | 0.67 | 0.68 | 0.80 | 0.91 | 1.06 | 1.12 |
| Great Britain, 961 | 0.55 | 0.59 | 0.66 | 0.71 | 0.92 | 0.92 | 1.06 | 1.02 | 0.95 |

- **Czechia:** the two bold numbers lie between 1.4 and 2.3 when the stations are drawn again and again (trips that both end and begin at the station left out, as they may be one train). Examples, all 3 minutes: Smržovka 17 times a day, Moravské Bránice 15 times in each direction, Zadní Třebaň 14 times.
- **Germany:** planned changes begin at 4 minutes in small stations, 5 in large ones and 6 in the largest; ours are 5, 7 and 8. That is the "slightly too long is better" that was decided.
- **France:** changes under 6 to 7 minutes are avoided although ours take 5. Perhaps slightly too short.
- **Control:** from bus to bus in Czechia (over a million cases) and from bus to train nothing is avoided and nothing piles up. So the method finds planning only where there is planning. It also means: it says nothing about buses there. In Germany it does: at 794 stops buses are made to meet within 0 to 2 minutes ([Which changes are planned: buses](genetics-search.md), 24 December).

## Railways that publish change times of their own

Their values are not given here and nothing here is calculated from them, because the terms are not cleared.

| Country | Source | Terms |
|---|---|---|
| Czechia | [line timetables](https://www.cd.cz/jizdni-rad/tratove-jizdni-rady/) of the railway, minimum change time behind some station names | not cleared |
| Great Britain | [electronic national timetable](https://www.networkrail.co.uk/industry-and-commercial/the-timetable/electronic-national-rail-timetable/), Network Rail | not cleared |
| Austria (not among the published countries) | [table of minimum change times](https://infrastruktur.oebb.at/de/geschaeftspartner/schienennetz/snnb/snnb-2027/snnb-2027-anhaenge/mindestuebergangszeiten), ÖBB-Infrastruktur | not cleared |

One or two searches each found no such source for Germany, France, the Netherlands, Slovakia and Slovenia.

## All countries

For each country: waits **just below** our value (the two minutes before it) and **just above** (the two from it), against chance, with 95% ranges. Too long: waits just below are more common than chance, so changes are planned that we do not allow. Too short: waits just above are still avoided.

| Country, trains | Our minutes | Just below | Just above | From the timetable |
|---|---|---|---|---|
| Great Britain, 28 larger stations | 7, 8 | 0.90; 1.01 | 1.06; 0.98 | no clear answer: nothing is avoided at all |
| Great Britain, others | 5 | 0.81 (0.75-0.88) | 0.99 (0.93-1.06) | fits |
| **Czechia**, small | 5 | 1.80 (1.55-2.06) | 1.48 | **too long** |
| Czechia, larger | 7 | 1.17 (0.95-1.41) | 1.18 | perhaps a little long |
| **France**, small | 5 | 0.68 (0.58-0.78) | 0.86 (0.75-0.97) | **too short**, 6 to 7 would fit |
| France, large | 7 | 1.14 (0.91-1.56) | 0.95 | fits |
| **Slovenia** | 5 | 1.56 (1.18-1.98) | 1.70 | **too long**, only 1,100 cases |
| Latvia | 5 | 0.50 (0.26-0.83) | 0.48 (0.16-0.83) | too short, only 1,000 cases |
| Germany, small | 5 | 1.08 (0.97-1.20) | 1.37 | fits or a little long |
| Germany, large | 7 | 1.22 (1.03-1.42) | 1.26 | a little long |
| Germany, largest | 8 | 1.07 (0.91-1.24) | 1.05 | fits or a little long |
| Netherlands | 5, 7 | 1.09; 1.27 | 1.35; 0.99 | fits or a little long |
| Belgium | 5, its own | 0.67 (0.56-0.77) | 1.09 | fits |
| Norway | 5 | 0.35 (0.18-0.65) | 0.75 (0.48-1.07) | not too long |
| Finland | 5 | 0.61 (0.28-0.85) | 1.32 | fits |
| Slovakia | 5 | 0.86 (0.57-1.20) | 1.66 | no clear answer, probably fits |
| Denmark, Sweden | their own | | | no contradiction |
| Spain, Ireland, Luxembourg, South Tyrol, the other Baltic states | | | | no clear answer or too few cases |

About 30 rows were tested, so one of them may look wrong by chance. Czechia and France are far from that; Germany's large stations and the two small countries are not.

## Proposal

1. **4 minutes between trains at small Czech stations** instead of 5. 3 would catch more planned changes, but 4 stays on the careful side. This is a judgement; the timetable alone does not prove it.
2. **France: 6 or 7 minutes at small stations** instead of 5, which also goes with "slightly too long is better". A judgement.
3. **For every new country:** run `verdict.py` once (about a minute), and look for change times the railway publishes itself; use them only once the terms are cleared.

## Where it breaks down

- An excess shows that many waits are planned, not that each one is. At 3 minutes about 4 in 10 are more than chance.
- Planners may count on a train that waits, or on the same platform opposite. A traveller who does not know the station may need longer.
- Sweden's own value is 10 minutes at 70 stations, yet planned changes begin at 4 to 5 minutes there. Published values can be on the long side as well.
- Under about 1,500 cases (Baltic states, Slovenia) the numbers are too few to say anything.
- The part for trains also counts when changing from a bus, so 4 minutes between trains makes bus to train half a minute shorter.
- At large stations with many trains the count may see nothing: in Great Britain's no wait is avoided. That does not show that our minutes are right there.
- Not checked: the effect of the proposal on travel times, single stations on site, Friday to Sunday, the page itself.

Trial: `trials/planned-changes/`.
