# Which change times was a timetable planned for?

From genetics. 23 December 2026. Nothing here is on the page.

**In short.** A timetable shows by itself how much time its planners allow for a change of trains. Germany's change times on our map fit its timetable. **Czechia's are too long:** the railway plans changes of 3 and 4 minutes, and our map needs 5 to 8. The railway's own minutes for 29 stations confirm it: shorter than ours at 25 of them, longer at one.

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
- **Control:** from bus to bus in Czechia (over a million cases) and from bus to train nothing is avoided and nothing piles up. So the method finds planning only where there is planning. It also means: it says nothing about buses.

## The railway's own minutes

The Czech line timetables ([valid from 13 December 2026](https://www.cd.cz/jizdni-rad/tratove-jizdni-rady/), all 166 read) print a minimum change time behind the names of larger stations; with two numbers, the second is for the farthest platform. 29 stations have one:

| Minutes, ours in brackets | |
|---|---|
| Much shorter than ours | Smržovka 1 (5), Otrokovice 2 (5), Beroun 2/3 (7), Česká Třebová 3 (7), Hradec Králové 3 (7), Bohumín 3 (7) |
| Shorter | Kolín 2/4 (7), Kralupy 3/4 (7), Pardubice 4 (7), Olomouc 4 (7), Ostrava-Svinov 4 (7), Brno-Židenice 3 (5), Hranice 3 (5), Praha-Vysočany 3 (5), České Budějovice 5 (7), Břeclav 5 (7) |
| One minute shorter | Cheb 3/4, Praha-Smíchov 3/4, Nymburk 3/4, Ústí 2/4, Děčín 4, Lysá 4, Praha-Libeň 4 (all 5), Plzeň 6 (7), Praha hl. n. 7 (8) |
| The same | Brno 5/7 (7), Praha Masarykovo 5 (5), Praha-Vršovice 5 (5) |
| Longer | Ostrava hl. n. 4/7 (5) |

At these stations the railway allows about 1,200 changes a day that our map does not (of 25,700 counted). `countries/czechia.md` says the data files give no change time for a whole station; the printed timetable does.

## What it would change

The real engine, 24 Czech places drawn by residents, times from 6 to 21 h, all residents of Czechia as destinations:

| | People with times 5 minutes or more shorter, from / to the place | 15 minutes or more | Mean, minutes |
|---|---|---|---|
| The railway's minutes at the 29 stations (farthest platform) | 18% / 17% | 5% / 3% | 2.9 / 2.5 |
| ... and 4 minutes at small stations | 24% / 29% | 7% / 7% | 4.0 / 4.3 |
| ... and 3 minutes there | 30% / 35% | 10% / 11% | 5.0 / 5.8 |

Within two hours of the place it is only 0.1 to 0.6 minutes: long journeys gain, short ones hardly. From a village near Horažďovice the first row alone saves 16 minutes on average. 2 to 3% of the hours get slower; that the longer part at some stations (Ostrava hl. n., and from bus to train at Praha, Brno and Plzeň) causes it is likely, but was not traced.

## Proposal

1. **The railway's minutes at the 29 stations**, with the larger number. This follows the rule already decided: a country's own values come first. Only for the trains' part, since the numbers hold between trains.
2. **4 minutes between trains at Czech stations without a mark.** 3 would catch more planned changes, but 4 stays on the careful side. This is a judgement; the timetable alone does not prove it.
3. **For every new country:** run `gaps.py` once. It takes under a minute and shows whether our scheme fits.

## Where it breaks down

- An excess shows that many waits are planned, not that each one is. At 3 minutes about 4 in 10 are more than chance.
- Planners may count on a train that waits, or on the same platform opposite. A traveller who does not know the station may need longer.
- Sweden's own value is 10 minutes at 70 stations, yet planned changes begin at 4 to 5 minutes there. Published values can be on the long side as well.
- Under about 1,500 cases (Baltic states, Slovenia) the numbers are too few to say anything.
- The part for trains also counts when changing from a bus, so 4 minutes between trains makes bus to train half a minute shorter.
- Not checked: the terms of use of the railway's timetable files, single stations on site, Friday to Sunday, the page itself.

Trial: `trials/planned-changes/`.
