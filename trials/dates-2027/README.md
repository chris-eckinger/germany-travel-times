# Do our four days fall on holidays or holiday timetables?

24 December 2026. Trips on our dates against the same weekday one and two weeks later, counted in the sources (`count.py <folder with GTFS files>`). Holidays from date.nager.at.

**Result: no country needs other days. Romania did, and has them now (14 to 17 January).** Where a source is thinner on 7 or 8 January, the finished files already hold buses of the week after.

Public holidays on 2, 3, 7 or 8 January in the 22 countries: 2 January in Slovenia, Romania and Scotland, 7 January in Romania. Slovenia and Great Britain take Saturday 9 January.

Difference in all trips, in percent. Bold: above 3.

| Country | Thu 7 / 14 | Fri 8 / 15 | Sat 2 / 9 | Sun 3 / 10 | What stands behind it |
|---|---|---|---|---|---|
| Belgium (trains, TEC) | 0.0 | 0.0 | **-4.6** | **-6.1** | Trains and replacement buses. No holiday: from 9 January works cut trains in two. Stops made by trains on 2 January 35,116, on 9 January 33,032. Keep |
| Cyprus | 0.0 | 0.0 | -0.8 | -1.1 | |
| Denmark | -0.2 | +0.1 | -0.4 | -0.6 | |
| Estonia | 0.0 | 0.0 | +0.5 | +0.6 | |
| Finland | -2.6 | -2.6 | +0.3 | +1.0 | Tampere -28 on both days (3,933 against 5,463). Already taken from 14 and 15 January |
| Germany | **-7.6** | **-7.5** | +1.5 | +1.7 | School holidays. Buses already come from 13 to 17 January, only trains from 2 to 8 January (-0.5, -0.4, +0.3, +0.7) |
| Iceland | 0.0 | 0.0 | 0.0 | 0.0 | |
| Ireland | -0.1 | -0.1 | 0.0 | +0.1 | |
| Latvia (trains) | 0.0 | 0.0 | 0.0 | 0.0 | |
| Lithuania | 0.0 | 0.0 | 0.0 | 0.0 | |
| Luxembourg | -0.9 | -0.9 | -2.2 | -3.0 | Only replacement buses of later works. Trains +3.4 and +4.5 |
| Netherlands | 0.0 | 0.0 | -0.2 | -0.2 | The Hague (HTM) -6 on both weekend days, Rotterdam (RET) -5 and EBS -5 on Saturday; other companies the other way |
| Norway | -0.6 | -0.6 | -1.8 | -0.6 | Trains -15 to -19: from 9 January Oslo-Lillestrøm is closed and trains are cut in two. Buses and trams on Saturday already from 9 January |
| Slovakia | **-10.4** | -1.2 | -0.2 | -0.1 | Bratislava, Prešov: school holidays. Already taken from the week after |
| South Tyrol, Trentino | -2.4 | -2.5 | -2.5 | +0.4 | Against 21 to 24 January 0.5 or less. Buses already 9 and 10 January |
| Spain (trains) | 0.0 | -0.6 | +0.6 | +0.6 | |
| Sweden | **-5.1** | -2.5 | -0.3 | -0.1 | Uppsala -47, Dalarna -27, Kalmar -25 on Thursday. Buses already from 14 and 15 January |

Not counted again, because the country's notes settle it: France, Czechia (buses 7 to 10 January, trains 2 and 3), Great Britain (Saturday 9 January; Sunday 3 January has the most train calls of all January Sundays).

Not checked: Flanders and Brussels buses, buses in Latvia and Spain, Slovenia's Sunday 3 January, Great Britain's buses on that Sunday. Their sources were not at hand, refuse automated access or end before.
**A small open point:** the weekend trams of The Hague and Rotterdam are 5 to 6 % too few. Taking HTM, RET and EBS from 9 and 10 January would cure it; it needs a new build of the Netherlands.

## Trains on Sunday evening, 16:00 to 22:00 (`evening.py <GTFS file>`)

People travel back then, and a figure for the whole day would hide missing trains. 3 January against 10 January. **Stops made** tell more than trains, because works from 9 January on cut trains in two.

| Country | Trains | Stops made | |
|---|---|---|---|
| Slovakia | 466 / 473 | **-1.0 %** | Missing on 3 January: Ex 651, R 855 (from Bratislava), R 925 (Zvolen - Košice), four local trains |
| Spain, local | 1,076 / 1,081 | -0.5 % | |
| Sweden | 925 / 935 | -0.4 % | SJ's fast trains 34 instead of 40, chiefly Stockholm - Gothenburg |
| Romania | 469 / 470 | -0.3 % | uses 17 January now |
| Estonia, Ireland, Latvia, Lithuania, South Tyrol | equal | 0.0 % | |
| France (SNCF) | 2,160 / 2,173 | +0.1 % | |
| Finland, Netherlands | 356 / 354, 1,704 / 1,689 | +0.2 % | |
| Czechia | 2,202 / 2,195 | +0.4 % | |
| Denmark | 755 / 750 | +0.9 % | |
| Germany | 11,065 / 11,036 | +1.1 % | long-distance trains 247 / 237 |
| Spain, long distance | 538 / 523 | +3.9 % | more trains than usual: the end of the holidays |
| Belgium | 803 / 858 | +4.7 % | |
| Norway | 372 / 394 | +5.5 % | |
| Luxembourg | 186 / 179 | +29.7 % | works from 9 January |

So 3 January stands for an ordinary Sunday evening, and is better than 10 January where works begin. Not counted: Great Britain, Slovenia. Cyprus and Iceland have no trains.
